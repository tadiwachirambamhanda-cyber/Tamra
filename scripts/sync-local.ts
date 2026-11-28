// Run the full Tamra -> Supabase sync from your machine:
//   npx tsx --conditions=react-server --env-file=.env.local scripts/sync-local.ts [crm,erp,finance,payroll,marketing,targets,teams]
// (`--conditions=react-server` lets the `server-only` import resolve outside Next.)
import { runSync, SOURCES, type Source } from "../lib/tamra/sync";

const arg = process.argv[2];
const sources = arg
  ? (arg.split(",").filter((s): s is Source => (SOURCES as readonly string[]).includes(s)))
  : undefined;

const missing = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TAMRA_API_KEY"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing env vars: ${missing.join(", ")}. See scripts/README.md`);
  process.exit(1);
}

const started = Date.now();
runSync(sources).then((r) => {
  console.log(`sync ${r.status} in ${Math.round((Date.now() - started) / 1000)}s (run #${r.runId})`);
  console.table(r.counts);
  if (r.status === "error") {
    console.error(r.errors);
    process.exit(1);
  }
});
