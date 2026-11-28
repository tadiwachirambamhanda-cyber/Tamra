/**
 * Creates demo auth users + profiles. NOT run automatically.
 *
 *   SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... npx tsx scripts/seed-users.ts
 *
 * Needs the `profiles` table (user_id uuid = auth.users.id, role text, is_cfo bool) from the DATA lane.
 * Random passwords are written ONLY to scripts/.demo-credentials.local (git-ignored). Never printed.
 */
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
const admin = createClient(url, key, { auth: { persistSession: false } });

const USERS = [
  { email: "ceo@tamra.test", role: "ceo", is_cfo: false },
  { email: "cfo@tamra.test", role: "finance", is_cfo: true },
  { email: "finance@tamra.test", role: "finance", is_cfo: false },
  { email: "sales@tamra.test", role: "sales", is_cfo: false },
  { email: "marketing@tamra.test", role: "marketing", is_cfo: false },
  { email: "operations@tamra.test", role: "operations", is_cfo: false },
];

async function main() {
  const lines: string[] = [];
  for (const u of USERS) {
    const password = randomBytes(12).toString("base64url");
    const { data, error } = await admin.auth.admin.createUser({ email: u.email, password, email_confirm: true });
    if (error) throw new Error(`${u.email}: ${error.message}`);
    const { error: pe } = await admin
      .from("profiles")
      .upsert({ user_id: data.user.id, role: u.role, is_cfo: u.is_cfo });
    if (pe) throw new Error(`profile ${u.email}: ${pe.message}`);
    lines.push(`${u.email} ${password}`);
  }
  writeFileSync("scripts/.demo-credentials.local", lines.join("\n") + "\n", { mode: 0o600 });
  console.log(`Created ${USERS.length} users. Credentials in scripts/.demo-credentials.local`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
