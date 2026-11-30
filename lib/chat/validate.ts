export const MAX_MESSAGES = 20;
export const MAX_CHARS = 2_000;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type Parsed = { ok: true; messages: ChatMessage[] } | { ok: false; error: string };

/** Validates the request body strictly: plain text turns only, alternating, ending with the user. */
export function parseMessages(body: unknown): Parsed {
  if (typeof body !== "object" || body === null || !Array.isArray((body as { messages?: unknown }).messages)) {
    return { ok: false, error: "Send a JSON body with a messages array." };
  }
  const raw = (body as { messages: unknown[] }).messages;
  if (raw.length < 1 || raw.length > MAX_MESSAGES) {
    return { ok: false, error: `Send between 1 and ${MAX_MESSAGES} messages.` };
  }
  const out: ChatMessage[] = [];
  for (const m of raw) {
    if (typeof m !== "object" || m === null) return { ok: false, error: "Each message must be an object." };
    const { role, content } = m as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") return { ok: false, error: "Message role must be user or assistant." };
    if (typeof content !== "string" || content.trim() === "") return { ok: false, error: "Message content must be non-empty text." };
    if (content.length > MAX_CHARS) return { ok: false, error: `Messages are limited to ${MAX_CHARS} characters.` };
    out.push({ role, content });
  }
  if (out[0].role !== "user") return { ok: false, error: "The first message must be from the user." };
  if (out[out.length - 1].role !== "user") return { ok: false, error: "The last message must be from the user." };
  for (let i = 1; i < out.length; i++) {
    if (out[i].role === out[i - 1].role) return { ok: false, error: "Messages must alternate between user and assistant." };
  }
  return { ok: true, messages: out };
}

// Best-effort limiter: in-memory, so it is per server instance. It stops a runaway tab or a
// quick burst; it is not a billing control. Real spend limits belong on the Anthropic key.
const WINDOW_MS = 10 * 60_000;
const MAX_REQUESTS = 20;
const hits = new Map<string, number[]>();

export function allowRequest(key: string, now: number = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return true;
}

/** For tests. */
export function resetLimiter() {
  hits.clear();
}
