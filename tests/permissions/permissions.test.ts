import { describe, expect, it } from "vitest";
import { canAccess, canOpen, DOMAINS, PAGES, pagesFor, type Domain, type Profile } from "@/lib/permissions";

const ceo: Profile = { role: "ceo" };
const cfo: Profile = { role: "finance", isCfo: true };
const fin: Profile = { role: "finance", isCfo: false };
const sales: Profile = { role: "sales" };
const mkt: Profile = { role: "marketing" };
const ops: Profile = { role: "operations" };

// Independent expectation table (not derived from the implementation).
const ALL = [...DOMAINS];
const EXPECT: Array<[string, Profile, Domain[]]> = [
  ["ceo", ceo, ALL],
  ["finance cfo", cfo, ["finance", "payroll", "teams_finance"]],
  ["finance non-cfo", fin, ["finance", "teams_finance"]],
  ["sales", sales, ["crm", "targets", "teams_sales"]],
  ["marketing", mkt, ["marketing"]],
  ["operations", ops, ["erp", "teams_operations"]],
];

describe("canAccess: every role x domain", () => {
  for (const [name, profile, allowed] of EXPECT) {
    for (const d of DOMAINS) {
      const want = allowed.includes(d);
      it(`${name} ${want ? "can" : "cannot"} read ${d}`, () => {
        expect(canAccess(profile, d)).toBe(want);
      });
    }
  }
});

describe("payroll", () => {
  it("is readable by CEO and CFO only", () => {
    expect(canAccess(ceo, "payroll")).toBe(true);
    expect(canAccess(cfo, "payroll")).toBe(true);
  });
  it("is denied to non-CFO finance, sales, marketing, operations", () => {
    for (const p of [fin, sales, mkt, ops]) expect(canAccess(p, "payroll")).toBe(false);
  });
  it("ignores isCfo on non-finance roles", () => {
    for (const role of ["sales", "marketing", "operations"] as const) {
      expect(canAccess({ role, isCfo: true }, "payroll")).toBe(false);
    }
  });
});

describe("role specifics", () => {
  it("sales sees the whole team crm", () => {
    expect(canAccess(sales, "crm")).toBe(true);
    expect(canAccess(sales, "teams_sales")).toBe(true);
  });
  it("marketing is denied crm, erp, finance", () => {
    for (const d of ["crm", "erp", "finance"] as const) expect(canAccess(mkt, d)).toBe(false);
  });
});

const PAGE_EXPECT: Array<[string, Profile, string[]]> = [
  ["ceo", ceo, ["/", "/sales", "/finance", "/marketing", "/operations", "/ask"]],
  ["cfo", cfo, ["/", "/finance", "/ask"]],
  ["finance non-cfo", fin, ["/", "/finance", "/ask"]],
  ["sales", sales, ["/", "/sales", "/ask"]],
  ["marketing", mkt, ["/", "/marketing", "/ask"]],
  ["operations", ops, ["/", "/operations", "/ask"]],
];

describe("canOpen: every page", () => {
  for (const [name, profile, open] of PAGE_EXPECT) {
    for (const page of PAGES) {
      const want = open.includes(page.href);
      it(`${name} ${want ? "can" : "cannot"} open ${page.href}`, () => {
        expect(canOpen(profile, page.href)).toBe(want);
      });
    }
    it(`${name} pagesFor matches`, () => {
      expect(pagesFor(profile).map((p) => p.href).sort()).toEqual([...open].sort());
    });
  }
  it("the chat page is open to every role", () => {
    for (const p of [ceo, cfo, fin, sales, mkt, ops]) expect(canOpen(p, "/ask")).toBe(true);
  });
  it("covers sub-paths and rejects unknown paths", () => {
    expect(canOpen(sales, "/sales/deals/1")).toBe(true);
    expect(canOpen(mkt, "/sales/deals/1")).toBe(false);
    expect(canOpen(ceo, "/nope")).toBe(false);
    expect(canOpen(ceo, "/salesforce")).toBe(false);
  });
});
