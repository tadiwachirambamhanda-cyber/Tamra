// Pure logic for the Ask Tamra chat (docs/CONTRACT.md, "Ask Tamra (AI chat)"). No React, no DOM: unit-tested.

export const MAX_MESSAGES = 20;
export const MAX_CHARS = 2000;

export type StreamEvent =
  | { type: "tool"; name: string; label: string }
  | { type: "text"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

/** Validates one decoded JSON value against the contract. Unknown or malformed events are dropped. */
export function toEvent(v: unknown): StreamEvent | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  switch (o.type) {
    case "tool":
      if (typeof o.name !== "string") return null;
      return { type: "tool", name: o.name, label: typeof o.label === "string" && o.label.trim() ? o.label : o.name };
    case "text":
      return typeof o.text === "string" ? { type: "text", text: o.text } : null;
    case "error":
      return { type: "error", message: typeof o.message === "string" && o.message.trim() ? o.message : "Something went wrong." };
    case "done":
      return { type: "done" };
    default:
      return null;
  }
}

/**
 * Line-oriented NDJSON parser. Feed it decoded text chunks in order; a chunk may end in the middle
 * of a line (or of a multi-byte character, if the caller decodes with `{ stream: true }`).
 * Blank lines, invalid JSON and unknown event types are skipped rather than failing the answer.
 */
export function createNdjsonParser() {
  let buffer = "";
  const parseLine = (line: string): StreamEvent | null => {
    const t = line.trim();
    if (!t) return null;
    try {
      return toEvent(JSON.parse(t));
    } catch {
      return null;
    }
  };
  return {
    push(chunk: string): StreamEvent[] {
      buffer += chunk;
      const out: StreamEvent[] = [];
      let nl: number;
      while ((nl = buffer.indexOf("\n")) !== -1) {
        const e = parseLine(buffer.slice(0, nl));
        buffer = buffer.slice(nl + 1);
        if (e) out.push(e);
      }
      return out;
    },
    /** Call once the stream has ended: parses a final line that had no trailing newline. */
    flush(): StreamEvent[] {
      const e = parseLine(buffer);
      buffer = "";
      return e ? [e] : [];
    },
  };
}

export interface ApiMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Keeps at most `max` messages by dropping the oldest question-and-answer pairs, then makes sure the
 * list starts with a user message (the contract requires first and last to be `user`).
 */
export function trimHistory<T extends { role: "user" | "assistant" }>(messages: readonly T[], max = MAX_MESSAGES): T[] {
  let out = messages.slice();
  while (out.length > max) out = out.slice(2);
  while (out.length && out[0].role !== "user") out = out.slice(1);
  return out;
}

export type TurnStatus = "streaming" | "done" | "stopped" | "error";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Datasets the assistant looked at, in order (assistant only). */
  tools?: { name: string; label: string }[];
  status?: TurnStatus;
  error?: string;
  /** The error offers a "Sign in again" link (401). */
  signIn?: boolean;
  /** The error offers "Try again" (429, cut-off or failed stream). */
  retry?: boolean;
}

/**
 * The request body for the next question: earlier turns that got an answer (failed or empty answers
 * and their questions are left out, so roles alternate), then the new question, trimmed to the limit.
 */
export function buildRequest(history: readonly ChatMessage[], question: string, max = MAX_MESSAGES): ApiMessage[] {
  const out: ApiMessage[] = [];
  for (let i = 0; i < history.length; i++) {
    const m = history[i];
    const next = history[i + 1];
    if (m.role === "user" && next?.role === "assistant" && next.content.trim()) {
      out.push({ role: "user", content: m.content }, { role: "assistant", content: next.content });
      i++;
    }
  }
  out.push({ role: "user", content: question });
  return trimHistory(out, max);
}

/** Friendly copy for a non-200 response before streaming. */
export function errorForStatus(status: number, serverMessage?: string): { message: string; signIn?: boolean; retry?: boolean } {
  switch (status) {
    case 401:
      return { message: "Your session has ended. Sign in again to keep asking.", signIn: true };
    case 429:
      return { message: "That is a lot of questions in a short time. Wait a minute, then try again.", retry: true };
    case 503:
      return { message: "Ask Tamra is not switched on yet. Your administrator needs to finish setting it up." };
    case 400:
      return { message: serverMessage?.trim() ? `That question could not be sent: ${serverMessage.trim()}` : "That question could not be sent. Try rephrasing it." };
    default:
      return { message: "Something went wrong on our side. Try again in a moment.", retry: true };
  }
}
