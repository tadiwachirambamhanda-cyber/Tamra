import "server-only";
import { canAccess, type Domain, type Profile } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Queries } from "./queries";
import type * as T from "./types";

/**
 * Supabase implementation of `Queries`. Reads run as the signed-in user (RLS is the real wall);
 * every function also refuses domains `canAccess` denies (defence in depth).
 * To switch the app over: in lib/data/queries.ts replace `export * from "./fixtures"` with
 * `export * from "./queries.supabase"`.
 */

/** The dataset's "today" (the API data ends on this day). */
export const TODAY = "2026-11-26";
const OPEN_STAGES = ["appointmentscheduled", "qualifiedtobuy", "presentationscheduled", "decisionmakerboughtin", "contractsent"] as const;
const STAGE_LABEL: Record<string, string> = {
  appointmentscheduled: "Appointment scheduled", qualifiedtobuy: "Qualified to buy",
  presentationscheduled: "Presentation scheduled", decisionmakerboughtin: "Decision maker bought in",
  contractsent: "Contract sent", closedwon: "Closed won", closedlost: "Closed lost",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type Row = Record<string, unknown>;
type Db = Awaited<ReturnType<typeof createClient>>;
// Loose builder type: filters are applied by the caller; avoids generated DB types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Filter = (q: any) => any;

const n = (v: unknown) => Number(v ?? 0);
const money = (v: number) => Math.round(v * 100) / 100;
const need = (p: Profile, d: Domain) => {
  if (!canAccess(p, d)) throw new Error(`forbidden: ${p.role} cannot read ${d}`);
};

/** PostgREST caps a response at 1000 rows; page until exhausted. */
async function all(db: Db, table: string, cols: string, filter: Filter = (q) => q, order: string | string[] = "id"): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    let q = filter(db.from(table).select(cols));
    for (const o of Array.isArray(order) ? order : [order]) q = q.order(o);
    const { data, error } = await q.range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...(data as Row[]));
    if (data.length < 1000) return out;
  }
}
async function few(db: Db, table: string, cols: string, filter: Filter, order: string, asc: boolean, limit: number): Promise<Row[]> {
  const { data, error } = await filter(db.from(table).select(cols)).order(order, { ascending: asc }).limit(limit);
  if (error) throw new Error(`${table}: ${error.message}`);
  return data as Row[];
}

const addDays = (iso: string, d: number) => {
  const t = new Date(iso + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
};
const pct = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : undefined);
const sum = (rows: Row[], k: string) => rows.reduce((a, r) => a + n(r[k]), 0);
const monthOf = (iso: string) => iso.slice(0, 7);

// --- KPIs ------------------------------------------------------------------------------------
// Keys, labels, units and domain gating mirror lib/data/fixtures.ts (the UI depends on them).
const monthStart = (iso: string) => iso.slice(0, 7) + "-01";
const prevMonthStart = (iso: string) => {
  const d = new Date(monthStart(iso) + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 10);
};
const MONTH_NAME = MONTHS[Number(TODAY.slice(5, 7)) - 1];

/** Revenue rows (date, amount): invoices for finance, closed-won deals for crm-only callers. */
async function revenueRows(db: Db, p: Profile, from: string, to: string): Promise<{ date: string; amount: number }[]> {
  if (canAccess(p, "finance")) {
    const r = await all(db, "fin_invoices", "id,date,total", (q) => q.gte("date", from).lte("date", to));
    return r.map((x) => ({ date: String(x.date), amount: n(x.total) }));
  }
  const r = await all(db, "crm_deals", "id,closedate,amount", (q) => q.eq("dealstage", "closedwon").gte("closedate", from).lte("closedate", to));
  return r.map((x) => ({ date: String(x.closedate), amount: n(x.amount) }));
}
const within = <R extends { date: string; amount: number }>(rows: R[], from: string, to: string) =>
  rows.filter((r) => r.date >= from && r.date <= to).reduce((a, r) => a + r.amount, 0);

