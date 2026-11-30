import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { runChat, type ChatEvent } from "@/lib/chat/run";
import { allowRequest, parseMessages } from "@/lib/chat/validate";

// A question can take a few tool rounds; give the function room.
export const maxDuration = 60;

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  // 1. Who is asking, and what role? From the database, never from the request.
  const profile = await getCurrentProfile();
  if (!profile) return json({ error: "Sign in to use Ask Tamra." }, 401);

  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "Ask Tamra is not switched on yet." }, 503);

  // 2. Strict input checks.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Send a JSON body." }, 400);
  }
  const parsed = parseMessages(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  // 3. Best-effort per-person rate limit.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !allowRequest(user.id)) return json({ error: "You're asking quickly. Wait a moment and try again." }, 429);

  // 4. Stream newline-delimited JSON events (see docs/CONTRACT.md).
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: ChatEvent) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
        } catch {
          // The client went away; nothing to do.
        }
      };
      await runChat(profile, parsed.messages, send, req.signal);
      try {
        controller.close();
      } catch {
        // Already closed.
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
