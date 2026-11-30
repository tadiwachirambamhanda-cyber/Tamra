import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Profile } from "@/lib/permissions";
import { systemPrompt } from "./prompt";
import { resolveTool, toolsFor, toResultText } from "./tools";
import type { ChatMessage } from "./validate";

export const MODEL = "claude-sonnet-5-5";
const MAX_STEPS = 6; // model turns per question (each tool round is one more turn)
const MAX_TOKENS = 4_096;

/** One NDJSON line of the response. Keep in step with docs/CONTRACT.md. */
export type ChatEvent =
  | { type: "tool"; name: string; label: string }
  | { type: "text"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

type Send = (e: ChatEvent) => void;

/**
 * Runs one chat turn: calls Claude with this role's tools only, executes any tool calls
 * (re-checking the role, so a made-up tool name or one the role lacks is refused), and
 * streams text to `send`. Never throws; failures become an `error` event.
 */
export async function runChat(profile: Profile, history: ChatMessage[], send: Send, signal?: AbortSignal): Promise<void> {
  const client = new Anthropic({ maxRetries: 1 });
  const tools = toolsFor(profile);
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((m) => ({ role: m.role, content: m.content }));

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const stream = client.beta.messages.stream(
        {
          model: MODEL,
          max_tokens: MAX_TOKENS,
          system: systemPrompt(profile),
          messages,
          output_config: { effort: "medium" },
          tools: tools.map((t) => ({
            name: t.name,
            description: t.description,
            input_schema: { ...t.input_schema, required: [...t.input_schema.required] },
          })),
          // If a safety classifier declines, retry on a fallback model server-side.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        },
        { signal },
      );
      stream.on("text", (delta) => send({ type: "text", text: delta }));
      const final = await stream.finalMessage();

      if (final.stop_reason === "refusal") {
        send({ type: "error", message: "I can't help with that request." });
        return;
      }
      if (final.stop_reason === "max_tokens") {
        send({ type: "text", text: "\n\n(The answer was cut short. Ask me to continue or narrow the question.)" });
        send({ type: "done" });
        return;
      }
      if (final.stop_reason !== "tool_use") {
        send({ type: "done" });
        return;
      }

      // Keep the assistant turn exactly as returned (including thinking blocks), then answer every tool call.
      messages.push({ role: "assistant", content: final.content });
      const uses = final.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      const results = await Promise.all(
        uses.map(async (use): Promise<Anthropic.Beta.BetaToolResultBlockParam> => {
          const tool = resolveTool(profile, use.name);
          if (!tool) {
            return { type: "tool_result", tool_use_id: use.id, is_error: true, content: "That data is not available to this user." };
          }
          send({ type: "tool", name: tool.name, label: tool.label });
          try {
            const input = typeof use.input === "object" && use.input !== null ? (use.input as Record<string, unknown>) : {};
            return { type: "tool_result", tool_use_id: use.id, content: toResultText(await tool.run(profile, input)) };
          } catch {
            return { type: "tool_result", tool_use_id: use.id, is_error: true, content: "That data could not be loaded right now." };
          }
        }),
      );
      messages.push({ role: "user", content: results });
    }
    send({ type: "text", text: "\n\n(I stopped after several lookups. Try a more specific question.)" });
    send({ type: "done" });
  } catch (err) {
    if (signal?.aborted) return;
    if (err instanceof Anthropic.RateLimitError) send({ type: "error", message: "The assistant is busy. Try again in a minute." });
    else if (err instanceof Anthropic.AuthenticationError) send({ type: "error", message: "The assistant is not set up correctly." });
    else if (err instanceof Anthropic.APIError) send({ type: "error", message: "The assistant could not answer just now. Try again." });
    else send({ type: "error", message: "Something went wrong. Try again." });
  }
}