export async function kpis(p: Profile): Promise<T.Kpi[]> {
  const db = await createClient();
  const out: T.Kpi[] = [];
  const m0 = monthStart(TODAY), pm0 = prevMonthStart(TODAY);
  // Same number of days into the previous month, for like-for-like deltas.
  const pmEnd = addDays(pm0, Number(TODAY.slice(8, 10)) - 1);
  const d90 = addDays(TODAY, -89), p90s = addDays(TODAY, -179), p90e = addDays(TODAY, -90);
  const fin = canAccess(p, "finance"), crm = canAccess(p, "crm"), mkt = canAccess(p, "marketing"), erp = canAccess(p, "erp");

  if (fin || crm) {
    const rows = await revenueRows(db, p, pm0, TODAY);
    const cur = within(rows, m0, TODAY), prev = within(rows, pm0, pmEnd);
    out.push({ key: "revenue_mtd", label: `Revenue, ${MONTH_NAME} to date`, value: money(cur), unit: "aed", deltaPct: pct(cur, prev) });
  }

  if (canAccess(p, "targets") && crm) {
    // Quarter to date vs the full previous quarter; deltaPct is the change in attainment points.
    const qm = Math.floor((Number(TODAY.slice(5, 7)) - 1) / 3) * 3 + 1;
    const y = TODAY.slice(0, 4);
    const qStart = `${y}-${String(qm).padStart(2, "0")}-01`;
    const pqm = qm - 3 > 0 ? qm - 3 : qm + 9;
    const pqy = qm - 3 > 0 ? y : String(Number(y) - 1);
    const pqStart = `${pqy}-${String(pqm).padStart(2, "0")}-01`;
    const pqEnd = addDays(qStart, -1);
    const [tg, won] = await Promise.all([
      all(db, "sales_targets", "owner_id,month,target_aed", (q) => q.gte("month", pqStart.slice(0, 7)).lte("month", TODAY.slice(0, 7)), ["month", "owner_id"]),
      all(db, "crm_deals", "id,closedate,amount", (q) => q.eq("dealstage", "closedwon").gte("closedate", pqStart).lte("closedate", TODAY)),
    ]);
    const att = (from: string, to: string) => {
      const t = sum(tg.filter((r) => String(r.month) >= from.slice(0, 7) && String(r.month) <= to.slice(0, 7)), "target_aed");
      const w = sum(won.filter((r) => String(r.closedate) >= from && String(r.closedate) <= to), "amount");
      return t > 0 ? (w / t) * 100 : null;
    };
    const cur = att(qStart, TODAY), prev = att(pqStart, pqEnd);
    if (cur !== null) {
      out.push({
        key: "target_attainment", label: `Q${Math.floor(qm / 3) + 1} target attainment`, value: Math.round(cur * 10) / 10, unit: "pct",
        deltaPct: prev !== null ? Math.round((cur - prev) * 10) / 10 : undefined,
      });
    }
  }

  if (crm) {
    const open = await all(db, "crm_deals", "id,amount", (q) => q.in("dealstage", [...OPEN_STAGES]));
    out.push({ key: "pipeline_value", label: "Open pipeline", value: money(sum(open, "amount")), unit: "aed" });

    const closed = await all(db, "crm_deals", "id,dealstage,closedate",
      (q) => q.in("dealstage", ["closedwon", "closedlost"]).gte("closedate", p90s).lte("closedate", TODAY));
    const wonIn = (from: string, to: string) => closed.filter((r) => r.dealstage === "closedwon" && String(r.closedate) >= from && String(r.closedate) <= to).length;
    const lostIn = (from: string, to: string) => closed.filter((r) => r.dealstage === "closedlost" && String(r.closedate) >= from && String(r.closedate) <= to).length;
    const wCur = wonIn(m0, TODAY), wPrev = wonIn(pm0, pmEnd);
    out.push({ key: "deals_won", label: "Deals won this month", value: wCur, unit: "count", deltaPct: pct(wCur, wPrev) });
    const rate = (from: string, to: string) => { const w = wonIn(from, to), l = lostIn(from, to); return w + l > 0 ? (w / (w + l)) * 100 : null; };
    const rc = rate(d90, TODAY), rp = rate(p90s, p90e);
    if (rc !== null) {
      out.push({ key: "win_rate", label: "Win rate", value: Math.round(rc * 10) / 10, unit: "pct", deltaPct: rp ? pct(rc, rp) : undefined });
    }
  }

  if (fin) {
    const ar = await all(db, "fin_invoices", "id,amount_due,due_date", (q) => q.eq("status", "AUTHORISED"));
    out.push({ key: "receivables", label: "Receivables", value: money(sum(ar, "amount_due")), unit: "aed" });
    out.push({
      key: "overdue_amount", label: "Overdue invoices", unit: "aed",
      value: money(sum(ar.filter((r) => String(r.due_date) < TODAY), "amount_due")),
    });

    // Collection rate: share of invoiced value (all invoices on file) that has been paid.
    const inv = await all(db, "fin_invoices", "id,total,amount_paid");
    const tot = sum(inv, "total");
    if (tot > 0) out.push({ key: "collection_rate", label: "Invoice collection rate", value: Math.round((sum(inv, "amount_paid") / tot) * 1000) / 10, unit: "pct" });

    const pay = (await all(db, "fin_payments", "id,date,amount", (q) => q.gte("date", pm0).lte("date", TODAY)))
      .map((r) => ({ date: String(r.date), amount: n(r.amount) }));
    const c = within(pay, m0, TODAY);
    out.push({ key: "cash_in_mtd", label: `Cash collected, ${MONTH_NAME}`, value: money(c), unit: "aed", deltaPct: pct(c, within(pay, pm0, pmEnd)) });
  }

  if (mkt) {
    const ins = await all(db, "mkt_insights_daily", "campaign_id,date,spend_aed,leads", (q) => q.gte("date", pm0).lte("date", TODAY), ["date", "campaign_id"]);
    const agg = (from: string, to: string) => {
      const r = ins.filter((x) => String(x.date) >= from && String(x.date) <= to);
      return { spend: sum(r, "spend_aed"), leads: sum(r, "leads") };
    };
    const c = agg(m0, TODAY), pv = agg(pm0, pmEnd);
    out.push({ key: "marketing_spend", label: `Marketing spend, ${MONTH_NAME}`, value: money(c.spend), unit: "aed", deltaPct: pct(c.spend, pv.spend) });
    out.push({ key: "leads", label: "Leads this month", value: c.leads, unit: "count", deltaPct: pct(c.leads, pv.leads) });
    if (c.leads > 0) {
      out.push({
        key: "cost_per_lead", label: "Cost per lead", value: money(c.spend / c.leads), unit: "aed",
        deltaPct: pv.leads > 0 ? pct(c.spend / c.leads, pv.spend / pv.leads) : undefined,
      });
    }
  }

  if (erp) {
    const { count, error } = await db.from("erp_sales_orders").select("id", { count: "exact", head: true }).in("status", ["to_deliver", "waiting_stock"]);
    if (error) throw new Error(`erp_sales_orders: ${error.message}`);
    out.push({ key: "open_orders", label: "Open sales orders", value: count ?? 0, unit: "count" });

    const del = await all(db, "erp_sales_orders", "id,delivered_date,promised_date",
      (q) => q.eq("status", "delivered").not("delivered_date", "is", null).not("promised_date", "is", null).gte("delivered_date", p90s).lte("delivered_date", TODAY));
    const ot = (from: string, to: string) => {
      const r = del.filter((x) => String(x.delivered_date) >= from && String(x.delivered_date) <= to);
      return r.length ? (r.filter((x) => String(x.delivered_date) <= String(x.promised_date)).length / r.length) * 100 : null;
    };
    const oc = ot(d90, TODAY), op = ot(p90s, p90e);
    if (oc !== null) out.push({ key: "on_time_delivery", label: "On-time delivery", value: Math.round(oc * 10) / 10, unit: "pct", deltaPct: op ? pct(oc, op) : undefined });

    const prods = await all(db, "erp_products", "sku,on_hand,reorder_level,unit_cost_aed", (q) => q.eq("active", true), "sku");
    out.push({ key: "stock_alerts", label: "SKUs below reorder", value: prods.filter((r) => n(r.on_hand) < n(r.reorder_level)).length, unit: "count" });
    out.push({ key: "inventory_value", label: "Inventory value", value: money(prods.reduce((a, r) => a + n(r.on_hand) * n(r.unit_cost_aed), 0)), unit: "aed" });
  }
  return out;
}

