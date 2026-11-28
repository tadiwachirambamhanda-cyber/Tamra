# Filling the database

The Supabase schema, RLS and policies are already applied (see `supabase/migrations/`).
The tables are empty until the sync runs once, because the service-role key is not available to the build agents.

## Environment variables you must set

| Var | Where it comes from | Notes |
|---|---|---|
| `SUPABASE_URL` | Supabase dashboard > Project Settings > API (`https://gwykotgyitfjlyyhvikz.supabase.co`) | server only |
| `SUPABASE_SERVICE_ROLE_KEY` | same page, `service_role` secret | server only. Bypasses RLS. Never `NEXT_PUBLIC_`, never commit |
| `TAMRA_API_KEY` | your Tamra keys file | use the FULL key (needs `finance.payroll` for employees) |
| `CRON_SECRET` | any long random string | Vercel sends it as `Authorization: Bearer ...` to `/api/sync` |

Put them in `.env.local` for local runs and in Vercel (Project > Settings > Environment Variables) for production.

## First fill (local)

    npx tsx --conditions=react-server --env-file=.env.local scripts/sync-local.ts
    # or only some systems:
    npx tsx --conditions=react-server --env-file=.env.local scripts/sync-local.ts crm,targets

A full run is roughly 300 API calls paced at ~100/min (about 3 to 4 minutes). It is idempotent; re-run any time.
Every run writes one row to `sync_runs` with per-table counts and any per-source error.

## Production

`vercel.json` runs `GET /api/sync` daily at 02:00 UTC. `?source=crm,erp` limits sources.
`POST /api/sync` (CEO manual trigger) returns 501 until the ACCESS lane adds the session guard.

## Users

Rows in `public.profiles(user_id, role, is_cfo)` decide what each signed-in user can read. Create the auth user, then insert the profile
(service role or SQL editor). Payroll is readable by the CEO and by `role='finance' AND is_cfo=true`.
