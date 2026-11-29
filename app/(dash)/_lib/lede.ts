// Fixed sentence templates for each page's opening finding (DESIGN-V2, approved decision 4).
// Every figure comes from data the page already loaded. Nothing is invented: when the inputs are
// missing or zero, a template falls back to a plainer sentence or returns null.
import { connection } from "next/server";
import type { Kpi, OverdueInvoice, SeriesPoint, StockAlert, TargetProgress, CampaignRow } from "@/lib/data/types";
import { LOWER_IS_BETTER } from "@/components/KpiCard";
import { aed, num } from "@/components/format";

const TZ = "Asia/Dubai";

/** Now, at request time. connection() tells Cache Components this value must not be prerendered. */
export async function today(): Promise<Date> {
  await connection();
  return new Date();
}

export interface Day {
  year: number;
  /** 0-11 */
  month: number;
  day: number;
  monthLong: string;
  monthShort: string;
  daysInMonth: number;
}

export function dubaiDay(d: Date): Day {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const year = Number(parts.year), month = Number(parts.month) - 1, day = Number(parts.day);
  const utc = new Date(Date.UTC(year, month, 1));
  return {
    year,
    month,
    day,
    monthLong: new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(utc),
    monthShort: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(utc),
    daysInMonth: new Date(Date.UTC(year, month + 1, 0)).getUTCDate(),
  };
}

function isoWeek(year: number, month: number, day: number) {
  const d = new Date(Date.UTC(year, month, day));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - y0.getTime()) / 86_400_000 + 1) / 7);
}