// --- Revenue vs target ------------------------------------------------------------------------
export async function revenueVsTarget(p: Profile, range: T.Range): Promise<T.SeriesPoint[]> {
  if (!canAccess(p, "crm") && !canAccess(p, "finance")) need(p, "finance");
  const db = await createClient();

  // Buckets: 7d/30d daily, 90d weekly (13), 12m monthly.
  type B = { label: string; start: string; end: string };
  const buckets: B[] = [];
  if (range === "12m") {
    const [y, m] = [Number(TODAY.slice(0, 4)), Number(TODAY.slice(5, 7))];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1 - i, 1));
      const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
      buckets.push({ label: MONTHS[d.getUTCMonth()], start: d.toISOString().slice(0, 10), end: end > TODAY ? TODAY : end });
    }
  } else if (range === "90d") {
    for (let i = 12; i >= 0; i--) {
      const end = addDays(TODAY, -i * 7), start = addDays(end, -6);
      buckets.push({ label: `${Number(end.slice(8))} ${MONTHS[Number(end.slice(5, 7)) - 1]}`, start, end });
    }
  } else {
    const days = range === "7d" ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = addDays(TODAY, -i);
      buckets.push({ label: `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`, start: d, end: d });
    }
  }
  const first = buckets[0].start;
  const rows = await revenueRows(db, p, first, TODAY);
  const showTarget = canAccess(p, "targets");
  const tgt = showTarget
    ? await all(db, "sales_targets", "owner_id,month,target_aed", (q) => q.gte("month", monthOf(first)), ["month", "owner_id"]) : [];
  const monthTarget = new Map<string, number>();
  for (const r of tgt) monthTarget.set(String(r.month), (monthTarget.get(String(r.month)) ?? 0) + n(r.target_aed));
  // A day's target is its month's target spread evenly over the month's days.
  const dayTarget = (iso: string) => {
    const mt = monthTarget.get(monthOf(iso));
    if (mt === undefined) return null;
    const dim = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0)).getUTCDate();
    return mt / dim;
  };

  return buckets.map((b) => {
    const actual = money(within(rows, b.start, b.end));
    if (!showTarget) return { label: b.label, actual };
    let t = 0, any = false;
    for (let d = b.start; d <= b.end; d = addDays(d, 1)) {
      const dt = dayTarget(d);
      if (dt !== null) { t += dt; any = true; }
    }
    // Monthly buckets use the exact month target (the current month is not pro-rated to today).
    const exact = range === "12m" ? monthTarget.get(monthOf(b.start)) : undefined;
    return any ? { label: b.label, actual, target: money(exact ?? t) } : { label: b.label, actual };
  });
}

