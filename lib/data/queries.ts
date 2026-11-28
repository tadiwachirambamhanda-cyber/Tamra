import type { Profile } from "@/lib/permissions";
import type * as T from "./types";
// Swap this single import to the Supabase implementation when the DATA lane lands it.
export * from "./fixtures";
export type { T };
export type { Profile };

/** Signatures every implementation must satisfy. */
export interface Queries {
  kpis(p: Profile): Promise<T.Kpi[]>;
  revenueVsTarget(p: Profile, range: T.Range): Promise<T.SeriesPoint[]>;
  pipelineByStage(p: Profile): Promise<T.StageCount[]>;
  targetProgress(p: Profile): Promise<T.TargetProgress[]>;
  overdueInvoices(p: Profile, limit?: number): Promise<T.OverdueInvoice[]>;
  campaigns(p: Profile): Promise<T.CampaignRow[]>;
  stockAlerts(p: Profile, limit?: number): Promise<T.StockAlert[]>;
  recentActivity(p: Profile, limit?: number): Promise<T.ActivityItem[]>;
  payroll(p: Profile): Promise<T.PayrollSummary>; // throws unless p.isCfo
}
