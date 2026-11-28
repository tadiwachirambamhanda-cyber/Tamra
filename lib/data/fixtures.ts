// Fixture implementation of the Queries contract (lib/data/queries.ts).
// Realistic, deterministic Tamra numbers (office furniture B2B, UAE / KSA / Oman), money in AED,
// data up to Thursday 2026-11-26. Every function refuses domains the profile cannot read,
// exactly like the Supabase implementation must (defence in depth; RLS is the real wall).
import { canAccess, type Domain, type Profile } from "@/lib/permissions";
import type * as T from "./types";
import type { Queries } from "./queries";

const AS_OF = new Date(Date.UTC(2026, 10, 26)); // 2026-11-26

function deny(domain: string): never {
  throw new Error(`Forbidden: this profile cannot read ${domain} data`);
}
function need(p: Profile, domain: Domain) {
  if (!canAccess(p, domain)) deny(domain);
}

/** Small deterministic PRNG so fixtures are stable between renders. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const round = (n: number, to = 100) => Math.round(n / to) * to;

// ---------------------------------------------------------------------------
// KPIs
// ---------------------------------------------------------------------------
interface KpiDef extends T.Kpi { domains: readonly Domain[] } // readable when ANY domain is readable

const KPI_DEFS: KpiDef[] = [
  { key: "revenue_mtd", label: "Revenue, Nov to date", value: 3_912_400, unit: "aed", deltaPct: 6.4, domains: ["finance", "crm"] },
  { key: "target_attainment", label: "Q4 target attainment", value: 87.3, unit: "pct", deltaPct: 4.1, domains: ["targets"] },
  { key: "pipeline_value", label: "Open pipeline", value: 18_640_000, unit: "aed", deltaPct: 4.2, domains: ["crm"] },
  { key: "deals_won", label: "Deals won this month", value: 23, unit: "count", deltaPct: -8.0, domains: ["crm"] },
  { key: "win_rate", label: "Win rate", value: 31.5, unit: "pct", deltaPct: 2.3, domains: ["crm"] },
  { key: "receivables", label: "Receivables", value: 6_482_900, unit: "aed", deltaPct: -3.1, domains: ["finance"] },
  { key: "overdue_amount", label: "Overdue invoices", value: 1_268_350, unit: "aed", deltaPct: 12.4, domains: ["finance"] },
  { key: "collection_rate", label: "Invoice collection rate", value: 82.6, unit: "pct", deltaPct: 1.8, domains: ["finance"] },
  { key: "cash_in_mtd", label: "Cash collected, Nov", value: 3_407_800, unit: "aed", deltaPct: 5.2, domains: ["finance"] },
  { key: "marketing_spend", label: "Marketing spend, Nov", value: 186_400, unit: "aed", deltaPct: 9.8, domains: ["marketing"] },
  { key: "leads", label: "Leads this month", value: 412, unit: "count", deltaPct: 14.2, domains: ["marketing"] },
  { key: "cost_per_lead", label: "Cost per lead", value: 452, unit: "aed", deltaPct: -4.0, domains: ["marketing"] },
  { key: "open_orders", label: "Open sales orders", value: 148, unit: "count", deltaPct: 3.5, domains: ["erp"] },
  { key: "on_time_delivery", label: "On-time delivery", value: 93.4, unit: "pct", deltaPct: -1.2, domains: ["erp"] },
  { key: "stock_alerts", label: "SKUs below reorder", value: 9, unit: "count", deltaPct: 28.6, domains: ["erp"] },
  { key: "inventory_value", label: "Inventory value", value: 7_915_200, unit: "aed", deltaPct: -2.4, domains: ["erp"] },
];

export async function kpis(p: Profile): Promise<T.Kpi[]> {
  return KPI_DEFS.filter((k) => k.domains.some((d) => canAccess(p, d))).map(
    ({ key, label, value, unit, deltaPct }) => ({ key, label, value, unit, deltaPct }),
  );
}

// ---------------------------------------------------------------------------
// Revenue vs target
// ---------------------------------------------------------------------------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Dec 2025 .. Nov 2026 (Nov is month to date)
const MONTHLY: { label: string; actual: number; target: number }[] = [
  { label: "Dec", actual: 4_386_200, target: 4_100_000 },
  { label: "Jan", actual: 3_512_900, target: 3_800_000 },
  { label: "Feb", actual: 3_874_300, target: 3_800_000 },
  { label: "Mar", actual: 3_202_600, target: 3_900_000 }, // Ramadan
  { label: "Apr", actual: 3_655_100, target: 3_900_000 },
  { label: "May", actual: 4_127_800, target: 4_000_000 },
  { label: "Jun", actual: 3_948_500, target: 4_000_000 },
  { label: "Jul", actual: 3_116_400, target: 3_600_000 }, // summer slowdown
  { label: "Aug", actual: 3_390_700, target: 3_600_000 },
  { label: "Sep", actual: 4_502_300, target: 4_200_000 },
  { label: "Oct", actual: 4_861_900, target: 4_400_000 },
  { label: "Nov", actual: 3_912_400, target: 4_480_000 },
];

function dailySeries(days: number): T.SeriesPoint[] {
  const r = rng(2611);
  const out: T.SeriesPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(AS_OF.getTime() - i * 86_400_000);
    const dow = d.getUTCDay();
    const weekend = dow === 0 || dow === 6; // UAE weekend Sat-Sun
    const base = weekend ? 28_000 : 186_000;
    const actual = round(base * (0.62 + r() * 0.8), 100);
    const target = weekend ? 30_000 : 204_000;
    const label = days <= 7 ? WEEKDAYS[dow] : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    out.push({ label, actual, target });
  }
  return out;
}

function weeklySeries(weeks: number): T.SeriesPoint[] {
  const r = rng(9013);
  const out: T.SeriesPoint[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const end = new Date(AS_OF.getTime() - i * 7 * 86_400_000);
    const actual = round(940_000 * (0.7 + r() * 0.55), 1000);
    out.push({ label: `${end.getUTCDate()} ${MONTHS[end.getUTCMonth()]}`, actual, target: 1_000_000 });
  }
  return out;
}

export async function revenueVsTarget(p: Profile, range: T.Range): Promise<T.SeriesPoint[]> {
  // Actual revenue is sales (crm) or finance data; the target line is "targets" data.
  if (!canAccess(p, "crm") && !canAccess(p, "finance")) deny("revenue");
  const showTarget = canAccess(p, "targets");
  const series =
    range === "7d" ? dailySeries(7)
    : range === "30d" ? dailySeries(30)
    : range === "90d" ? weeklySeries(13)
    : MONTHLY.map((m) => ({ ...m }));
  return series.map((pt) => (showTarget ? pt : { label: pt.label, actual: pt.actual }));
}

// ---------------------------------------------------------------------------
// CRM
// ---------------------------------------------------------------------------
export async function pipelineByStage(p: Profile): Promise<T.StageCount[]> {
  need(p, "crm");
  return [
    { stage: "New lead", count: 64, amount: 3_840_000 },
    { stage: "Qualified", count: 41, amount: 3_485_000 },
    { stage: "Site survey", count: 27, amount: 2_916_000 },
    { stage: "Design & BOQ", count: 19, amount: 2_755_000 },
    { stage: "Proposal sent", count: 22, amount: 3_212_000 },
    { stage: "Negotiation", count: 11, amount: 2_432_000 },
    { stage: "Closed won", count: 23, amount: 3_912_400 },
  ];
}

export async function targetProgress(p: Profile): Promise<T.TargetProgress[]> {
  need(p, "targets");
  return [
    { ownerId: "OWN-101", name: "Omar Haddad", achieved: 2_384_500, target: 2_400_000 },
    { ownerId: "OWN-102", name: "Priya Nair", achieved: 2_105_300, target: 2_200_000 },
    { ownerId: "OWN-103", name: "Khalid Al Mansoori", achieved: 1_968_000, target: 2_400_000 },
    { ownerId: "OWN-104", name: "Faisal Al Qahtani", achieved: 1_742_800, target: 2_600_000 },
    { ownerId: "OWN-105", name: "Sara Al Harthy", achieved: 1_211_600, target: 1_600_000 },
    { ownerId: "OWN-106", name: "Daniel Mercer", achieved: 1_090_400, target: 1_800_000 },
  ];
}

// ---------------------------------------------------------------------------
// Finance
// ---------------------------------------------------------------------------
const OVERDUE: T.OverdueInvoice[] = [
  { id: "INV-24817", customerId: "CUS-0312", customerName: "Gulf Horizon Holdings", dueDate: "2026-08-22", amountDue: 286_400, daysOverdue: 96 },
  { id: "INV-25102", customerId: "CUS-0458", customerName: "Riyadh Techno Park Co.", dueDate: "2026-09-14", amountDue: 241_750, daysOverdue: 73 },
  { id: "INV-25390", customerId: "CUS-0127", customerName: "Al Noor Business Towers LLC", dueDate: "2026-10-02", amountDue: 198_200, daysOverdue: 55 },
  { id: "INV-25511", customerId: "CUS-0589", customerName: "Muscat Grand Offices SAOC", dueDate: "2026-10-11", amountDue: 154_900, daysOverdue: 46 },
  { id: "INV-25648", customerId: "CUS-0233", customerName: "Sahara Co-Working FZ-LLC", dueDate: "2026-10-20", amountDue: 117_300, daysOverdue: 37 },
  { id: "INV-25794", customerId: "CUS-0671", customerName: "Jeddah Medical Campus", dueDate: "2026-10-29", amountDue: 98_650, daysOverdue: 28 },
  { id: "INV-25866", customerId: "CUS-0390", customerName: "Marina Creative Studios", dueDate: "2026-11-05", amountDue: 72_400, daysOverdue: 21 },
  { id: "INV-25930", customerId: "CUS-0702", customerName: "Abu Dhabi Logistics Hub", dueDate: "2026-11-12", amountDue: 58_900, daysOverdue: 14 },
  { id: "INV-25987", customerId: "CUS-0145", customerName: "Sharjah Education Trust", dueDate: "2026-11-17", amountDue: 24_650, daysOverdue: 9 },
  { id: "INV-26011", customerId: "CUS-0518", customerName: "Sohar Port Authority Offices", dueDate: "2026-11-21", amountDue: 15_200, daysOverdue: 5 },
];

export async function overdueInvoices(p: Profile, limit = 10): Promise<T.OverdueInvoice[]> {
  need(p, "finance");
  return OVERDUE.slice(0, limit).map((i) => ({ ...i }));
}

export async function payroll(p: Profile): Promise<T.PayrollSummary> {
  need(p, "payroll");
  return { headcount: 64, monthlyTotal: 1_184_500 };
}

// ---------------------------------------------------------------------------
// Marketing
// ---------------------------------------------------------------------------
const CAMPAIGNS: Omit<T.CampaignRow, "costPerLead">[] = [
  { id: "CMP-301", name: "Search: office chairs Dubai", channel: "google", spend: 38_600, leads: 112, dealsWon: 7 },
  { id: "CMP-302", name: "Search: workstations KSA", channel: "google", spend: 29_200, leads: 74, dealsWon: 4 },
  { id: "CMP-303", name: "Performance Max: showroom visits", channel: "google", spend: 14_800, leads: 31, dealsWon: 1 },
  { id: "CMP-311", name: "Retargeting: catalogue viewers", channel: "meta", spend: 21_400, leads: 66, dealsWon: 2 },
  { id: "CMP-312", name: "Instagram: hybrid office reels", channel: "meta", spend: 16_900, leads: 38, dealsWon: 1 },
  { id: "CMP-313", name: "Lead form: Oman fit-outs", channel: "meta", spend: 6_300, leads: 0, dealsWon: 0 },
  { id: "CMP-321", name: "Facility managers, GCC", channel: "linkedin", spend: 33_700, leads: 49, dealsWon: 5 },
  { id: "CMP-322", name: "HR directors: wellbeing seating", channel: "linkedin", spend: 18_200, leads: 27, dealsWon: 2 },
  { id: "CMP-323", name: "Architects & designers ABM", channel: "linkedin", spend: 7_300, leads: 15, dealsWon: 1 },
];

export async function campaigns(p: Profile): Promise<T.CampaignRow[]> {
  need(p, "marketing");
  return CAMPAIGNS.map((c) => ({
    ...c,
    costPerLead: c.leads > 0 ? Math.round(c.spend / c.leads) : null,
  }));
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------
const STOCK: T.StockAlert[] = [
  { sku: "CHR-ERG-201", name: "Ergo mesh task chair, black", onHand: 18, reorderLevel: 120, incomingQty: 240, incomingEta: "2026-12-08" },
  { sku: "DSK-HAD-160", name: "Height-adjustable desk 160 cm", onHand: 9, reorderLevel: 60, incomingQty: 80, incomingEta: "2026-12-14" },
  { sku: "WST-BEN-4P", name: "4-person bench workstation", onHand: 6, reorderLevel: 25 },
  { sku: "PED-MOB-3D", name: "Mobile pedestal, 3 drawers", onHand: 31, reorderLevel: 90, incomingQty: 150, incomingEta: "2026-12-03" },
  { sku: "ACU-PNL-120", name: "Acoustic desk screen 120 cm", onHand: 22, reorderLevel: 70 },
  { sku: "CHR-VIS-STK", name: "Stackable visitor chair", onHand: 40, reorderLevel: 100, incomingQty: 200, incomingEta: "2026-12-20" },
  { sku: "TBL-MTG-240", name: "Meeting table 240 cm, oak", onHand: 3, reorderLevel: 10 },
  { sku: "SOF-POD-2S", name: "Two-seat phone booth pod", onHand: 1, reorderLevel: 4, incomingQty: 6, incomingEta: "2027-01-10" },
  { sku: "CAB-STL-H", name: "Steel filing cabinet, tall", onHand: 14, reorderLevel: 30 },
];

export async function stockAlerts(p: Profile, limit = 9): Promise<T.StockAlert[]> {
  need(p, "erp");
  return STOCK.slice(0, limit).map((s) => ({ ...s }));
}

// ---------------------------------------------------------------------------
// Activity (each item is filtered by the domain it comes from)
// ---------------------------------------------------------------------------
const ACTIVITY: (T.ActivityItem & { domain: Domain })[] = [
  { id: "a1", kind: "payment", domain: "finance", title: "Payment from Gulf Horizon Holdings", subtitle: "INV-24790 · bank transfer", amount: 412_000, date: "2026-11-26T11:42:00+04:00" },
  { id: "a2", kind: "deal", domain: "crm", title: "Deal won: Riyadh Techno Park, phase 2", subtitle: "Faisal Al Qahtani · 340 workstations", amount: 1_186_000, date: "2026-11-26T10:05:00+04:00" },
  { id: "a3", kind: "order", domain: "erp", title: "SO-11842 dispatched to Muscat", subtitle: "Truck 3 of 4 · ETA 29 Nov", amount: 264_300, date: "2026-11-26T08:30:00+04:00" },
  { id: "a4", kind: "invoice", domain: "finance", title: "Invoice issued to Marina Creative Studios", subtitle: "INV-26044 · due 26 Dec", amount: 87_950, date: "2026-11-25T17:12:00+04:00" },
  { id: "a5", kind: "message", domain: "teams_sales", title: "Sales stand-up notes posted", subtitle: "Teams · #sales-gcc", date: "2026-11-25T15:40:00+04:00" },
  { id: "a6", kind: "deal", domain: "crm", title: "Proposal sent: Jeddah Medical Campus", subtitle: "Priya Nair · clinic seating", amount: 412_500, date: "2026-11-25T13:22:00+04:00" },
  { id: "a7", kind: "payment", domain: "finance", title: "Payment from Sharjah Education Trust", subtitle: "INV-25712 · cheque cleared", amount: 64_200, date: "2026-11-25T09:58:00+04:00" },
  { id: "a8", kind: "order", domain: "erp", title: "PO-5521 received from supplier", subtitle: "240 × Ergo mesh chair confirmed", amount: 182_400, date: "2026-11-24T16:05:00+04:00" },
  { id: "a9", kind: "message", domain: "teams_operations", title: "Warehouse cycle count complete", subtitle: "Teams · #ops-jebel-ali", date: "2026-11-24T14:10:00+04:00" },
  { id: "a10", kind: "invoice", domain: "finance", title: "Invoice issued to Abu Dhabi Logistics Hub", subtitle: "INV-26039 · due 24 Dec", amount: 143_600, date: "2026-11-24T11:31:00+04:00" },
  { id: "a11", kind: "deal", domain: "crm", title: "Deal won: Sohar Port Authority Offices", subtitle: "Sara Al Harthy · meeting rooms", amount: 238_900, date: "2026-11-23T12:47:00+04:00" },
  { id: "a12", kind: "message", domain: "teams_finance", title: "Month-end close checklist shared", subtitle: "Teams · #finance", date: "2026-11-23T10:15:00+04:00" },
  { id: "a13", kind: "order", domain: "erp", title: "SO-11830 installed in Dubai Hills", subtitle: "Snag list closed", amount: 96_800, date: "2026-11-23T09:02:00+04:00" },
  { id: "a14", kind: "message", domain: "teams_leadership", title: "Q1 2027 budget review scheduled", subtitle: "Teams · #leadership", date: "2026-11-22T17:30:00+04:00" },
];

export async function recentActivity(p: Profile, limit = 8): Promise<T.ActivityItem[]> {
  return ACTIVITY.filter((a) => canAccess(p, a.domain))
    .slice(0, limit)
    .map(({ id, title, subtitle, amount, kind, date }) => ({ id, title, subtitle, amount, kind, date }));
}

// Compile-time proof that this module satisfies the contract.
const _contract: Queries = {
  kpis, revenueVsTarget, pipelineByStage, targetProgress, overdueInvoices,
  campaigns, stockAlerts, recentActivity, payroll,
};
void _contract;
