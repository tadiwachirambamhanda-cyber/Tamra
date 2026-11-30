import { describe, expect, it } from "vitest";
import { config } from "../../proxy";

const re = new RegExp("^" + config.matcher[0] + "$");

describe("proxy matcher", () => {
  it("guards dashboard pages", () => {
    for (const p of ["/", "/sales", "/finance", "/marketing", "/operations", "/login"]) {
      expect(re.test(p), p).toBe(true);
    }
  });
  it("leaves the cron sync route to its own Bearer check", () => {
    expect(re.test("/api/sync")).toBe(false);
  });
  it("skips static assets", () => {
    expect(re.test("/_next/static/chunk.js")).toBe(false);
    expect(re.test("/logo.svg")).toBe(false);
  });
});
