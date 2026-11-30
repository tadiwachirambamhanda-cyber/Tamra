# Architecture contract (owned by the architect; lanes must not change it without asking)

Stack: Next.js 16 (read node_modules/next/dist/docs before using any API), React 19, Tailwind 4, Supabase (project ref gwykotgyitfjlyyhvikz, region ap-south-1).

## Decisions
- Roles: ceo, finance, sales, marketing, operations (see lib/permissions.ts, the single source of truth).
- Payroll (`fin_employees`, salaries): CEO and CFO only (`role = 'ceo'` or `role = 'finance' AND is_cfo = true`). Other finance staff and all other roles are denied.
- Sales: every account manager sees the whole sales team's data. No per-owner scoping.
- Everyone else sees only their own department (domains in lib/permissions.ts). CEO sees everything, payroll included.
- Never send the Tamra key, the Supabase service-role key, or any secret to the browser. Env vars only; never commit them.
- Pages never call the Tamra API. They read from Supabase, which a server-side sync fills.

## Lanes and file ownership (do not edit files outside your lane)
1. DATA  - supabase/migrations/**, lib/tamra/sync.ts, app/api/sync/**, lib/data/queries.supabase.ts, scripts/**
2. ACCESS - lib/supabase/**, proxy/middleware, app/login/**, app/(dash)/layout.tsx guard logic, tests/permissions/**
3. DESIGN - app/(dash)/** pages, components/**, app/globals.css, lib/data/fixtures.ts, public/**

Shared, owned by architect: lib/permissions.ts, lib/data/types.ts, lib/data/queries.ts, docs/CONTRACT.md.

## Data contract
UI imports ONLY from `@/lib/data/queries` (async functions, typed in `lib/data/types.ts`).
`queries.ts` re-exports the fixture implementation until the DATA lane's Supabase implementation is ready; switching is one line.
Every query takes the caller's `Profile` and must itself refuse domains the profile cannot read (defence in depth; RLS is the real wall).

## Design reference
See docs/DESIGN-V2.md (approved): the executive briefing. Cool grey canvas, one cobalt accent (#2337D1 light, #8E9CFF dark), Source Serif 4 for headings and all figures, Schibsted Grotesk for UI text, light and dark themes remembered in a `theme` cookie, a templated one-sentence lede per page, a ruled KPI ledger, bullet bars instead of gauges. Money in AED. Works at phone width.

## Additions from the DATA lane
- `mkt_campaigns.deals_won`: per-campaign count of closed-won deals, precomputed by the sync so Marketing (which cannot read the CRM) still sees win attribution.
- `profiles` key column is `user_id` (references auth.users). Roles and `is_cfo` are written only by the service role.
- To switch the UI from fixtures to real data: change `lib/data/queries.ts` to `export * from "./queries.supabase"` once the sync has filled the tables.
- Env vars (never commit, never NEXT_PUBLIC_): SUPABASE_SERVICE_ROLE_KEY, TAMRA_API_KEY (full key), CRON_SECRET.

## Ask Tamra (AI chat)
- Page `/ask` (every signed-in role). Backend `POST /api/chat` (owner: architect, `app/api/chat/**`, `lib/chat/**`). UI owner: design lane (`app/(dash)/ask/**`, `components/Ask*`, `components/Logo.tsx`).
- Request: JSON `{ "messages": [{ "role": "user" | "assistant", "content": string }, ...] }`. Max 20 messages, 2,000 chars each, first and last must be `user`.
- Success response: `200`, `Content-Type: application/x-ndjson`; one JSON object per line:
  - `{"type":"tool","name":"get_overdue_invoices","label":"Overdue invoices"}`: the assistant looked at a dataset (show as a small "Looked at: Overdue invoices" chip)
  - `{"type":"text","text":"..."}`: answer text delta (append, in order)
  - `{"type":"error","message":"..."}`: show the message, stop
  - `{"type":"done"}`: finished
- Failure before streaming: non-200 JSON `{ "error": string }` (401 signed out, 400 bad input, 429 too many requests, 503 not configured).
- The model only ever receives data the caller's role may read. Tools are filtered by `canAccess` on the server; the role comes from the profiles row, never the request. Answers are text with light markdown (bold, lists, simple tables).
- Env: `ANTHROPIC_API_KEY` (server only). Model `claude-sonnet-5-5`.
