import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { crmPages, erpPages, financePages, tamraGet } from "./client";

/**
 * Pulls every Tamra system into Supabase. Server only: uses the service-role key
 * (env SUPABASE_SERVICE_ROLE_KEY), which bypasses RLS and must never reach a browser.
 * Idempotent: every write is an upsert on the Tamra id, so re-running is safe.
 */

export const SOURCES = [
  "crm", "erp", "finance", "payroll", "marketing", "targets", "teams",
] as const;
export type Source = (typeof SOURCES)[number];

type Row = Record<string, unknown>;
type Counts = Record<string, number>;

// --- Rate limit: 120 req/min per key. Stay at ~100/min (600 ms between requests). ---------
const MIN_GAP_MS = 600;
let lastCall = 0;
async function pace() {
  const wait = lastCall + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
}
/** Wrap a paging generator so a pause precedes every request after the first. */
async function* paced<T>(gen: AsyncGenerator<T>): AsyncGenerator<T> {
  await pace();
  for await (const page of gen) {
    yield page;
    await pace();
  }
}
async function get<T>(path: string, params: Record<string, string | number | undefined> = {}) {
  await pace();
  return tamraGet<T>(path, params);
}

// --- Supabase -------------------------------------------------------------------------------
function admin(): SupabaseClient {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

const BATCH = 500;
async function upsert(db: SupabaseClient, table: string, rows: Row[], onConflict: string, counts: Counts) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    const { error } = await db.from(table).upsert(chunk, { onConflict });
    if (error) throw new Error(`upsert ${table}: ${error.message}`);
  }
  counts[table] = (counts[table] ?? 0) + rows.length;
}

// --- Value coercion -------------------------------------------------------------------------
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
const date = (v: unknown): string | null => {
  const s = str(v);
  return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
};
const bool = (v: unknown): boolean => v === true;
const obj = (v: unknown): Row => (v && typeof v === "object" ? (v as Row) : {});
const sumLines = (lines: unknown) =>
  Array.isArray(lines) ? lines.reduce((a: number, l) => a + (num(obj(l).line_total_aed) ?? 0), 0) : null;

// --- Per-source syncs -----------------------------------------------------------------------
async function syncCrm(db: SupabaseClient, c: Counts) {
  for await (const page of paced(crmPages("owners"))) {
    await upsert(db, "crm_owners", (page as Row[]).map((r) => ({
      id: r.id, first_name: str(r.firstName), last_name: str(r.lastName), email: str(r.email),
      team: str(r.team), archived: bool(r.archived), raw: r,
    })), "id", c);
  }
  for await (const page of paced(crmPages("companies"))) {
    await upsert(db, "crm_companies", (page as Row[]).map((r) => {
      const p = obj(r.properties);
      return {
        id: r.id, name: str(p.name), industry: str(p.industry), city: str(p.city), country: str(p.country),
        size: str(p.size), owner_id: str(p.owner_id), lifecycle: str(p.lifecycle),
        created_at: str(r.createdAt), archived: bool(r.archived), raw: r,
      };
    }), "id", c);
  }
  for await (const page of paced(crmPages("contacts"))) {
    await upsert(db, "crm_contacts", (page as Row[]).map((r) => {
      const p = obj(r.properties);
      return {
        id: r.id, firstname: str(p.firstname), lastname: str(p.lastname), email: str(p.email),
        jobtitle: str(p.jobtitle), company_id: str(p.company_id), owner_id: str(p.owner_id),
        lifecyclestage: str(p.lifecyclestage), lead_source: str(p.lead_source), campaign_id: str(p.campaign_id),
        created_at: str(r.createdAt), archived: bool(r.archived), raw: r,
      };
    }), "id", c);
  }
  for await (const page of paced(crmPages("deals"))) {
    await upsert(db, "crm_deals", (page as Row[]).map((r) => {
      const p = obj(r.properties);
      return {
        id: r.id, dealname: str(p.dealname), amount: num(p.amount), currency: str(p.currency),
        dealstage: str(p.dealstage), pipeline: str(p.pipeline), closedate: date(p.closedate),
        owner_id: str(p.owner_id), company_id: str(p.company_id), contact_id: str(p.contact_id),
        campaign_id: str(p.campaign_id), lost_reason: str(p.lost_reason),
        created_at: str(r.createdAt), archived: bool(r.archived), raw: r,
      };
    }), "id", c);
  }
}