// --- CRM ----------------------------------------------------------------------------------------
export async function pipelineByStage(p: Profile): Promise<T.StageCount[]> {
  need(p, "crm");
  const db = await createClient();
  const deals = await all(db, "crm_deals", "id,dealstage,amount", (q) => q.in("dealstage", [...OPEN_STAGES]));
  return OPEN_STAGES.map((s) => {
    const rows = deals.filter((d) => d.dealstage === s);
    return { stage: STAGE_LABEL[s], count: rows.length, amount: money(sum(rows, "amount")) };
  });
}

export async function targetProgress(p: Profile): Promise<T.TargetProgress[]> {
  need(p, "targets");
  need(p, "crm");
  const db = await createClient();
  const month = monthOf(TODAY);
  const [targets, won] = await Promise.all([
    all(db, "sales_targets", "owner_id,owner_name,target_aed", (q) => q.eq("month", month), "owner_id"),
    all(db, "crm_deals", "id,owner_id,amount", (q) => q.eq("dealstage", "closedwon").gte("closedate", month + "-01").lte("closedate", TODAY)),
  ]);
  return targets.map((t) => ({
    ownerId: String(t.owner_id), name: String(t.owner_name ?? t.owner_id),
    achieved: money(sum(won.filter((d) => d.owner_id === t.owner_id), "amount")), target: money(n(t.target_aed)),
  }));
}

