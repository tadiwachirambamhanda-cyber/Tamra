/**
 * Sets a user's password through the admin API. NOT run automatically.
 * Usage: DEMO_PASSWORD=... SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... npx tsx scripts/set-password.ts ceo@tamra.test
 */
import { createClient } from "@supabase/supabase-js";

async function main() {
  const email = process.argv[2];
  const password = process.env.DEMO_PASSWORD;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!email || !password || !url || !key) throw new Error("Need email arg, DEMO_PASSWORD, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  const admin = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) throw error;
  const user = data.users.find((u) => u.email === email);
  if (!user) throw new Error(`No user ${email}`);
  const { error: ue } = await admin.auth.admin.updateUserById(user.id, { password });
  if (ue) throw ue;
  console.log(`Password updated for ${email}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
