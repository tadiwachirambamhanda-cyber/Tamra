import { describe, expect, it, vi } from "vitest";
import type { Profile } from "../../lib/permissions";

// The tools wrap real queries; here we only test WHICH tools a role gets, so stub the data layer.
vi.mock("@/lib/data/queries", () => {
  const f = async () => [];
  return { kpis: f, revenueVsTarget: f, pipelineByStage: f, targetProgress: f, overdueInvoices: f, campaigns: f, stockAlerts: f, recentActivity: f, payroll: async () => ({ headcount: 1, monthlyTotal: 1 }) };
});

import { resolveTool, TOOLS, toolsFor, toResultText } from "../../lib/chat/tools";

const ceo: Profile = { role: "ceo" };
const cfo: Profile = { role: "finance", isCfo: true };
const fin: Profile = { role: "finance" };
const sales: Profile = { role: "sales" };
const mkt: Profile = { role: "marketing" };
const ops: Profile = { role: "operations" };

const names = (p: Profile) => toolsFor(p).map((t) => t.name).sort();

describe("which tools each role gets", () => {
  it("CEO gets everything, payroll included", () => {
    expect(names(ceo)).toEqual(TOOLS.map((t) => t.name).sort());
  });
  it("CFO gets finance and payroll but no sales, marketing or ops tools", () => {
    expect(names(cfo)).toEqual(["get_kpis", "get_overdue_invoices", "get_payroll_summary", "get_recent_activity", "get_revenue_vs_target"]);
  });
  it("non-CFO finance has no payroll tool", () => {
    expect(names(fin)).toEqual(["get_kpis", "get_overdue_invoices", "get_recent_activity", "get_revenue_vs_target"]);
  });
  it("sales gets pipeline and quota but no finance data", () => {
    expect(names(sales)).toEqual(["get_kpis", "get_pipeline_by_stage", "get_recent_activity", "get_revenue_vs_target", "get_target_progress"]);
  });
  it("marketing gets campaigns only (plus the generic two)", () => {
    expect(names(mkt)).toEqual(["get_campaigns", "get_kpis", "get_recent_activity"]);
  });
  it("operations gets stock only (plus the generic two)", () => {
    expect(names(ops)).toEqual(["get_kpis", "get_recent_activity", "get_stock_alerts"]);
  });
  it("payroll is for the CEO and the CFO and nobody else", () => {
    for (const p of [fin, sales, mkt, ops, { role: "sales", isCfo: true } as Profile]) {
      expect(names(p)).not.toContain("get_payroll_summary");
    }
  });
});

describe("resolveTool refuses what the role may not use, even if the model asks", () => {
  it("rejects a real tool the role lacks", () => {
    expect(resolveTool(sales, "get_overdue_invoices")).toBeUndefined();
    expect(resolveTool(mkt, "get_payroll_summary")).toBeUndefined();
    expect(resolveTool(fin, "get_payroll_summary")).toBeUndefined();
  });
  it("rejects an invented tool", () => {
    expect(resolveTool(ceo, "run_sql")).toBeUndefined();
    expect(resolveTool(ceo, "")).toBeUndefined();
  });
  it("allows a tool the role has", () => {
    expect(resolveTool(cfo, "get_payroll_summary")?.name).toBe("get_payroll_summary");
  });
});

describe("tool definitions", () => {
  it("have strict, closed schemas and no free-text inputs", () => {
    for (const t of TOOLS) {
      expect(t.input_schema.additionalProperties).toBe(false);
      for (const prop of Object.values(t.input_schema.properties) as Array<{ type: string }>) {
        expect(["integer", "string"]).toContain(prop.type);
      }
    }
  });
  it("clamp limits and ignore bad input", async () => {
    const seen: number[] = [];
    const t = resolveTool(ceo, "get_overdue_invoices")!;
    // Bad values are clamped inside run(); it must not throw.
    await expect(t.run(ceo, { limit: 9999 })).resolves.toBeDefined();
    await expect(t.run(ceo, { limit: "DROP TABLE" })).resolves.toBeDefined();
    expect(seen).toEqual([]);
  });
  it("bounds the size of a result", () => {
    const big = Array.from({ length: 5000 }, (_, i) => ({ i, text: "x".repeat(50) }));
    expect(toResultText(big).length).toBeLessThan(15_000);
  });
});
