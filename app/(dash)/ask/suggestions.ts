import { canAccess, type Profile } from "@/lib/permissions";

// Suggested first questions, chosen on the server from what the role may read. Questions only: no figures.
const Q = {
  quotaPace: "How is the sales team pacing against this quarter's quota?",
  behind: "Who is furthest behind their sales target?",
  pipeline: "Which open deals in the pipeline are the largest?",
  won: "How many deals have we won so far this month?",
  overdue: "Which customers have the largest overdue balances?",
  ageing: "How much of our overdue money is more than 60 days late?",
  collected: "How much cash have we collected this month?",
  collectionRate: "How does our collection rate compare with the 90% goal?",
  channelCpl: "Which marketing channel brings in leads at the lowest cost?",
  spend: "How much have we spent on each channel this month?",
  campaignDeals: "Which campaigns have won the most deals?",
  leads: "How many new leads came in this month?",
  stock: "Which products are below their reorder level?",
  openOrders: "Which customer orders are still open?",
  onTime: "How is on-time delivery this month?",
  incoming: "What stock is due to arrive next, and when?",
  revenue: "How is revenue tracking against target this month?",
  payroll: "What is our total monthly payroll, and how many people does it cover?",
} as const;

/** Exactly four role-appropriate questions. The payroll question appears only when canAccess(profile, 'payroll'). */
export function suggestionsFor(profile: Profile): string[] {
  const payroll = canAccess(profile, "payroll");
  let qs: string[];
  if (profile.role === "ceo") {
    qs = [Q.revenue, Q.overdue, Q.stock, payroll ? Q.payroll : Q.channelCpl];
  } else if (canAccess(profile, "finance")) {
    qs = [Q.overdue, Q.collected, Q.ageing, payroll ? Q.payroll : Q.collectionRate];
  } else if (canAccess(profile, "crm")) {
    qs = [Q.quotaPace, Q.behind, Q.pipeline, Q.won];
  } else if (canAccess(profile, "marketing")) {
    qs = [Q.channelCpl, Q.spend, Q.campaignDeals, Q.leads];
  } else if (canAccess(profile, "erp")) {
    qs = [Q.stock, Q.openOrders, Q.onTime, Q.incoming];
  } else {
    qs = [];
  }
  return payroll ? qs : qs.filter((q) => q !== Q.payroll);
}

export const PAYROLL_QUESTION = Q.payroll;
