import { describe, expect, it } from "vitest";
import { buildRequest, createNdjsonParser, errorForStatus, trimHistory, toEvent, type ChatMessage } from "@/components/AskLogic";

describe("NDJSON parser", () => {
  const lines = [
    { type: "tool", name: "get_overdue_invoices", label: "Overdue invoices" },
    { type: "text", text: "Two customers " },
    { type: "text", text: "are late. ✓ ٢" },
    { type: "done" },
  ].map((o) => JSON.stringify(o) + "\n").join("");

  it("parses whole lines", () => {
    const p = createNdjsonParser();
    expect(p.push(lines)).toEqual([
      { type: "tool", name: "get_overdue_invoices", label: "Overdue invoices" },
      { type: "text", text: "Two customers " },
      { type: "text", text: "are late. ✓ ٢" },
      { type: "done" },
    ]);
  });

  it("tolerates chunk boundaries anywhere, including inside a JSON line", () => {
    for (let size = 1; size <= 17; size++) {
      const p = createNdjsonParser();
      const out = [];
      for (let i = 0; i < lines.length; i += size) out.push(...p.push(lines.slice(i, i + size)));
      out.push(...p.flush());
      expect(out.map((e) => e.type)).toEqual(["tool", "text", "text", "done"]);
      expect(out.filter((e) => e.type === "text").map((e) => (e as { text: string }).text).join("")).toBe("Two customers are late. ✓ ٢");
    }
  });

  it("splits a multi-byte character across byte chunks when decoded with stream:true", () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ type: "text", text: "AED ٣٫٢ م" }) + "\n");
    const p = createNdjsonParser();
    const d = new TextDecoder();
    const out = [];
    for (let i = 0; i < bytes.length; i += 3) out.push(...p.push(d.decode(bytes.slice(i, i + 3), { stream: true })));
    expect(out).toEqual([{ type: "text", text: "AED ٣٫٢ م" }]);
  });

  it("parses a final line with no trailing newline on flush", () => {
    const p = createNdjsonParser();
    expect(p.push('{"type":"text","text":"a"}\n{"type":"do')).toHaveLength(1);
    expect(p.push('ne"}')).toEqual([]);
    expect(p.flush()).toEqual([{ type: "done" }]);
  });

  it("skips blank lines, CRLF, invalid JSON and unknown types", () => {
    const p = createNdjsonParser();
    expect(p.push('\n\r\nnot json\n{"type":"mystery"}\n{"type":"text"}\n{"type":"text","text":"ok"}\r\n')).toEqual([{ type: "text", text: "ok" }]);
  });

  it("validates events", () => {
    expect(toEvent({ type: "tool", name: "x" })).toEqual({ type: "tool", name: "x", label: "x" });
    expect(toEvent({ type: "error" })).toEqual({ type: "error", message: "Something went wrong." });
    expect(toEvent(null)).toBeNull();
    expect(toEvent([1])).toBeNull();
  });
});

const turn = (n: number): ChatMessage[] => [
  { id: `u${n}`, role: "user", content: `q${n}` },
  { id: `a${n}`, role: "assistant", content: `a${n}`, status: "done" },
];

describe("history trimming", () => {
  it("keeps at most 20 messages by dropping the oldest pairs", () => {
    const all = Array.from({ length: 13 }, (_, i) => turn(i)).flat();
    const kept = trimHistory(all);
    expect(kept).toHaveLength(20);
    expect(kept[0].content).toBe("q3");
    expect(kept.at(-1)!.content).toBe("a12");
  });

  it("never starts with an assistant message", () => {
    const odd: ChatMessage[] = [{ id: "x", role: "assistant", content: "stray" }, ...turn(1)];
    expect(trimHistory(odd)[0].role).toBe("user");
  });

  it("builds a request that starts and ends with the user and fits the limit", () => {
    const history = Array.from({ length: 12 }, (_, i) => turn(i)).flat();
    const req = buildRequest(history, "new question");
    expect(req.length).toBeLessThanOrEqual(20);
    expect(req[0].role).toBe("user");
    expect(req.at(-1)).toEqual({ role: "user", content: "new question" });
    // Roles alternate.
    req.forEach((m, i) => expect(m.role).toBe(i % 2 === 0 ? "user" : "assistant"));
  });

  it("leaves out failed or empty answers and their questions", () => {
    const history: ChatMessage[] = [
      ...turn(1),
      { id: "u2", role: "user", content: "q2" },
      { id: "a2", role: "assistant", content: "", status: "error", error: "429" },
    ];
    expect(buildRequest(history, "q3").map((m) => m.content)).toEqual(["q1", "a1", "q3"]);
  });
});

describe("error copy", () => {
  it("maps statuses to friendly messages", () => {
    expect(errorForStatus(401).signIn).toBe(true);
    expect(errorForStatus(429).message).toMatch(/wait/i);
    expect(errorForStatus(503).message).toMatch(/not switched on yet/);
    expect(errorForStatus(500).retry).toBe(true);
  });
});
