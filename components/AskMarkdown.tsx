import { createElement, Fragment, type ReactNode } from "react";

/**
 * A deliberately tiny markdown renderer for Ask Tamra answers: bold, italics, inline code,
 * bullet and numbered lists, simple pipe tables, short headings and paragraphs.
 *
 * Safety: the text is parsed into a small tree and rendered as React elements, so every string is a
 * text node that React escapes. There is no dangerouslySetInnerHTML, raw HTML is shown as literal
 * text, and links are rendered as plain text (no href is ever built from model output).
 */

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "code"; v: string };

export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "h"; c: Inline[] }
  | { t: "ul"; items: Inline[][] }
  | { t: "ol"; items: Inline[][]; start: number }
  | { t: "table"; head: Inline[][]; rows: Inline[][][]; align: ("left" | "right")[] }
  | { t: "pre"; v: string };

/** Inline spans. Unclosed markers stay literal, so a half-streamed "**Over" reads as typed. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ t: "text", v: text });
    text = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length && /[\\`*_|#\-+.[\]()!]/.test(src[i + 1])) {
      text += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === "`") {
      const end = src.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: "code", v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if ((ch === "*" || ch === "_") && src[i + 1] === ch) {
      const marker = ch + ch;
      const end = src.indexOf(marker, i + 2);
      if (end > i + 2 && src[i + 2] !== " ") {
        flush();
        out.push({ t: "strong", c: parseInline(src.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if (ch === "*" || ch === "_") {
      // Single-marker emphasis; "_" only at word boundaries so snake_case names stay intact.
      const prev = src[i - 1];
      const okStart = src[i + 1] && src[i + 1] !== " " && src[i + 1] !== ch && (ch === "*" || !prev || /\W/.test(prev));
      if (okStart) {
        let end = i + 1;
        while ((end = src.indexOf(ch, end)) !== -1) {
          const after = src[end + 1];
          if (src[end - 1] !== " " && src[end + 1] !== ch && (ch === "*" || !after || /\W/.test(after))) break;
          end++;
        }
        if (end !== -1 && end > i + 1) {
          flush();
          out.push({ t: "em", c: parseInline(src.slice(i + 1, end)) });
          i = end + 1;
          continue;
        }
      }
    }
    // Links: keep the label, drop the URL.
    if (ch === "[") {
      const m = /^\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/.exec(src.slice(i));
      if (m) {
        text += m[1];
        i += m[0].length;
        continue;
      }
    }
    text += ch;
    i++;
  }
  flush();
  return out;
}

const UL = /^\s*[-*+]\s+(.*)$/;
const OL = /^\s*(\d{1,3})[.)]\s+(.*)$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const FENCE = /^\s*```/;

function cells(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const out: string[] = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (s[i] === "|") {
      out.push(cur.trim());
      cur = "";
    } else cur += s[i];
  }
  out.push(cur.trim());
  return out;
}

/** Block structure, line by line. */
export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const endPara = () => {
    if (para.length) blocks.push({ t: "p", c: parseInline(para.join(" ")) });
    para = [];
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      endPara();
      i++;
      continue;
    }
    if (FENCE.test(line)) {
      endPara();
      const body: string[] = [];
      i++;
      while (i < lines.length && !FENCE.test(lines[i])) body.push(lines[i++]);
      i++; // closing fence (or end of a half-streamed answer)
      blocks.push({ t: "pre", v: body.join("\n") });
      continue;
    }
    const h = HEADING.exec(line);
    if (h) {
      endPara();
      blocks.push({ t: "h", c: parseInline(h[1]) });
      i++;
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes("-")) {
      endPara();
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c) => (c.endsWith(":") && !c.startsWith(":") ? "right" : "left") as "left" | "right");
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        const r = cells(lines[i]);
        rows.push(head.map((_, j) => parseInline(r[j] ?? "")));
        i++;
      }
      blocks.push({ t: "table", head: head.map(parseInline), rows, align: head.map((_, j) => align[j] ?? "left") });
      continue;
    }
    if (UL.test(line) || OL.test(line)) {
      endPara();
      const ordered = !UL.test(line);
      const items: string[] = [];
      const start = ordered ? Number(OL.exec(line)![1]) : 1;
      while (i < lines.length) {
        const l = lines[i];
        const m = ordered ? OL.exec(l) : UL.exec(l);
        if (m) items.push(ordered ? m[2] : m[1]);
        else if (l.trim() && /^\s{2,}/.test(l) && items.length) items[items.length - 1] += " " + l.trim();
        else break;
        i++;
      }
      const parsed = items.map(parseInline);
      blocks.push(ordered ? { t: "ol", items: parsed, start } : { t: "ul", items: parsed });
      continue;
    }
    para.push(line.trim());
    i++;
  }
  endPara();
  return blocks;
}

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, k) => {
    switch (n.t) {
      case "text":
        return createElement(Fragment, { key: k }, n.v);
      case "strong":
        return createElement("strong", { key: k, className: "font-semibold text-ink" }, renderInline(n.c));
      case "em":
        return createElement("em", { key: k }, renderInline(n.c));
      case "code":
        return createElement("code", { key: k, className: "rounded-[4px] bg-sunken px-1 py-px font-mono text-[0.9em]" }, n.v);
    }
  });
}

