import "server-only";
import { canAccess, type Profile } from "@/lib/permissions";
import * as q from "@/lib/data/queries";
import type { Range } from "@/lib/data/types";

/**
 * The only things the chat model can do. Each tool wraps ONE existing role-checked query,
 * takes tiny validated inputs (never SQL, never free text that reaches the database), and
 * is offered to the model ONLY when the caller's role may read that data. The queries run
 * through the signed-in user's Supabase session, so row-level security applies as well.
 */

export interface ChatTool {
  name: string;
  /** Short human label shown in the UI as "Looked at: <label>". */
  label: string;
  description: string;
  input_schema: { type: "object"; properties: Record<string, unknown>; required: readonly string[]; additionalProperties: false };
  /** Is this tool available to the caller's role? */
  allowed: (p: Profile) => boolean;
  /** Runs the tool with already-validated input. */
  run: (p: Profile, input: Record<string, unknown>) => Promise<unknown>;
}

const RANGES: readonly Range[] = ["7d", "30d", "90d", "12m"];
const none = { type: "object", properties: {}, required: [], additionalProperties: false } as const;
const limitSchema = (max: number) =>
  ({
    type: "object",
    properties: { limit: { type: "integer", description: `How many rows to return, 1 to ${max}.`, minimum: 1, maximum: max } },
    required: [],
    additionalProperties: false,
  }) as const;

function clampLimit(v: unknown, def: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : def;
  return Math.min(Math.max(n, 1), max);
}

export const TOOLS: readonly ChatTool[] = [
  {
    name: "get_kpis",
    label: "Headline figures",
    description:
      "Headline figures for the departments the user can read: revenue, target attainment, pipeline, deals won, receivables, overdue, collection rate, cash in, marketing spend, leads, cost per lead, open orders, on-time delivery, stock alerts, inventory value. Each has a label, value, unit (aed, count or pct) and an optional percent change on last month. Start here for broad questions.",
    input_schema: none,
    allowed: () => true,
    run: (p) => q.kpis(p),
  },
  {
    name: "get_revenue_vs_target",
    label: "Revenue against target",
    description:
      "Revenue over time with the sales target where one exists. range is 7d or 30d (daily points), 90d (weekly) or 12m (monthly). Each point has a label, actual revenue and an optional target, in AED.",
    input_schema: {
      type: "object",
      properties: { range: { type: "string", enum: [...RANGES], description: "Time range." } },
      required: ["range"],
      additionalProperties: false,
    },
    allowed: (p) => canAccess(p, "crm") || canAccess(p, "finance"),
    run: (p, i) => q.revenueVsTarget(p, RANGES.includes(i.range as Range) ? (i.range as Range) : "30d"),
  },
  {
    name: "get_pipeline_by_stage",
    label: "Sales pipeline",
    description: "Open deals by stage: stage name, number of deals and total amount in AED.",
    input_schema: none,
    allowed: (p) => canAccess(p, "crm"),
    run: (p) => q.pipelineByStage(p),
  },
  {
    name: "get_target_progress",
    label: "Quota progress",
    description: "Each account manager's achieved amount against their quota for the current quarter, in AED.",
    input_schema: none,
    allowed: (p) => canAccess(p, "crm") && canAccess(p, "targets"),
    run: (p) => q.targetProgress(p),
  },
  {
    name: "get_overdue_invoices",
    label: "Overdue invoices",
    description: "The largest overdue sales invoices: customer, due date, amount due in AED and days overdue.",
    input_schema: limitSchema(25),
    allowed: (p) => canAccess(p, "finance"),
    run: (p, i) => q.overdueInvoices(p, clampLimit(i.limit, 10, 25)),
  },
  {
    name: "get_campaigns",
    label: "Marketing campaigns",
    description: "Marketing campaigns with channel (google, meta or linkedin), spend in AED, leads, cost per lead and deals won.",
    input_schema: none,
    allowed: (p) => canAccess(p, "marketing"),
    run: (p) => q.campaigns(p),
  },
  {
    name: "get_stock_alerts",
    label: "Stock alerts",
    description: "Products at or below their reorder level: SKU, name, on hand, reorder level and any incoming quantity and ETA.",
    input_schema: limitSchema(25),
    allowed: (p) => canAccess(p, "erp"),
    run: (p, i) => q.stockAlerts(p, clampLimit(i.limit, 10, 25)),
  },
  {
    name: "get_recent_activity",
    label: "Recent activity",
    description: "The latest invoices, payments, orders, deals and team messages the user can see, newest first.",
    input_schema: limitSchema(25),
    allowed: () => true,
    run: (p, i) => q.recentActivity(p, clampLimit(i.limit, 10, 25)),
  },
  {
    name: "get_payroll_summary",
    label: "Payroll summary",
    description: "Headcount and total monthly payroll in AED (salary plus allowances). Restricted: only the CEO and CFO ever have this tool.",
    input_schema: none,
    allowed: (p) => canAccess(p, "payroll"),
    run: (p) => q.payroll(p),
  },
];

export function toolsFor(profile: Profile): ChatTool[] {
  return TOOLS.filter((t) => t.allowed(profile));
}

/** Looks a tool up for this caller. Returns undefined if the role may not use it, even if the model asks. */
export function resolveTool(profile: Profile, name: string): ChatTool | undefined {
  const t = TOOLS.find((x) => x.name === name);
  return t && t.allowed(profile) ? t : undefined;
}

const MAX_RESULT_CHARS = 14_000;

/** Serialises a tool result for the model, bounded in size. */
export function toResultText(value: unknown): string {
  const s = JSON.stringify(value);
  return s.length > MAX_RESULT_CHARS ? s.slice(0, MAX_RESULT_CHARS) + '..."(truncated)"' : s;
}
