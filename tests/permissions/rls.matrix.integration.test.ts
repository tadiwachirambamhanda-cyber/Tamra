// Full role x table matrix against the real database. Skipped unless the Supabase URL, the
// publishable key and scripts/.demo-credentials.local are available (same gate as the other
// integration test). For every table, a role either sees rows or sees none, exactly as the
// permission map in lib/permissions.ts says.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

// Each test makes ~20 network calls to the real database.
vi.setConfig({ testTimeout: 90_000 });

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function loadCreds(): Record<string, string> {
  try {
    const out: Record<string, string> = {};
    for (const line of readFileSync("scripts/.demo-credentials.local", "utf8").split("\n")) {
      const [email, pw] = line.split(/\s+/);
      if (email?.includes("@") && pw) out[email] = pw;
    }
    return out;
  } catch {
    return {};
  }
}
const creds = loadCreds();
const enabled = !!(url && key && Object.keys(creds).length);

type Who = "ceo" | "cfo" | "finance" | "sales" | "marketing" | "operations";
const ALL: Who[] = ["ceo", "cfo", "finance", "sales", "marketing", "operations"];

/** table -> roles that must see rows. Everyone else must see zero. */
const MATRIX: Record<string, Who[]> = {
  crm_owners: ["ceo", "sales"],
  crm_companies: ["ceo", "sales"],
  crm_contacts: ["ceo", "sales"],
  crm_deals: ["ceo", "sales"],
  sales_targets: ["ceo", "sales"],
  erp_products: ["ceo", "operations"],
  erp_sales_orders: ["ceo", "operations"],
  erp_purchase_orders: ["ceo", "operations"],
  erp_suppliers: ["ceo", "operations"],
  erp_customers: ["ceo", "operations"],
  fin_invoices: ["ceo", "cfo", "finance"],
  fin_payments: ["ceo", "cfo", "finance"],
  fin_bills: ["ceo", "cfo", "finance"],
  fin_pnl_monthly: ["ceo", "cfo", "finance"],
  fin_employees: ["ceo", "cfo"], // payroll: CEO and CFO only
  mkt_campaigns: ["ceo", "marketing"],
  mkt_insights_daily: ["ceo", "marketing"],
  teams_channels: ["ceo", "cfo", "finance", "sales", "operations"], // marketing has no channel
  sync_runs: ["ceo"],
};

/** Teams messages: which channel ids each role may read. */
const CHANNELS: Record<Who, string[]> = {
  ceo: ["chn-sales", "chn-operations", "chn-finance", "chn-leadership"],
  cfo: ["chn-finance"],
  finance: ["chn-finance"],
  sales: ["chn-sales"],
  operations: ["chn-operations"],
  marketing: [],
};
const ALL_CHANNELS = ["chn-sales", "chn-operations", "chn-finance", "chn-leadership"];

async function signedIn(who: Who) {
  const email = `${who}@tamra.test`;
  const sb = createClient(url!, key!, { auth: { persistSession: false } });
  const { error } = await sb.auth.signInWithPassword({ email, password: creds[email] });
  expect(error, `sign in ${email}`).toBeNull();
  return sb;
}

describe.skipIf(!enabled)("RLS matrix: every role against every table", () => {
  for (const who of ALL) {
    it(`${who}: table visibility matches the permission map`, async () => {
      const sb = await signedIn(who);
      for (const [table, allowed] of Object.entries(MATRIX)) {
        const { data, error } = await sb.from(table).select("*").limit(3);
        expect(error, `${who} reading ${table}`).toBeNull();
        if (allowed.includes(who)) {
          expect((data ?? []).length, `${who} should see rows in ${table}`).toBeGreaterThan(0);
        } else {
          expect(data ?? [], `${who} must see no rows in ${table}`).toHaveLength(0);
        }
      }
    });

    it(`${who}: Teams messages only from permitted channels`, async () => {
      const sb = await signedIn(who);
      for (const ch of ALL_CHANNELS) {
        const { data } = await sb.from("teams_messages").select("channel_id").eq("channel_id", ch).limit(3);
        if (CHANNELS[who].includes(ch)) expect((data ?? []).length, `${who} should see ${ch}`).toBeGreaterThan(0);
        else expect(data ?? [], `${who} must not see ${ch}`).toHaveLength(0);
      }
    });

    it(`${who}: cannot write anything`, async () => {
      const sb = await signedIn(who);
      const { data: ins } = await sb.from("crm_deals").insert({ id: "DEAL-HACK" }).select();
      expect(ins ?? []).toHaveLength(0);
      const { data: upd } = await sb.from("profiles").update({ role: "ceo", is_cfo: true }).neq("role", "").select();
      expect(upd ?? [], `${who} must not be able to promote itself`).toHaveLength(0);
    });
  }

  it("signed-out visitors see nothing", async () => {
    const sb = createClient(url!, key!, { auth: { persistSession: false } });
    for (const table of Object.keys(MATRIX)) {
      const { data } = await sb.from(table).select("*").limit(3);
      expect(data ?? [], `anon must see no rows in ${table}`).toHaveLength(0);
    }
  });
});