/** A figure-like cell (amounts, counts, %, AED) is right-aligned in the serif, like every table in the briefing. */
function isFigure(nodes: Inline[]): boolean {
  const s = nodes.map((n) => (n.t === "text" || n.t === "code" ? n.v : "")).join("").trim();
  return /^(AED\s*)?[-+−▲▼]?\s*[\d.,]+\s*(%|[KMB]|pts)?$/.test(s) && /\d/.test(s);
}

export function Markdown({ text }: { text: string }) {
  const blocks = parseMarkdown(text);
  return createElement(
    Fragment,
    null,
    blocks.map((b, k) => {
      switch (b.t) {
        case "p":
          return createElement("p", { key: k }, renderInline(b.c));
        case "h":
          return createElement("p", { key: k, className: "font-serif text-[18px] font-semibold leading-snug text-ink" }, renderInline(b.c));
        case "ul":
          return createElement(
            "ul",
            { key: k, className: "list-disc space-y-1 pl-5 marker:text-muted" },
            b.items.map((it, j) => createElement("li", { key: j }, renderInline(it))),
          );
        case "ol":
          return createElement(
            "ol",
            { key: k, start: b.start, className: "list-decimal space-y-1 pl-6 marker:font-serif marker:text-muted" },
            b.items.map((it, j) => createElement("li", { key: j }, renderInline(it))),
          );
        case "pre":
          return createElement(
            "pre",
            { key: k, className: "overflow-x-auto rounded-[6px] bg-sunken p-3 font-mono text-[14px]" },
            createElement("code", null, b.v),
          );
        case "table": {
          const right = b.head.map((_, j) => b.align[j] === "right" || (b.rows.length > 0 && b.rows.every((r) => !r[j].length || isFigure(r[j]))));
          return createElement(
            "div",
            { key: k, className: "-mx-1 overflow-x-auto px-1", tabIndex: 0, role: "region", "aria-label": "Table" },
            createElement(
              "table",
              { className: "w-full border-collapse text-[15px]" },
              createElement(
                "thead",
                null,
                createElement(
                  "tr",
                  { className: "border-b-2 border-rule" },
                  b.head.map((h, j) =>
                    createElement("th", { key: j, scope: "col", className: `px-3 pb-2 pt-1 align-bottom text-secondary font-medium text-muted first:pl-0 last:pr-0 ${right[j] ? "text-right" : ""}` }, renderInline(h)),
                  ),
                ),
              ),
              createElement(
                "tbody",
                null,
                b.rows.map((r, i) =>
                  createElement(
                    "tr",
                    { key: i, className: "border-b border-line" },
                    r.map((c, j) =>
                      createElement(
                        "td",
                        { key: j, className: `px-3 py-2 align-top first:pl-0 last:pr-0 ${right[j] ? "num text-right text-[16px] text-ink" : ""}` },
                        renderInline(c),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        }
      }
    }),
  );
}