/** "Sunday 29 November 2026, week 48" */
export function dateline(d: Date): string {
  const t = dubaiDay(d);
  const long = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" })
    .format(d)
    .replace(/,/g, "");
  return `${long}, week ${isoWeek(t.year, t.month, t.day)}`;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** Numbers up to ten in words, as in running prose. */
export function words(n: number) {
  return n >= 0 && n <= 10 && Number.isInteger(n) ? WORDS[n] : num(n);
}
const plural = (n: number, one: string, many: string) => `${words(n)} ${n === 1 ? one : many}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pctTxt = (v: number) => `${v.toFixed(1)}%`;

/** A clause stating a KPI's value, e.g. "receivables stand at AED 6.48M". */
export function statement(k: Kpi, t?: Day): string {
  const money = aed(k.value, { compact: true });
  switch (k.key) {
    case "revenue_mtd": return `revenue for ${t?.monthLong ?? "the month"} to date is ${money}`;
    case "target_attainment": return `Q4 target attainment is ${pctTxt(k.value)}`;
    case "pipeline_value": return `the open pipeline is worth ${money}`;
    case "deals_won": return `${plural(k.value, "deal has", "deals have")} been won this month`;
    case "win_rate": return `the win rate is ${pctTxt(k.value)}`;
    case "receivables": return `receivables stand at ${money}`;
    case "overdue_amount": return `overdue invoices total ${money}`;
    case "collection_rate": return `the collection rate is ${pctTxt(k.value)}`;
    case "cash_in_mtd": return `${money} of cash has come in this month`;
    case "marketing_spend": return `marketing spend is ${money} this month`;
    case "leads": return `${plural(k.value, "lead has", "leads have")} come in this month`;
    case "cost_per_lead": return `a lead costs ${money} on average`;
    case "open_orders": return `${plural(k.value, "sales order is", "sales orders are")} open`;
    case "on_time_delivery": return `${pctTxt(k.value)} of orders were delivered on time`;
    case "stock_alerts": return `${plural(k.value, "SKU is", "SKUs are")} below reorder level`;
    case "inventory_value": return `inventory is valued at ${money}`;
    default: return `${k.label.toLowerCase()} is ${k.unit === "aed" ? money : k.unit === "pct" ? pctTxt(k.value) : num(k.value)}`;
  }
}

/** ", up 6.4% on last month" (empty when there is no delta). */
function change(k: Kpi) {
  if (k.deltaPct === undefined || k.deltaPct === 0) return "";
  return `, ${k.deltaPct > 0 ? "up" : "down"} ${Math.abs(k.deltaPct).toFixed(1)}% on last month`;
}

/** A clause describing an unfavourable move, e.g. "overdue cash has grown 12.4%". */
function worsened(k: Kpi): string {
  const d = Math.abs(k.deltaPct ?? 0).toFixed(1);
  switch (k.key) {
    case "overdue_amount": return `overdue cash has grown ${d}%`;
    case "receivables": return `receivables have grown ${d}%`;
    case "stock_alerts": return `SKUs below reorder level are up ${d}%`;
    case "cost_per_lead": return `the cost per lead has risen ${d}%`;
    case "deals_won": return `deals won are down ${d}% on last month`;
    case "on_time_delivery": return `on-time delivery has slipped ${d}%`;
    case "inventory_value": return `inventory value is down ${d}%`;
    case "cash_in_mtd": return `cash collected so far this month is down ${d}% on last month`;
    case "revenue_mtd": return `revenue so far this month is down ${d}% on last month`;
    default: {
      // Labels look like "Leads, Nov to date": keep the part before the comma, never the month abbreviation.
      const name = k.label.split(",")[0].toLowerCase();
      return `${name} this month is ${(k.deltaPct ?? 0) > 0 ? "up" : "down"} ${d}% on last month`;
    }
  }
}

/** The KPI that moved most in the wrong direction, if any. */
export function worstMove(all: Kpi[], except?: string): Kpi | undefined {
  return all
    .filter((k) => k.key !== except && k.deltaPct !== undefined && k.deltaPct !== 0)
    .filter((k) => (LOWER_IS_BETTER.has(k.key) ? k.deltaPct! > 0 : k.deltaPct! < 0))
    .sort((a, b) => Math.abs(b.deltaPct!) - Math.abs(a.deltaPct!))[0];
}

export interface Lede { title: string; standfirst?: string; leadKey?: string }

/** A KPI on its own: "Leads: 412 have come in this month, up 14.2% on last month." */
export function kpiSentence(k: Kpi, t?: Day): string {
  return `${cap(statement(k, t))}${change(k)}.`;
}

/**
 * CEO / home: the headline KPI against target, then the KPI with the largest unfavourable delta.
 * Headline = this month's revenue against its target when the series carries targets;
 * else revenue to date; else the first KPI the viewer can read.
 */
export function homeLede(all: Kpi[], months: SeriesPoint[] | undefined, t: Day): Omit<Lede, "standfirst"> {
  const lastPt = months?.[months.length - 1];
  let head: string | null = null;
  let headKey: string | undefined;
  if (lastPt && lastPt.target && lastPt.target > 0) {
    const p = Math.round((lastPt.actual / lastPt.target) * 100);
    const inProgress = lastPt.label === t.monthShort;
    const left = t.daysInMonth - t.day;
    head = inProgress
      ? `${t.monthLong} revenue is at ${p}% of target ${left > 0 ? `with ${plural(left, "day", "days")} left` : "on the last day of the month"}`
      : `Revenue for ${lastPt.label} reached ${p}% of target`;
    headKey = "revenue_mtd";
  }
  const rev = all.find((k) => k.key === "revenue_mtd");
  if (!head && rev) {
    head = `${cap(statement(rev, t))}${change(rev)}`;
    headKey = rev.key;
  }
  if (!head && all[0]) {
    head = `${cap(statement(all[0], t))}${change(all[0])}`;
    headKey = all[0].key;
  }
  if (!head) return { title: "There is nothing to report for your areas yet." };
  const worst = worstMove(all, headKey);
  return { title: worst ? `${head}, and ${worsened(worst)}.` : `${head}.`, leadKey: headKey };
}

/** "Two customers hold AED 528.2K more than 60 days late." */
export function overdueStandfirst(invoices: OverdueInvoice[] | null | undefined): string | undefined {
  if (!invoices?.length) return undefined;
  const late = invoices.filter((i) => i.daysOverdue > 60);
  if (!late.length) {
    const total = invoices.reduce((s, i) => s + i.amountDue, 0);
    return `${cap(plural(invoices.length, "invoice is", "invoices are"))} past due, ${aed(total, { compact: true })} in all, none of them more than 60 days late.`;
  }
  const customers = new Set(late.map((i) => i.customerId)).size;
  const amount = late.reduce((s, i) => s + i.amountDue, 0);
  return `${cap(plural(customers, "customer holds", "customers hold"))} ${aed(amount, { compact: true })} more than 60 days late. Chasing ${customers === 1 ? "it" : "them"} is the fastest lift to cash.`;
}

export function stockStandfirst(stock: StockAlert[] | null | undefined): string | undefined {
  if (!stock?.length) return undefined;
  const noPo = stock.filter((s) => !s.incomingQty).length;
  return noPo
    ? `${cap(plural(noPo, "SKU", "SKUs"))} below reorder level ${noPo === 1 ? "has" : "have"} no purchase order open.`
    : `Every SKU below reorder level has a purchase order open.`;
}

/** Fraction of the quarter elapsed, and days left, for the quarter containing t. */
export function quarter(t: Day) {
  const q = Math.floor(t.month / 3);
  const start = Date.UTC(t.year, q * 3, 1);
  const end = Date.UTC(t.year, q * 3 + 3, 1);
  const now = Date.UTC(t.year, t.month, t.day + 1); // through the end of today
  return { name: `Q${q + 1} ${t.year}`, elapsed: (now - start) / (end - start), daysLeft: Math.round((end - now) / 86_400_000) };
}

export function quotaStandfirst(quota: TargetProgress[] | null | undefined, t: Day): string | undefined {
  if (!quota?.length) return undefined;
  const q = quarter(t);
  const behind = quota.filter((r) => r.target > 0 && r.achieved / r.target < q.elapsed).length;
  return behind
    ? `${cap(plural(behind, "account manager is", "account managers are"))} behind pace for ${q.name}, with ${plural(q.daysLeft, "day", "days")} of the quarter left.`
    : `Every account manager is on pace for ${q.name}.`;
}

/** Sales: quota pace. */
export function salesLede(quota: TargetProgress[] | null, all: Kpi[], t: Day): Lede {
  const q = quarter(t);
  if (quota?.length) {
    const achieved = quota.reduce((s, r) => s + r.achieved, 0);
    const target = quota.reduce((s, r) => s + r.target, 0);
    const behind = quota.filter((r) => r.target > 0 && r.achieved / r.target < q.elapsed).length;
    const pace = Math.round(q.elapsed * 100);
    if (target > 0) {
      return {
        title:
          `The team has reached ${Math.round((achieved / target) * 100)}% of its ${q.name} quota with ${pace}% of the quarter gone` +
          (behind ? `, and ${words(behind)} of ${words(quota.length)} account managers ${behind === 1 ? "is" : "are"} behind pace with ${plural(q.daysLeft, "day", "days")} left.` : ", and every account manager is on pace."),
      };
    }
  }
  const pipe = all.find((k) => k.key === "pipeline_value") ?? all[0];
  return pipe ? { title: kpiSentence(pipe, t), leadKey: pipe.key } : { title: "There is no sales data to report yet." };
}

/** Finance: cash collected against overdue. */
export function financeLede(all: Kpi[], t: Day): Lede {
  const cash = all.find((k) => k.key === "cash_in_mtd");
  const overdue = all.find((k) => k.key === "overdue_amount");
  if (cash && overdue) {
    const dir = overdue.deltaPct === undefined || overdue.deltaPct === 0 ? "" : `, ${overdue.deltaPct > 0 ? "up" : "down"} ${Math.abs(overdue.deltaPct).toFixed(1)}% on last month`;
    return {
      title: `${aed(cash.value, { compact: true })} of cash has come in so far in ${t.monthLong}, while ${aed(overdue.value, { compact: true })} of invoices are overdue${dir}.`,
      leadKey: "cash_in_mtd",
    };
  }
  const k = cash ?? overdue ?? all[0];
  return k ? { title: kpiSentence(k, t), leadKey: k.key } : { title: "There is no finance data to report yet." };
}

/** Marketing: which channel turns leads into deals. */
export function marketingLede(rows: CampaignRow[], label: (c: CampaignRow["channel"]) => string, all: Kpi[], t: Day): Lede {
  const byChannel = (["google", "linkedin", "meta"] as const).map((c) => {
    const r = rows.filter((x) => x.channel === c);
    return { c, leads: r.reduce((s, x) => s + x.leads, 0), won: r.reduce((s, x) => s + x.dealsWon, 0) };
  }).filter((x) => x.leads > 0);
  const best = [...byChannel].sort((a, b) => b.won / b.leads - a.won / a.leads)[0];
  const dead = rows.filter((r) => r.leads === 0 && r.spend > 0);
  const standfirst = dead.length
    ? `${cap(plural(dead.length, "campaign has", "campaigns have"))} spend but no leads yet: ${dead.map((d) => d.name).join(", ")}.`
    : undefined;
  if (best && best.won > 0) {
    return {
      title: `${label(best.c)} turns the most leads into deals: ${((best.won / best.leads) * 100).toFixed(1)}% of its ${num(best.leads)} leads this month became won deals.`,
      standfirst,
      leadKey: "campaign_deals",
    };
  }
  const leads = all.find((k) => k.key === "leads") ?? all[0];
  return leads ? { title: kpiSentence(leads, t), standfirst, leadKey: leads.key } : { title: "There is no marketing data to report yet.", standfirst };
}

/** Operations: stock risk. */
export function operationsLede(all: Kpi[], stock: StockAlert[], t: Day): Lede {
  const alerts = all.find((k) => k.key === "stock_alerts");
  const count = alerts?.value ?? stock.length;
  const noPo = stock.filter((s) => !s.incomingQty).length;
  const otd = all.find((k) => k.key === "on_time_delivery");
  const standfirst = otd ? kpiSentence(otd, t) : undefined;
  if (count > 0) {
    return {
      title: `${cap(plural(count, "SKU is", "SKUs are"))} below reorder level${noPo ? `, and ${words(noPo)} of them ${noPo === 1 ? "has" : "have"} no purchase order open` : ", and every one has a purchase order open"}.`,
      standfirst,
      leadKey: "stock_alerts",
    };
  }
  const k = all.find((x) => x.key === "open_orders") ?? all[0];
  return k ? { title: kpiSentence(k, t), standfirst, leadKey: k.key } : { title: "Every SKU is above its reorder level.", standfirst };
}

