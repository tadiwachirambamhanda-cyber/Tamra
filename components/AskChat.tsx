"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  MAX_CHARS,
  MAX_MESSAGES,
  buildRequest,
  createNdjsonParser,
  errorForStatus,
  trimHistory,
  type ChatMessage,
} from "./AskLogic";
import { Markdown } from "./AskMarkdown";

let seq = 0;
const newId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Near the bottom of the page, so following the stream will not yank someone reading earlier turns. */
function nearBottom() {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
}

export function AskChat({ suggestions, intro }: { suggestions: string[]; intro?: ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [trimmed, setTrimmed] = useState(false);
  const [announce, setAnnounce] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const id = useId();

  const patch = useCallback((msgId: string, fn: (m: ChatMessage) => ChatMessage) => {
    setMessages((all) => all.map((m) => (m.id === msgId ? fn(m) : m)));
  }, []);

  // Keep the newest words in view while streaming, unless the reader scrolled up.
  useEffect(() => {
    if (follow.current) endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Grow the box with its content, up to about six lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [draft]);

  const send = useCallback(
    async (raw: string, base: ChatMessage[] = messages) => {
      const question = raw.trim().slice(0, MAX_CHARS);
      if (!question || streaming) return;
      const body = { messages: buildRequest(base, question) };
      const userMsg: ChatMessage = { id: newId(), role: "user", content: question };
      const reply: ChatMessage = { id: newId(), role: "assistant", content: "", tools: [], status: "streaming" };
      const next = [...base, userMsg, reply];
      const kept = trimHistory(next, MAX_MESSAGES);
      if (kept.length < next.length) setTrimmed(true);
      setMessages(kept);
      setDraft("");
      setStreaming(true);
      setAnnounce("Tamra is answering.");
      follow.current = true;

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      let finished = false;
      let text = "";
      const fail = (error: string) => {
        finished = true;
        patch(reply.id, (m) => ({ ...m, status: "error", error, retry: true }));
        setAnnounce(error);
      };
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          let serverMessage: string | undefined;
          try {
            const j = (await res.json()) as { error?: unknown };
            if (typeof j.error === "string") serverMessage = j.error;
          } catch {
            /* not JSON */
          }
          const e = errorForStatus(res.status, serverMessage);
          finished = true;
          patch(reply.id, (m) => ({ ...m, status: "error", error: e.message, signIn: e.signIn, retry: e.retry }));
          setAnnounce(e.message);
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        const parser = createNdjsonParser();
        const apply = (events: ReturnType<typeof parser.push>) => {
          for (const ev of events) {
            if (finished) return;
            if (ev.type === "tool") {
              patch(reply.id, (m) =>
                m.tools?.some((t) => t.name === ev.name) ? m : { ...m, tools: [...(m.tools ?? []), { name: ev.name, label: ev.label }] },
              );
            } else if (ev.type === "text") {
              text += ev.text;
              patch(reply.id, (m) => ({ ...m, content: m.content + ev.text }));
            } else if (ev.type === "error") {
              fail(ev.message);
            } else if (ev.type === "done") {
              finished = true;
              patch(reply.id, (m) => ({ ...m, status: "done" }));
              setAnnounce(text.trim() ? `Tamra answered: ${text.trim()}` : "Tamra finished without an answer.");
            }
          }
        };
        // Stop must end the read even if the body stream does not error on abort.
        ctrl.signal.addEventListener("abort", () => void reader.cancel().catch(() => {}), { once: true });
        while (!finished) {
          const { value, done } = await reader.read();
          if (done) break;
          follow.current = nearBottom();
          apply(parser.push(decoder.decode(value, { stream: true })));
        }
        if (!finished && ctrl.signal.aborted) throw new DOMException("Stopped", "AbortError");
        if (!finished) apply([...parser.push(decoder.decode()), ...parser.flush()]);
        if (finished) await reader.cancel().catch(() => {});
        else fail(text.trim() ? "The answer was cut off before it finished. Try asking again." : "Tamra did not send an answer. Try asking again.");
      } catch {
        if (ctrl.signal.aborted) {
          finished = true;
          patch(reply.id, (m) => ({ ...m, status: "stopped" }));
          setAnnounce("Stopped.");
        } else {
          fail("Could not reach Tamra. Check your connection and try again.");
        }
      } finally {
        if (abortRef.current === ctrl) abortRef.current = null;
        setStreaming(false);
      }
    },
    [messages, streaming, patch],
  );

  const stop = () => abortRef.current?.abort();

  const clear = () => {
    abortRef.current?.abort();
    setMessages([]);
    setTrimmed(false);
    setAnnounce("Conversation cleared.");
    inputRef.current?.focus();
  };

  /** Ask the last question again (after a 429 or a cut-off answer): the failed turn is replaced. */
  const retry = (msgId: string) => {
    const idx = messages.findIndex((m) => m.id === msgId);
    const q = messages[idx - 1];
    if (idx < 1 || q?.role !== "user") return;
    void send(q.content, messages.slice(0, idx - 1));
  };

  const canSend = draft.trim().length > 0 && !streaming;
  const count = draft.length;

  return (
    <div className="-mb-16 flex min-h-[calc(100dvh-140px)] max-w-[70ch] flex-col lg:min-h-[calc(100dvh-74px)]">
      {intro}

      <div className="flex-1">
        {messages.length > 0 && (
          <div className="mb-2 flex items-center justify-between gap-4 border-b border-line pb-2">
            <h2 className="text-secondary font-medium text-muted">Conversation</h2>
            <button type="button" onClick={clear} className="link text-secondary">
              Clear conversation
            </button>
          </div>
        )}

        {trimmed && messages.length > 0 && (
          <p className="py-2 text-meta text-muted">Earlier messages were dropped to keep the conversation to {MAX_MESSAGES} messages.</p>
        )}

        {messages.length === 0 ? (
          <section aria-labelledby={`${id}-try`} className="border-t-2 border-rule pt-4">
            <h2 id={`${id}-try`} className="font-serif text-section font-semibold">
              Try one of these
            </h2>
            <ul className="mt-3 border-t border-line">
              {suggestions.map((q) => (
                <li key={q} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => void send(q)}
                    className="group flex w-full items-baseline justify-between gap-4 rounded-[6px] px-2 py-3 text-left text-body text-ink transition-colors duration-[120ms] hover:bg-sunken"
                  >
                    <span>{q}</span>
                    <span aria-hidden="true" className="shrink-0 text-secondary text-muted group-hover:text-accent">
                      Ask
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <ol aria-label="Conversation" aria-busy={streaming} className="grid">
            {messages.map((m) => (m.role === "user" ? <Question key={m.id} m={m} /> : <Answer key={m.id} m={m} onRetry={() => retry(m.id)} />))}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      {/* Screen readers hear the finished answer once, not every streamed fragment. */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) void send(draft);
        }}
        className="sticky bottom-0 z-10 mt-6 border-t border-line bg-canvas pb-[max(16px,env(safe-area-inset-bottom))] pt-3"
      >
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${id}-q`} className="text-secondary font-medium text-ink-2">
            Your question
          </label>
          <span id={`${id}-count`} className={`text-meta ${count >= MAX_CHARS ? "text-bad" : "text-muted"}`}>
            {count.toLocaleString("en-GB")} of {MAX_CHARS.toLocaleString("en-GB")} characters
          </span>
        </div>
        <div className="mt-1.5 flex items-end gap-2">
          <textarea
            ref={inputRef}
            id={`${id}-q`}
            rows={1}
            value={draft}
            maxLength={MAX_CHARS}
            aria-describedby={`${id}-hint ${id}-count`}
            placeholder="Ask about your figures"
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_CHARS))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (canSend) void send(draft);
              }
            }}
            className="block min-h-11 w-full min-w-0 resize-none rounded-[6px] border border-line bg-surface px-3 py-[9px] text-body text-ink outline-none transition-colors duration-[120ms] placeholder:text-muted hover:border-axis focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
          {streaming ? (
            <button
              type="button"
              onClick={stop}
              className="h-11 shrink-0 rounded-[6px] border border-ink bg-surface px-4 text-body font-medium text-ink transition-colors duration-[120ms] hover:bg-sunken"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              className="h-11 shrink-0 rounded-[6px] bg-accent px-4 text-body font-medium text-on-accent transition-opacity duration-[120ms] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Send
            </button>
          )}
        </div>
        <p id={`${id}-hint`} className="mt-1.5 text-meta text-muted">
          Enter sends, Shift and Enter starts a new line.
        </p>
      </form>
    </div>
  );
}

function Question({ m }: { m: ChatMessage }) {
  return (
    <li className="pt-6">
      <p className="text-secondary font-medium text-muted">You asked</p>
      <p className="mt-1 whitespace-pre-wrap break-words font-serif text-[20px] leading-[1.35] text-ink">{m.content}</p>
    </li>
  );
}

function Answer({ m, onRetry }: { m: ChatMessage; onRetry: () => void }) {
  const live = m.status === "streaming";
  return (
    <li className="border-b border-line pb-6 pt-4">
      <p className="text-secondary font-medium text-muted">Tamra</p>
      {m.tools && m.tools.length > 0 && (
        <ul aria-label="Data looked at" className="mt-2 flex flex-wrap gap-1.5">
          {m.tools.map((t) => (
            <li key={t.name} className="rounded-[4px] border border-line bg-surface px-2 py-0.5 text-secondary text-ink-2">
              <span className="text-muted">Looked at:</span> {t.label}
            </li>
          ))}
        </ul>
      )}
      {(m.content || live) && (
        <div className="mt-3 grid gap-3 break-words text-body text-ink [overflow-wrap:anywhere]">
          {m.content ? <Markdown text={m.content} /> : null}
          {live && (
            <p className="flex items-center gap-2 text-secondary text-muted">
              <span aria-hidden="true" className="ask-caret inline-block h-[1em] w-[2px] bg-accent" />
              {m.content ? "Still writing" : m.tools?.length ? "Reading the figures" : "Thinking"}
            </p>
          )}
        </div>
      )}
      {m.status === "stopped" && <p className="mt-3 text-secondary text-muted">Stopped. Ask again whenever you are ready.</p>}
      {m.status === "error" && m.error && (
        <div role="alert" className="mt-3 rounded-[6px] border border-line border-l-2 border-l-bad bg-surface px-3 py-2.5 text-secondary text-ink-2">
          <p>
            <span aria-hidden="true" className="mr-1 text-bad">
              ⚠
            </span>
            {m.error}
          </p>
          {(m.signIn || m.retry) && (
            <p className="mt-1.5">
              {m.signIn ? (
                <a href="/login" className="link">
                  Sign in again
                </a>
              ) : (
                <button type="button" onClick={onRetry} className="link">
                  Try again
                </button>
              )}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
