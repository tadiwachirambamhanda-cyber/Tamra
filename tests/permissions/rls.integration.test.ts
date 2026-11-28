// Runs only when SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL), a publishable key and
// DEMO_PASSWORD_<ROLE> / scripts/.demo-credentials.local are available.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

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

type Tab = string;
const USERS: Array<{ email: string; allowed: Tab[]; payroll: boolean }> = [
  { email: "ceo@tamra.test", allowed: ["crm_deals", "erp_sales_orders", "fin_invoices", "mkt_campaigns"], payroll: true },
  { email: "cfo@tamra.test", allowed: ["fin_invoices"], payroll: true },
  { email: "finance@tamra.test", allowed: ["fin_invoices"], payroll: false },
  { email: "sales@tamra.test", allowed: ["crm_deals"], payroll: false },
  { email: "marketing@tamra.test", allowed: ["mkt_campaigns"], payroll: false },
  { email: "operations@tamra.test", allowed: ["erp_sales_orders"], payroll: false },
];
const ALL_TABLES = ["crm_deals", "erp_sales_orders", "fin_invoices", "mkt_campaigns"];

describe.skipIf(!enabled)("RLS per demo user", () => {
  for (const u of USERS) {
    it(`${u.email}: only in-scope tables and payroll rule`, async () => {
      const sb = createClient(url!, key!, { auth: { persistSession: false } });
      const { error } = await sb.auth.signInWithPassword({ email: u.email, password: creds[u.email] });
      expect(error).toBeNull();

      for (const t of ALL_TABLES.filter((t) => !u.allowed.includes(t))) {
        const { data } = await sb.from(t).select("*").limit(5);
        expect(data ?? [], `${u.email} must see no rows in ${t}`).toHaveLength(0);
      }
      const { data: pay } = await sb.from("fin_employees").select("*").limit(5);
      if (u.payroll) expect((pay ?? []).length).toBeGreaterThan(0);
      else expect(pay ?? []).toHaveLength(0);
    });
  }
});
