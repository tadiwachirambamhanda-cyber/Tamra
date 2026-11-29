import { describe, expect, it } from "vitest";
import { devPreviewBypass } from "@/lib/supabase/proxy";

describe("devPreviewBypass (dev-only login skip for screenshots)", () => {
  it("is inert in production, whatever DEV_ROLE says", () => {
    for (const role of ["ceo", "cfo", "finance", "sales", "marketing", "operations", "anything"]) {
      expect(devPreviewBypass({ NODE_ENV: "production", DEV_ROLE: role })).toBe(false);
    }
  });
  it("is inert when DEV_ROLE is unset or blank", () => {
    for (const env of ["development", "test", undefined]) {
      expect(devPreviewBypass({ NODE_ENV: env })).toBe(false);
      expect(devPreviewBypass({ NODE_ENV: env, DEV_ROLE: "" })).toBe(false);
      expect(devPreviewBypass({ NODE_ENV: env, DEV_ROLE: "   " })).toBe(false);
    }
  });
  it("applies only outside production with DEV_ROLE set", () => {
    expect(devPreviewBypass({ NODE_ENV: "development", DEV_ROLE: "ceo" })).toBe(true);
  });
});
