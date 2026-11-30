import { describe, expect, it } from "vitest";
import { isRestrictedPath } from "../../lib/supabase/proxy";

describe("isRestrictedPath", () => {
  it("flags every department page and its sub-paths", () => {
    for (const p of ["/sales", "/finance", "/marketing", "/operations", "/finance/anything"]) {
      expect(isRestrictedPath(p), p).toBe(true);
    }
  });
  it("leaves home, login and unknown paths to the normal flow", () => {
    for (const p of ["/", "/login", "/financeX", "/nope"]) expect(isRestrictedPath(p), p).toBe(false);
  });
});
