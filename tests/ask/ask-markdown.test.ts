import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Markdown, parseInline, parseMarkdown } from "@/components/AskMarkdown";

const html = (text: string) => renderToStaticMarkup(createElement(Markdown, { text }));

describe("Ask markdown renderer", () => {
  it("escapes raw HTML instead of rendering it", () => {
    const out = html('<script>alert(1)</script> and <img src=x onerror="alert(2)"> **<b>bold</b>**');
    expect(out).not.toContain("<script");
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<b>");
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).toContain("&lt;img src=x onerror=&quot;alert(2)&quot;&gt;");
  });

  it("never emits links or hrefs from model output", () => {
    const out = html("See [the report](javascript:alert(1)) and <a href='https://evil'>x</a>");
    expect(out).not.toMatch(/<a[\s>]/);
    expect(out).toBe("<p>See the report and &lt;a href=&#x27;https://evil&#x27;&gt;x&lt;/a&gt;</p>");
  });

  it("renders bold, italics and inline code", () => {
    expect(html("**Two** customers, *mostly* `get_overdue_invoices`")).toBe(
      '<p><strong class="font-semibold text-ink">Two</strong> customers, <em>mostly</em> <code class="rounded-[4px] bg-sunken px-1 py-px font-mono text-[0.9em]">get_overdue_invoices</code></p>',
    );
  });

  it("keeps snake_case and unclosed markers literal", () => {
    expect(parseInline("snake_case_name")).toEqual([{ t: "text", v: "snake_case_name" }]);
    expect(parseInline("**half")).toEqual([{ t: "text", v: "**half" }]);
  });

  it("parses bullet and numbered lists", () => {
    const b = parseMarkdown("Intro\n- one\n- two\n\n1. first\n2. second");
    expect(b.map((x) => x.t)).toEqual(["p", "ul", "ol"]);
    const out = html("- one\n- two");
    expect(out).toContain("<ul");
    expect(out.match(/<li>/g)).toHaveLength(2);
  });

  it("parses a pipe table and right-aligns figure columns in the serif", () => {
    const md = "| Customer | Overdue |\n|---|---:|\n| Al Noor | AED 312,400 |\n| <i>x</i> | 12 |";
    const [t] = parseMarkdown(md);
    expect(t.t).toBe("table");
    const out = html(md);
    expect(out).toContain("<table");
    expect(out).toContain('scope="col"');
    expect(out).toContain("num text-right");
    expect(out).toContain("&lt;i&gt;x&lt;/i&gt;");
  });

  it("does not treat a lone pipe sentence as a table", () => {
    expect(parseMarkdown("a | b").map((x) => x.t)).toEqual(["p"]);
  });
});