async function syncErp(db: SupabaseClient, c: Counts) {
  for await (const page of paced(erpPages("suppliers"))) {
    await upsert(db, "erp_suppliers", (page as Row[]).map((r) => ({
      id: r.id, name: str(r.name), country: str(r.country), currency: str(r.currency),
      payment_terms_days: num(r.payment_terms_days), lead_time_days: num(r.lead_time_days), raw: r,
    })), "id", c);
  }
  for await (const page of paced(erpPages("customers"))) {
    await upsert(db, "erp_customers", (page as Row[]).map((r) => ({
      id: r.id, name: str(r.name), city: str(r.city), country: str(r.country), raw: r,
    })), "id", c);
  }
  for await (const page of paced(erpPages("products"))) {
    await upsert(db, "erp_products", (page as Row[]).map((r) => ({
      sku: r.sku, name: str(r.name), category: str(r.category), supplier_id: str(r.supplier_id),
      unit_cost_aed: num(r.unit_cost_aed), list_price_aed: num(r.list_price_aed),
      on_hand: num(r.on_hand), reorder_level: num(r.reorder_level), unit_of_measure: str(r.unit_of_measure),
      active: r.active !== false, incoming_qty: num(r.incoming_qty), incoming_eta: date(r.incoming_eta),
      cost_history: r.cost_history ?? null, raw: r,
    })), "sku", c);
  }
  for await (const page of paced(erpPages("sales_orders"))) {
    await upsert(db, "erp_sales_orders", (page as Row[]).map((r) => ({
      id: r.id, customer_id: str(r.customer_id), customer_name: str(r.customer_name),
      order_date: date(r.order_date), promised_date: date(r.promised_date), delivered_date: date(r.delivered_date),
      status: str(r.status), deal_id: str(r.deal_id), salesperson_id: str(r.salesperson_id), lines: r.lines ?? null,
      amount_untaxed_aed: num(r.amount_untaxed_aed), amount_tax_aed: num(r.amount_tax_aed),
      amount_total_aed: num(r.amount_total_aed), raw: r,
    })), "id", c);
  }
  for await (const page of paced(erpPages("purchase_orders"))) {
    await upsert(db, "erp_purchase_orders", (page as Row[]).map((r) => ({
      id: r.id, supplier_id: str(r.supplier_id), supplier_name: str(r.supplier_name),
      order_date: date(r.order_date), expected_date: date(r.expected_date), status: str(r.status),
      lines: r.lines ?? null, amount_total_aed: num(r.amount_total_aed) ?? sumLines(r.lines), raw: r,
    })), "id", c);
  }
}

