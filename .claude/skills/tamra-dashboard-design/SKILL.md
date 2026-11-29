---
name: tamra-dashboard-design
description: Use when building or changing any page, component, chart or style in the Tamra CEO dashboard (the "Briefing"). Applies the approved editorial executive-briefing design system (Source Serif 4 figures, cobalt accent, hairline rules, annotated charts) and the role-scoped page rules so new work matches the existing UI.
---

# Tamra dashboard design system ("the Briefing")

Full spec: `docs/DESIGN-V2.md` (read the relevant section before building). Architecture and permissions: `docs/CONTRACT.md`. This repo is Next.js 16 with breaking changes: read `node_modules/next/dist/docs/` before touching routing, caching, fonts or cookies.

## Concept in one paragraph
Every page opens like the first page of a typeset financial report: a dated one-sentence finding in a serif (the lede), then a ruled ledger of four headline figures, then charts that explain them. Numbers are the heroes (serif, tabular lining figures); chrome stays quiet. One cobalt accent, hairline rules instead of shadows, charts annotated like an editor would. It is an overview to glance at, not an analytics explorer.

## Do
- **Type:** Source Serif 4 for the lede, section titles and ALL figures (KPIs, chart hero numbers, table amounts); Schibsted Grotesk for UI text. Weights 400/500/600 only. Body 16px, nothing under 12px, and 12px is never primary content. Use the `.num` class for figures.
- **Never** use tabular numerals on Schibsted for decimal amounts (its tabular period is full width: "286 . 4K"). Amounts go in the serif.
- **Money:** AED, compact 3.91M / 286.4K. "AED" is a small muted prefix, never bigger than the label. Tables show full figures.
- **Colour:** use CSS tokens from `app/globals.css` only (`--canvas --surface --ink --muted --line --axis --accent --good --bad --warn --prior --series-1..3 --age-1..4`). Cobalt is `#2337D1` light and `#8E9CFF` dark and is reserved for active nav, links, focus, selected tab, the lead-figure tab and series 1. Good/bad/warn appear only on deltas and alerts, always with a glyph (▲▼) and words, never colour alone.
- **Dark mode:** every component must work in both themes through the tokens. Theme is a cookie read by an inline script in `<head>` (no flash). Do not read the cookie with `cookies()` in the root layout.
- **Charts:** the title states the finding; at most 3 gridlines; no y-axis line; y labels sit on the gridline; at most 3 direct annotations; target is a 2px ink tick across the bar; the in-progress period is outlined and labelled; categorical series capped at 3 (Google, LinkedIn, Meta; fold extras into "Other"); one axis per chart (no dual axes, use small multiples). Every chart has a "Show as table" option and an `aria-label` that states the finding.
- **Rates** use a bullet bar with a goal tick (see `components/BulletCard.tsx`). Only collection rate has a goal (90%); do not invent goals.
- **Layout:** 4px spacing scale; radius 10 for sheets, 6 for controls, 4 for chart data ends, no pills; max content width 1240px; page padding 48/32/16 by breakpoint; the rail becomes a drawer below 1024px. Elevation: hairline border plus a tiny shadow (inset highlight in dark). No `backdrop-filter`.
- **Copy:** sentence case; deltas read "▲ 6.4% on last month"; links are underlined text with no appended arrow; use commas, not "A · B · C". Ledes come from fixed templates over data the page already loaded (`app/(dash)/_lib/lede.ts`), with fallbacks for missing or zero data. Never invent a figure.
- **Motion:** one chart entrance only; no count-up numbers; honour `prefers-reduced-motion`.
- **Accessibility:** visible focus ring, keyboard-operable controls, real buttons and labels, hidden data tables for charts, works from 360px to wide desktop with no horizontal scroll.

## Don't (removed from the old Acru look; do not bring back)
Lime/yellow/orange stripes, block mosaics, offset colour cards, 28px rounded cards with big shadows, ghost target bars, gauges or donuts, icon tiles, initials avatars, decorative status pills, ALL-CAPS eyebrows, monospace labels.

## Page rules (security and data; these are not negotiable)
1. A page imports data only from `@/lib/data/queries` (never the Tamra API, never `fixtures` directly, never a raw Supabase call in a component).
2. Get the person with `getViewer()` (`app/(dash)/_lib/viewer.ts`). Check `canAccess(profile, domain)` from `lib/permissions.ts` before querying; call `notFound()` when denied. Build the nav from `pagesFor(profile)`.
3. Payroll renders only when `canAccess(profile, 'payroll')` is true (CEO and CFO). Do not even query it otherwise.
4. Roles: ceo, finance (CFO is `isCfo`), sales, marketing, operations. Sales staff see the whole sales team; everyone else sees only their department; the CEO sees everything. The database (RLS) is the real wall; the UI only mirrors it.
5. Anything that reads the session or database must run per request (`getViewer()` already awaits `connection()`); do not call `Date.now()`/`new Date()` before that in a prerendered component.
6. When you add a domain or table, update `lib/permissions.ts`, the RLS policies in `supabase/migrations/`, and `tests/permissions/rls.matrix.integration.test.ts` together.

## Adding a new page or widget
1. Find the closest existing component in `components/` (KpiCard, BarChartCard, BulletCard, BreakdownCard, ProgressList, ActivityList, SectionCard, OverdueTable, TamraCards, PageParts) and extend it rather than creating a new visual style.
2. Add the query to `lib/data/queries.supabase.ts` AND `lib/data/fixtures.ts` (both must satisfy the `Queries` interface in `lib/data/queries.ts`); KPI `key` values are shared between them.
3. Write the lede/standfirst in `_lib/lede.ts`; start the page with the dateline, lede, then the ruled ledger.
4. Verify: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`, `npm run build`, then screenshot light and dark at 1440 and 390 widths for each affected role (including a role that must NOT see the new content).
