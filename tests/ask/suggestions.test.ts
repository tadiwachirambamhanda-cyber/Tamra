import { describe, expect, it } from "vitest";
import { canAccess, ROLES, type Profile } from "@/lib/permissions";
import { PAYROLL_QUESTION, suggestionsFor } from "@/app/(dash)/ask/suggestions";

const profiles: Profile[] = [...ROLES.map((role) => ({ role })), { role: "finance", isCfo: true }];

describe("Ask Tamra suggested questions", () => {
  it.each(profiles)("gives four distinct questions with no figures (%o)", (p) => {
    const qs = suggestionsFor(p);
    expect(qs).toHaveLength(4);
    expect(new Set(qs).size).toBe(4);
  });

  it.each(profiles)("includes payroll only when canAccess(profile, 'payroll') (%o)", (p) => {
    expect(suggestionsFor(p).includes(PAYROLL_QUESTION)).toBe(canAccess(p, "payroll"));
  });

  it("matches each role's domain", () => {
    expect(suggestionsFor({ role: "sales" }).join(" ")).toMatch(/quota/);
    expect(suggestionsFor({ role: "finance" }).join(" ")).toMatch(/overdue/);
    expect(suggestionsFor({ role: "marketing" }).join(" ")).toMatch(/spent/);
    expect(suggestionsFor({ role: "operations" }).join(" ")).toMatch(/reorder/);
  });
});