// --- Finance ------------------------------------------------------------------------------------
export async function overdueInvoices(p: Profile, limit = 10): Promise<T.OverdueInvoice[]> {
  need(p, "finance");
  const db = await createClient();
  const rows = await few(db, "fin_invoices", "id,contact_id,contact_name,due_date,amount_due",
    (q) => q.eq("status", "AUTHORISED").lt("due_date", TODAY), "amount_due", false, limit);
  const t0 = Date.parse(TODAY);
  return rows.map((r) => ({
    id: String(r.id), customerId: String(r.contact_id ?? ""), customerName: String(r.contact_name ?? r.contact_id ?? ""),
    dueDate: String(r.due_date), amountDue: money(n(r.amount_due)),
    daysOverdue: Math.max(0, Math.round((t0 - Date.parse(String(r.due_date))) / 86400000)),
  }));
}

// --- Marketing ----------------------------------------------------------------------------------
export async function campaigns(p: Profile): Promise<T.CampaignRow[]> {
  need(p, "marketing");
  const db = await createClient();
  const [camps, ins] = await Promise.all([
    all(db, "mkt_campaigns", "id,name,channel,deals_won"),
    all(db, "mkt_insights_daily", "campaign_id,date,spend_aed,leads", (q) => q, ["campaign_id", "date"]),
  ]);
  const agg = new Map<string, { spend: number; leads: number }>();
  for (const r of ins) {
    const a = agg.get(String(r.campaign_id)) ?? { spend: 0, leads: 0 };
    a.spend += n(r.spend_aed);
    a.leads += n(r.leads);
    agg.set(String(r.campaign_id), a);
  }
  return camps.map((c) => {
    const a = agg.get(String(c.id)) ?? { spend: 0, leads: 0 };
    return {
      id: String(c.id), name: String(c.name), channel: c.channel as T.CampaignRow["channel"],
      spend: money(a.spend), leads: a.leads, costPerLead: a.leads > 0 ? money(a.spend / a.leads) : null,
      dealsWon: n(c.deals_won),
    };
  });
}

// --- Operations ---------------------------------------------------------------------------------
export async function stockAlerts(p: Profile, limit = 10): Promise<T.StockAlert[]> {
  need(p, "erp");
  const db = await createClient();
  const prods = await all(db, "erp_products",
    "sku,name,on_hand,reorder_level,incoming_qty,incoming_eta", (q) => q.eq("active", true), "sku");
  return prods
    .filter((r) => n(r.on_hand) < n(r.reorder_level))
    .sort((a, b) => n(a.on_hand) / (n(a.reorder_level) || 1) - n(b.on_hand) / (n(b.reorder_level) || 1))
    .slice(0, limit)
    .map((r) => ({
      sku: String(r.sku), name: String(r.name), onHand: n(r.on_hand), reorderLevel: n(r.reorder_level),
      ...(r.incoming_qty != null ? { incomingQty: n(r.incoming_qty) } : {}),
      ...(r.incoming_eta ? { incomingEta: String(r.incoming_eta) } : {}),
    }));
}