async function syncFinance(db: SupabaseClient, c: Counts) {
  for await (const page of paced(financePages("Invoices"))) {
    await upsert(db, "fin_invoices", (page as Row[]).map((r) => ({
      id: r.InvoiceID, invoice_number: str(r.InvoiceNumber), type: str(r.Type), contact_id: str(r.ContactID),
      contact_name: str(r.ContactName), reference: str(r.Reference), date: date(r.Date), due_date: date(r.DueDate),
      currency_code: str(r.CurrencyCode), sub_total: num(r.SubTotal), total_tax: num(r.TotalTax),
      total: num(r.Total), amount_paid: num(r.AmountPaid), amount_due: num(r.AmountDue),
      status: str(r.Status), fully_paid_on: date(r.FullyPaidOnDate), raw: r,
    })), "id", c);
  }
  for await (const page of paced(financePages("Payments"))) {
    await upsert(db, "fin_payments", (page as Row[]).map((r) => ({
      id: r.PaymentID, invoice_id: str(r.InvoiceID), invoice_number: str(r.InvoiceNumber),
      contact_id: str(r.ContactID), date: date(r.Date), amount: num(r.Amount),
      reference: str(r.Reference), payment_type: str(r.PaymentType), raw: r,
    })), "id", c);
  }
  for await (const page of paced(financePages("Bills"))) {
    await upsert(db, "fin_bills", (page as Row[]).map((r) => ({
      id: r.BillID, type: str(r.Type), contact_name: str(r.ContactName), supplier_id: str(r.SupplierID),
      reference: str(r.Reference), date: date(r.Date), due_date: date(r.DueDate),
      currency_code: str(r.CurrencyCode), total: num(r.Total), amount_due: num(r.AmountDue),
      status: str(r.Status), fully_paid_on: date(r.FullyPaidOnDate), raw: r,
    })), "id", c);
  }
  const rep = await get<{ Reports?: { Rows?: Row[] }[] }>("/finance/api.xro/2.0/Reports/ProfitAndLoss", {
    fromDate: "2025-06-01", toDate: "2026-12-31",
  });
  const rows = rep.Reports?.[0]?.Rows ?? [];
  await upsert(db, "fin_pnl_monthly", rows.map((r) => ({
    month: r.Month, month_to_date: bool(r.MonthToDate), revenue: num(r.Revenue), cost_of_sales: num(r.CostOfSales),
    gross_profit: num(r.GrossProfit), salaries: num(r.Salaries), rent: num(r.Rent), marketing: num(r.Marketing),
    other_operating_expenses: num(r.OtherOperatingExpenses), net_profit: num(r.NetProfit), raw: r,
  })), "month", c);
}

/** Needs the finance.payroll scope. Counts only are ever logged; salary values never are. */
async function syncPayroll(db: SupabaseClient, c: Counts) {
  for await (const page of paced(financePages("Employees"))) {
    await upsert(db, "fin_employees", (page as Row[]).map((r) => ({
      id: r.EmployeeID, first_name: str(r.FirstName), last_name: str(r.LastName), department: str(r.Department),
      job_title: str(r.JobTitle), start_date: date(r.StartDate), monthly_salary_aed: num(r.MonthlySalaryAED),
      allowances: r.Allowances ?? null, status: str(r.Status), raw: r,
    })), "id", c);
  }
}

async function syncMarketing(db: SupabaseClient, c: Counts) {
  type Page = { data: Row[]; paging?: { cursors?: { after?: string }; next?: string } };
  for (const [path, table, map, conflict, limit] of [
    ["/marketing/v1/campaigns", "mkt_campaigns", (r: Row) => ({
      id: r.id, name: str(r.name), channel: str(r.channel), objective: str(r.objective), status: str(r.status),
      start_date: date(r.start_date), end_date: date(r.end_date), daily_budget_aed: num(r.daily_budget_aed), raw: r,
    }), "id", 100],
    ["/marketing/v1/insights", "mkt_insights_daily", (r: Row) => ({
      campaign_id: r.campaign_id, date: date(r.date), spend_aed: num(r.spend_aed),
      impressions: num(r.impressions), clicks: num(r.clicks), leads: num(r.leads),
    }), "campaign_id,date", 500],
  ] as const) {
    let after: string | undefined;
    do {
      const r = await get<Page>(path, { limit, after });
      await upsert(db, table, (r.data ?? []).map((x) => (map as (r: Row) => Row)(x)), conflict, c);
      after = r.paging?.next ? r.paging?.cursors?.after : undefined;
    } while (after);
  }
  await refreshDealsWon(db);
}

