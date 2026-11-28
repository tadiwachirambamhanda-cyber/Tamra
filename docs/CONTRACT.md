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
Acru-style: light UI, lime/green accent, rounded white cards, left sidebar, KPI strip, bar chart with tooltip, donut gauge, progress bars, activity list in a right column. Money in AED. Works at phone width.