// --- Activity feed ------------------------------------------------------------------------------
export async function recentActivity(p: Profile, limit = 10): Promise<T.ActivityItem[]> {
  const db = await createClient();
  const items: T.ActivityItem[] = [];
  const jobs: Promise<void>[] = [];

  if (canAccess(p, "finance")) {
    jobs.push(few(db, "fin_invoices", "id,invoice_number,contact_name,total,date", (q) => q.lte("date", TODAY), "date", false, limit)
      .then((rows) => rows.forEach((r) => items.push({
        id: String(r.id), title: `Invoice ${r.invoice_number ?? r.id}`, subtitle: String(r.contact_name ?? ""),
        amount: money(n(r.total)), kind: "invoice", date: String(r.date),
      }))));
    jobs.push(few(db, "fin_payments", "id,invoice_number,amount,date,reference", (q) => q.lte("date", TODAY), "date", false, limit)
      .then((rows) => rows.forEach((r) => items.push({
        id: String(r.id), title: `Payment for ${r.invoice_number ?? "invoice"}`, subtitle: String(r.reference ?? ""),
        amount: money(n(r.amount)), kind: "payment", date: String(r.date),
      }))));
  }
  if (canAccess(p, "erp")) {
    jobs.push(few(db, "erp_sales_orders", "id,customer_name,status,amount_total_aed,order_date", (q) => q.lte("order_date", TODAY), "order_date", false, limit)
      .then((rows) => rows.forEach((r) => items.push({
        id: String(r.id), title: `Order ${r.id}`, subtitle: `${r.customer_name ?? ""} · ${String(r.status ?? "").replace("_", " ")}`,
        amount: money(n(r.amount_total_aed)), kind: "order", date: String(r.order_date),
      }))));
  }
  if (canAccess(p, "crm")) {
    jobs.push(few(db, "crm_deals", "id,dealname,amount,closedate", (q) => q.eq("dealstage", "closedwon").lte("closedate", TODAY), "closedate", false, limit)
      .then((rows) => rows.forEach((r) => items.push({
        id: String(r.id), title: `Won: ${r.dealname}`, subtitle: String(r.id),
        amount: money(n(r.amount)), kind: "deal", date: String(r.closedate),
      }))));
  }
  const channels = ([
    ["teams_sales", "chn-sales"], ["teams_operations", "chn-operations"],
    ["teams_finance", "chn-finance"], ["teams_leadership", "chn-leadership"],
  ] as const).filter(([d]) => canAccess(p, d)).map(([, id]) => id);
  if (channels.length) {
    jobs.push(few(db, "teams_messages", "id,channel_id,from_name,body,created_at", (q) => q.in("channel_id", channels), "created_at", false, limit)
      .then((rows) => rows.forEach((r) => items.push({
        id: String(r.id), title: String(r.from_name ?? "Message"),
        subtitle: String(r.body ?? "").slice(0, 120), kind: "message", date: String(r.created_at),
      }))));
  }
  await Promise.all(jobs);
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

// --- Payroll (CEO and CFO) --------------------------------------------------------------------
export async function payroll(p: Profile): Promise<T.PayrollSummary> {
  need(p, "payroll");
  const db = await createClient();
  const rows = await all(db, "fin_employees", "id,monthly_salary_aed,allowances,status", (q) => q.eq("status", "ACTIVE"));
  // Matches the P&L "Salaries" line: salary plus allowances (allowances is a plain number in the source).
  const total = rows.reduce((a, r) => a + n(r.monthly_salary_aed) + (typeof r.allowances === "number" ? r.allowances : 0), 0);
  return { headcount: rows.length, monthlyTotal: money(total) };
}

export const queries: Queries = {
  kpis, revenueVsTarget, pipelineByStage, targetProgress, overdueInvoices,
  campaigns, stockAlerts, recentActivity, payroll,
};