/** Aggregate only: closed-won deals per campaign, so marketing can see attribution without reading the CRM. */
async function refreshDealsWon(db: SupabaseClient) {
  const wins: Record<string, number> = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("crm_deals").select("campaign_id").eq("dealstage", "closedwon")
      .not("campaign_id", "is", null).order("id").range(from, from + 999);
    if (error) throw new Error(`deals_won read: ${error.message}`);
    for (const r of data) wins[r.campaign_id as string] = (wins[r.campaign_id as string] ?? 0) + 1;
    if (data.length < 1000) break;
  }
  const { data: camps, error } = await db.from("mkt_campaigns").select("id");
  if (error) throw new Error(`deals_won campaigns: ${error.message}`);
  for (const c of camps) {
    const { error: e } = await db.from("mkt_campaigns").update({ deals_won: wins[c.id as string] ?? 0 }).eq("id", c.id);
    if (e) throw new Error(`deals_won update: ${e.message}`);
  }
}

async function syncTargets(db: SupabaseClient, c: Counts) {
  const r = await get<{ values?: string[][] }>("/sheets/v4/spreadsheets/sales-targets-2026/values/Targets");
  const [header, ...body] = r.values ?? [];
  if (!header) return;
  const rows: Row[] = [];
  for (const line of body) {
    header.forEach((h, i) => {
      const m = /^Target (\d{4}-\d{2})$/.exec(h);
      if (m) rows.push({ owner_id: line[0], month: m[1], owner_name: line[1], team: line[2], target_aed: num(line[i]) });
    });
  }
  await upsert(db, "sales_targets", rows, "owner_id,month", c);
}

async function syncTeams(db: SupabaseClient, c: Counts) {
  const ch = await get<{ value: Row[] }>("/teams/v1.0/teams/tamra/channels");
  await upsert(db, "teams_channels", ch.value.map((r) => ({
    id: r.id, display_name: str(r.displayName), description: str(r.description),
  })), "id", c);
  for (const channel of ch.value) {
    type Page = { value: Row[]; "@odata.nextLink"?: string };
    let path: string | undefined = `/teams/v1.0/teams/tamra/channels/${channel.id}/messages`;
    let params: Record<string, string | number> | undefined = { $top: 50 };
    while (path) {
      const r: Page = await get<Page>(path, params);
      await upsert(db, "teams_messages", r.value.map((m) => {
        const u = obj(obj(m.from).user);
        return {
          id: m.id, channel_id: str(m.channelId) ?? channel.id, created_at: str(m.createdDateTime),
          from_id: str(u.id), from_name: str(u.displayName), body: str(obj(m.body).content),
          importance: str(m.importance), raw: m,
        };
      }), "id", c);
      const next = r["@odata.nextLink"];
      if (next) {
        const u = new URL(next);
        path = u.pathname + u.search; // same host as the API; params already in the link
        params = undefined;
      } else path = undefined;
    }
  }
}

const RUNNERS: Record<Source, (db: SupabaseClient, c: Counts) => Promise<void>> = {
  crm: syncCrm, erp: syncErp, finance: syncFinance, payroll: syncPayroll,
  marketing: syncMarketing, targets: syncTargets, teams: syncTeams,
};

export interface SyncResult { runId: number | null; status: "ok" | "error"; counts: Counts; errors: Record<string, string>; }

/** Run the sync for the given sources (default all). One sync_runs row per call. */
export async function runSync(sources: readonly Source[] = SOURCES): Promise<SyncResult> {
  const db = admin();
  const counts: Counts = {};
  const errors: Record<string, string> = {};
  const { data: run } = await db.from("sync_runs").insert({ source: sources.join(",") }).select("id").single();
  for (const s of sources) {
    try {
      await RUNNERS[s](db, counts);
    } catch (e) {
      errors[s] = e instanceof Error ? e.message.slice(0, 500) : "unknown error";
    }
  }
  const status = Object.keys(errors).length ? "error" : "ok";
  if (run?.id) {
    await db.from("sync_runs").update({
      finished_at: new Date().toISOString(), status, rows: counts,
      error: status === "error" ? JSON.stringify(errors) : null,
    }).eq("id", run.id);
  }
  return { runId: run?.id ?? null, status, counts, errors };
}
