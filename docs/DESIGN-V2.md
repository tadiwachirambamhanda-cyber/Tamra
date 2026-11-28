# Tamra design v2: the executive briefing

Status: Phase 1 proposal, not yet built. It replaces the "Design reference: Acru-style" line in CONTRACT.md once the architect agrees.
Pattern: **Dashboard / Overview** (vectorlab page-patterns #4) for the CEO home and all four role pages. It is a glance with one drill per section, not an analytics explorer.
Mood boards: `scratchpad/design-v2/moodboard-{light,dark}-1440.png`. These are outside the repo; the paths are listed in the Phase 1 report.

## 1. Concept

Every page opens like the first page of a well-typeset financial report. It starts with a dated, one-sentence finding in a serif, then a ruled ledger of four headline figures, then the charts that explain them. Numbers carry the page: they are set large in a serif with tabular lining figures, and the chrome stays quiet around them. There is one confident ink-blue accent, hairline rules instead of card shadows, and charts annotated like an editor would annotate them: a few direct labels, three gridlines, and an honest "month in progress".

## 2. References

Mobbin MCP was tried and refused with "requires a paid plan". **All references below are from memory** of well-known products and publications. None were checked against a live screen in this session.

| # | Reference (from memory) | Borrow | Reject |
|---|---|---|---|
| 1 | **Financial Times data graphics** (Alphaville, Big Read charts) | The chart title states the finding. Y labels sit on the gridline at the left, and there is no y-axis line. Annotations are written inside the plot. | The salmon paper (a cliché, and low contrast for secondary text). |
| 2 | **The Economist charts** | A short heavy rule as the structural signature: our 2px ink rule under the dateline and the 3px accent tab on the lead figure. Sources and footnotes in small muted text. | Red as the brand accent, because it would collide with "unfavourable". |
| 3 | **Our World in Data** | Direct labels instead of legend look-ups. A Table view for every chart, which serves accessibility and export. Partial periods are marked as partial. | Its very dense control bars. |
| 4 | **Mercury** (banking home) | A large balance figure with very quiet chrome, generous whitespace, and one dark ink colour. | Near-monochrome status, where good and bad are hard to tell apart. |
| 5 | **Stripe Dashboard** (home, payments overview) | Each figure carries its comparison in words ("on last month"). Thin, calm bar and line marks. Right-aligned tabular amounts. | The widget-grid density and the gradient brand chrome. |
| 6 | **Ramp** (spend insights) | Plain-English insight sentences written from the data. Those become our **lede**. | Heavy brand-yellow fills. |
| 7 | **Linear** (Insights, dark mode) | Structure from hairlines and one-step surface shifts. Dark mode uses edge light (an inset top highlight), not shadows or glows. | The 12–13px body text density. |
| 8 | **Bloomberg Businessweek** (feature data pages) | Confident use of ONE saturated colour against a lot of white, and numerals as display type. | Multi-colour maximalism and the terminal-like density. |
| 9 | **Notion Calendar** | A calm dateline ("Thursday 26 November, week 48") as the page anchor, and quiet neutrals. | Nothing significant. |
| 10 | **Annual-report typesetting** (for example Stripe's annual letter, Monzo's annual report) | Serif display numerals, ruled ledgers instead of boxed tiles, generous margins. | Long-form prose. The lede is one sentence, never a paragraph wall. |

**Acru elements removed outright:** lime, yellow and orange stripes; the block mosaic; the offset yellow card behind the lime card; 28px rounded cards with soft shadow everywhere; ghost target bars; the segmented donut gauge; icon tiles in the activity list; avatar initials circles; decorative status pills.

**Checked against generated-design defaults** (frontend-design review): the canvas is cool grey, not cream, and the accent is cobalt, not terracotta. Sheets keep a 10px radius, so the layout does not become a zero-radius broadsheet. There are no ALL-CAPS eyebrows and no monospace labels. Links are underlined text with no appended "→". Meta strings use commas, not "A · B · C". The current UI uses "·" heavily, and that goes.

## 3. Type

| Role | Family | Why |
|---|---|---|
| Display: lede, section titles, **all figures** (KPIs, chart hero numbers, table amounts) | **Source Serif 4** (Google Fonts, variable `opsz` 8–60, weights 400/600) | A transitional serif with an optical-size axis. It stays crisp at 44–56px and is still legible at 15px in tables. Verified: ships `tnum` + `pnum`, and its default figures are lining. |
| Text and UI: labels, nav, body, chart axes, tooltips | **Schibsted Grotesk** (Google Fonts, 400/500/600) | A grotesk designed for a news publisher: editorial and less overused than Inter or Geist. Verified: ships `tnum`. |

Load both with `next/font/google` (variables `--font-serif` and `--font-sans`). Geist is retired.

**Scale** (16px base, steps about ×1.25; line-height falls as size rises):

| Token | Size / line-height | Family / weight | Use |
|---|---|---|---|
| `text-meta` | 12 / 1.4 | sans 400 | Axis ticks, timestamps, footnotes. **Never primary content.** |
| `text-secondary` | 14 / 1.5 | sans 400–500 | Labels, deltas, table secondary text, tabs |
| `text-body` | 16 / 1.55 | sans 400 | Body, table cells, nav (15 is allowed in the rail only) |
| `title-section` | 20 / 1.25 | serif 600 | Sheet titles (h2) |
| `title-lede` | 40 / 1.15, tracking −0.015em (28 on phone) | serif 400 | The one-sentence finding (h1) |
| `fig-sm` | 32 / 1.05 | serif 400 | Aside figures, payroll |
| `fig-md` | 44 / 1.05, tracking −0.02em (34 on phone) | serif 400 | Ledger figures, side-sheet hero |
| `fig-lg` | 56 / 1.0, tracking −0.025em (40 on phone) | serif 400 | Chart hero figure |

- **Weights app-wide: 400 / 500 / 600 only.** No 700.
- **Figures:** `font-variant-numeric: tabular-nums lining-nums` on the serif everywhere a number appears.
- **Never use `tnum` on Schibsted for decimal amounts.** Its tabular period is full-width ("286 . 4K"). This was found in the mood board. Amounts in tables therefore use the serif (`.num`). Axis ticks stay sans and proportional.
- **Units:** "AED" is set before the figure in sans 500 at 14px, muted, raised to the cap height. It is never larger than the label. Compact format is 3.91M / 286.4K, as today (`format.ts` is kept).
- **Copy:** sentence case. Deltas read "▲ 6.4% on October", not "+6.4% vs last month". Favourable or unfavourable is said for screen readers, and in words where the direction is counter-intuitive ("▼ 3.1% on last month, favourable").

## 4. Colour

The canvas is a cool report grey, sheets are white, the ink is near-black blue, and there is **one accent: Tamra cobalt**. Its budget is the active nav item, links, focus, selected tab, the lead-figure tab, and series 1 in charts. Status colours are reserved for deltas and alerts, and always appear with a glyph and words.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--canvas` | `#EEF0F3` | `#0C0E12` | L0 page |
| `--surface` | `#FFFFFF` | `#15181E` | L1 sheets, rail |
| `--sunken` | `#F5F6F8` | `#1B1F26` | Active nav, table hover, skeleton |
| `--ink` | `#14161B` | `#ECEEF2` | Text, target ticks, heavy rules |
| `--ink-2` | `#3E4451` | `#C4C9D2` | Secondary text |
| `--muted` | `#5D6472` | `#949BA8` | Labels, axis text, meta |
| `--line` | `#DADEE4` | `#2A2F38` | Hairlines, gridlines, sheet borders |
| `--axis` | `#858D9A` | `#666E7B` | Chart baseline and leader lines (≥3:1) |
| `--rule` | = ink | = ink | 2px dateline rule, table header rule |
| `--accent` | `#2337D1` | `#8E9CFF` | The one accent (text, links, focus, active) |
| `--on-accent` | `#FFFFFF` | `#0C0E12` | Text on an accent fill |
| `--accent-wash` | `#E4E8FC` | `#20264A` | Partial-period fill, notes, selected row |
| `--good` | `#16794A` | `#5BC88F` | Favourable delta (with ▲/▼ and words) |
| `--bad` | `#B42318` | `#FF8D84` | Unfavourable delta, overdue |
| `--warn` | `#8A5300` | `#E8B25A` | Below reorder, at risk |
| `--prior` | `#B9BFC9` | `#4C535F` | De-emphasised context marks (prior period) |
| `--series-1` | `#2337D1` | `#7D8BF6` | Categorical 1, and revenue |
| `--series-2` | `#008A7A` | `#24A493` | Categorical 2 |
| `--series-3` | `#B57A0C` | `#C48B22` | Categorical 3 |
| `--age-1…4` | `#C9D0F7 #8D9BEE #4B5EE0 #1A2A9E` | `#2E3770 #4A58B8 #7383F0 #B3BCFF` | Ordinal cobalt ramp (older = stronger) |

**WCAG contrast, computed** (`scratchpad/design-v2/contrast.js`, WCAG 2.x relative luminance):

| Pair | Light | Dark | Needs |
|---|---|---|---|
| ink / surface | 18.10 | 15.30 | 4.5 ✔ |
| ink / canvas | 15.85 | 16.63 | 4.5 ✔ |
| ink-2 / surface | 9.77 | 10.69 | 4.5 ✔ |
| muted / surface | 5.95 | 6.36 | 4.5 ✔ |
| muted / canvas | 5.21 | 6.91 | 4.5 ✔ |
| muted / sunken | 5.50 | 5.91 | 4.5 ✔ |
| accent / surface | 8.27 | 7.07 | 4.5 ✔ |
| accent / canvas | 7.25 | 7.68 | 4.5 ✔ |
| on-accent / accent | 8.27 | 7.68 | 4.5 ✔ |
| ink / accent-wash | 14.86 | 12.58 | 4.5 ✔ |
| good / surface | 5.43 | 8.55 | 4.5 ✔ |
| bad / surface | 6.57 | 7.95 | 4.5 ✔ |
| warn / surface | 6.33 | 9.27 | 4.5 ✔ |
| axis / surface (non-text) | 3.35 | 3.45 | 3.0 ✔ |
| series-1 / surface (mark) | 8.27 | ≥3 ✔ | 3.0 ✔ |

**Categorical palette, checked with the dataviz validator** (`validate_palette.js --pairs all`). Light `#2337D1,#008A7A,#B57A0C`: all checks pass, worst CVD ΔE 11.2, normal-vision ΔE 19.5, every slot ≥3:1. Dark `#7D8BF6,#24A493,#C48B22`: all checks pass, worst CVD ΔE 12.8, normal-vision ΔE 19.2. **The cap is 3 categorical series.** Marketing has exactly three channels (Google, LinkedIn, Meta). A 4th series folds into "Other".

60-30-10: canvas and white space make up about 60%, sheets and rail about 30%, and cobalt stays under 10%. Bars are the largest cobalt area, so only one chart per screen uses solid cobalt. The others use ink, prior grey or the ramp.

## 5. Chart rules

1. **The title is the finding or the measure, in serif.** The subtitle gives the period in sans.
2. **Gridlines:** at most three hairlines (`--line`). The baseline is `--axis`. There is no y-axis line. Y labels sit **on the gridline at the left**, 12px muted, and the unit is written once ("5M").
3. **Direct labels, sparingly:** at most three annotations per chart: the latest value, one extreme ("Best month 4.86M"), and one event ("Ramadan", "Summer"). Leader lines are 1px `--axis`. No number on every bar.
4. **Target:** a 2px ink tick across the bar (bullet style). The current ghost bar goes.
5. **Partial period:** outlined with `--accent-wash` fill and labelled "to 26 Nov". A partial bar is never compared as if it were complete.
6. **Marks:** bar width is about 52% of its slot, with 4px rounded data ends anchored to the baseline. Lines are 2px with ≥8px end markers. Segments are separated by a 2px surface gap.
7. **Colour by job:** single measure = cobalt. Prior period = `--prior`. Ordinal (ageing, funnel stages) = the cobalt ramp. Category = series 1–3 in fixed order, never re-ranked by filter. Status colours never appear on marks.
8. **No gauges and no donuts.** Rates use a **bullet bar**: track `--sunken`, fill ink or cobalt, goal tick, value in serif. Collection rate (82.6% against a 90% goal) is a bullet, not a half-donut.
9. **Interaction:** hover and keyboard tooltip on every bar (keep the current roving `active` index). The tooltip is an opaque L2 surface, sans 14 text with serif tabular figures. Range control is an underlined text tab row (7 days / 30 days / 90 days / 12 months), not a select. On phone it becomes a select.
10. **Accessibility:** every chart has a "Show as table" toggle (OWID-style) and an `aria-label` that states the finding. For one series, the title names it and there is no legend. With two or more series, a legend sits under the chart and identity is never carried by colour alone.
11. **One axis per chart. No dual axes.** Spend against leads becomes two small multiples.

## 6. Spacing, radius, elevation

- **Spacing (4px base):** `4 8 12 16 20 24 32 40 48 64`. Page padding is 48 (≥1280), 32 (≥768) and 16 (phone). Grid gap is 24, or 16 on phone. Sheet padding is 24/28, or 20 on phone. Section rhythm inside a sheet is 24.
- **Main content max-width:** 1240px, left-aligned beside the rail. Copy measure is ≤ 70ch, and the lede is ≤ 22ch per line.
- **Radius:** chart data ends 4 (2 for bars under 12px). Controls and nav 6. Sheets 10. Dialog and drawer 12. **No 999px pills.**
- **Elevation:**
  - L0 is the canvas.
  - L1 sheet: `1px solid var(--line)` plus shadow `0 1px 2px rgb(20 22 27 / .04)`. In dark, `inset 0 1px 0 rgb(255 255 255 / .04)` instead.
  - L2 popover and tooltip: border plus `0 12px 32px -12px rgb(20 22 27 / .07)`. In dark, border plus inset highlight.
  - L3 dialog and drawer: as L2, with scrim `rgb(12 14 18 / .45)`.
  - **No `backdrop-filter`.** The sticky header becomes an opaque canvas with a bottom hairline once scrolled.

## 7. CEO home: layout and reading order

```
┌ rail 232 ─┬─ main (max 1240, padding 48) ──────────────────────────────────────────┐
│ Tamra     │ Thursday 26 November 2026, week 48          [Light|Dark|System]  [⌕]  │
│ Executive │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │ 2px ink rule
│ briefing  │ ① November revenue is at 87% of target        Two customers hold AED   │ lede h1 serif 40
│           │   with four days left, and overdue cash       528K more than 60 days   │ + standfirst 16
│ ▌Briefing │   has grown 12%.                              late. See finance.       │
│  Sales    │ ┌▀▀▀▀▀▀▀▀▀▀▀▀┬─────────────┬─────────────┬─────────────┐             │
│  Finance  │ │②Revenue MTD │Q4 target    │Receivables  │Leads        │ ledger: one  │
│  Marketing│ │ AED 3.91M   │ 87.3%       │ AED 6.48M   │ 412         │ sheet, ruled │
│  Operat.. │ │ ▲6.4% on Oct│ ▲4.1 pts    │ ▼3.1% fav.  │ ▲14.2%      │ columns      │
│           │ └─────────────┴─────────────┴─────────────┴─────────────┘             │
│           │ ┌ ③ Revenue against target ─── 7d 30d 90d 12m ┐ ┌ ④ Cash at risk ───┐ │
│           │ │ AED 46.5M  │ 97% of target  │ pipeline 18.6M│ │ AED 1.27M ▲12.4%  │ │
│           │ │ ▇ ▅ ▆ ▄ ▅ ▆ ▆ ▄ ▄ ▇ █ ▢  (ticks = target)    │ │ ▒▒▒▓▓▓███ ageing  │ │
│           │ │ annotations: best month, Ramadan, to 26 Nov  │ │ largest balances  │ │
│           │ └──────────────────────────────────────────────┘ │ table, 3 rows     │ │
│           │                                                   └───────────────────┘ │
│           │ ┌ ⑤ Departments (one sheet, 2×2 ruled quadrants) ┐ ┌ ⑥ Latest ─────────┐ │
│           │ │ Sales: quota bullets ×4   │ Marketing: spend   │ │ 11:42 Payment …   │ │
│           │ │ (ranked, serif %)         │ by channel bars    │ │ 10:05 Deal won …  │ │
│           │ ├───────────────────────────┼────────────────────┤ │ time | what | AED │ │
│           │ │ Finance: collection rate  │ Operations: stock  │ │ (8 rows, ruled)   │ │
│           │ │ bullet 82.6% vs 90% goal  │ alerts, 4 rows     │ └───────────────────┘ │
│           │ └───────────────────────────┴────────────────────┘                       │
│ Viewing as│ ┌ ⑦ Payroll  (lock) Visible to CEO and CFO only ┐   ← only if canAccess   │
│ CEO …     │ │ AED 1.18M monthly   64 people   AED 18.5K avg │     (profile,'payroll') │
└───────────┴─┴───────────────────────────────────────────────┴─────────────────────────┘
```

**Reading order:**
1. **The lede**: what is happening, in one sentence, plus a standfirst naming the action. It is generated in page code from `kpis()` and `overdueInvoices()` using fixed templates, with no AI and no new queries. Its rule: the headline KPI against target, then the KPI with the largest unfavourable delta.
2. **The ledger**: four department headlines. The lead figure, the one the lede is about, carries the 3px cobalt tab.
3. **Revenue against target**: the trend and the gap, with the 12-month total and attainment as hero figures. The aside figures (pipeline, cash collected) sit in the hero row, not in a side column.
4. **Cash at risk**: the one thing to act on, with a link to Finance.
5. **Departments**: one quadrant per department the viewer can read. Empty quadrants collapse, so the grid never shows a hole.
6. **Latest**: an activity ledger.
7. **Payroll**: last, restricted, and visibly marked as such.

**Responsive:**
- At ≤1280 the right column (④⑥) drops under ③ and ⑤ as a 2-column row.
- At ≤768:
  - Everything is one column.
  - The ledger becomes 2×2 with hairlines.
  - The lede is 28px and the standfirst goes below it.
  - The chart shows every 3rd month label, keeps one annotation (the latest), and the range tabs become a select.
- The rail becomes the existing `<dialog>` drawer.

## 8. How each role page differs

All role pages use the same skeleton (dateline, lede, ledger, main sheet with side sheet, supporting sheets) and the same permission gates as today. Only the content changes.

| Page | Lede is about | Ledger | Main sheet | Side / supporting |
|---|---|---|---|---|
| **Sales** | Quota pace ("6 managers, 4 behind pace with 5 weeks left") | Revenue MTD, open pipeline, deals won, win rate | Revenue against target | Pipeline by stage as horizontal bars on the ordinal ramp, with count and AED direct-labelled. Quota table: name, bullet bar, AED to go, % in serif. Latest deals. |
| **Finance** | Cash: collected against overdue | Receivables, overdue, collection rate, cash collected | Cash at risk at full width: ageing bar plus the full overdue table (sortable, `<table>`) | Collection-rate bullet, revenue chart, payroll sheet **only if** `canAccess(profile,'payroll')` (CEO, CFO) |
| **Marketing** | Which channel earns the deals | Spend, leads, cost per lead, deals won (attributed) | Two small multiples, spend by channel and leads by channel, using series 1–3 in fixed channel order | Campaign table (spend, leads, CPL, deals won). Insight becomes the lede, so the InsightCard goes. |
| **Operations** | Stock risk before the January rush | Open orders, on-time delivery, SKUs below reorder, inventory value | Stock alerts table with on-hand bullets against the reorder tick, plus incoming and ETA | On-time delivery bullet, latest orders |

Non-CEO users see the same nav as today, filtered by `canAccess`. The rail footer keeps "Viewing as …" as plain text, not a card.

## 9. Motion

- **Durations:** 120ms (hover, colour), 180ms (state change), 240ms (the one entrance). Easing `cubic-bezier(.2,.7,.2,1)`.
- **The single orchestrated moment:** on first paint of a chart, bars rise from the baseline over 240ms with a 12ms stagger. This happens once per page load, not on scroll, and not on each section.
- **Range change:** bar heights morph over 180ms, and labels crossfade.
- **Drawer** slides 200ms. Tooltips fade in over 80ms with no movement.
- **Never:** count-up numbers (an executive must trust the first figure they see), card hover lifts, fade-and-slide on every section, or a theme-switch transition.
- **`prefers-reduced-motion`:** all of the above off. Keep the existing global rule.

## 10. Concrete changes per component

| Component | Change |
|---|---|
| **globals.css** | Replace the lime, sun and tang tokens with section 4's tokens. Add dark values under `@media (prefers-color-scheme: dark) :root:not([data-theme=light])` and `:root[data-theme=dark]`. Map them in `@theme inline` (`--color-canvas`, `--color-accent` and so on). Remove `.stripes`. Add `.num` (serif + `tabular-nums lining-nums`). Change the focus ring to 2px `--accent` with offset 2 and radius 6. `html { color-scheme }` per theme. |
| **AppShell** | Rail: serif "Tamra" wordmark with "Executive briefing" beneath it (replaces the lime logo tile and the tracked caps). Nav item 15px. Active state is the `--sunken` bg, a 2px cobalt bar and ink 500. Rename "Dashboard" to "Briefing". Remove the "Your access" card in favour of plain footer text. Header: opaque, no blur. Contents are the dateline, Light/Dark/System segmented control (new) and the search and notifications, kept but quieter: 36px, border `--line`, radius 6. The profile chip loses the lime avatar. The drawer keeps `<dialog>` and focus handling. |
| **PageParts** | `PageHeader` becomes **Dateline + Lede**: the 2px rule, h1 serif 40, optional standfirst. `KpiStrip` becomes **Ledger**: one L1 sheet, `grid-cols-2 @2xl:grid-cols-4`, hairline dividers, optional `leadKey` for the accent tab. `PageSkeleton` matches the new shapes (sheets radius 10, `--sunken`). |
| **KpiCard** | The `bare` mode becomes the default cell. Label sans 14 muted, figure serif `fig-md`, "AED" small sans before it. Delta: ▲/▼ glyph plus % in good/bad, then "on last month" muted, with sr-only "(favourable)" kept. `size` maps to fig-sm/md/lg. `LOWER_IS_BETTER` is kept as is. |
| **BarChartCard** | Hero row with 1–3 serif figures (total, % of target, optional aside KPIs), replacing the 220px aside column. Target becomes an ink tick, not a ghost bar. Met or below target is no longer shown by bar colour; colour is for the measure, and the tooltip and table state attainment. Partial-period outline. Three gridlines labelled at the left. Up to three annotations (props: `annotations?: {index,label}[]`, computed as best plus latest by default). Text-tab range control, with a select under `sm`. Add "Show as table". Keep the keyboard roving tooltip. |
| **GaugeCard** | Replace the gauge with a **BulletCard**: a horizontal bullet with goal tick and serif value, plus a caption. The `Gauge` export goes. Same props, plus `goal?: number`, default 90. |
| **ProgressList** | Becomes a ranked **table** (`<table>`): name in sans 16, bullet bar (fill ink or cobalt, target tick at 100%), AED to go in muted, % in serif tabular. No initials avatars. `StripedBar` becomes `BulletBar`; `toneFor` maps only the % text colour, never the bar fill. |
| **BreakdownCard** | Horizontal bars per category in fixed series order, each direct-labelled with name, AED and %. A single-series breakdown uses cobalt; one with two or three categories uses series 1–3. The headline figure is serif. No stripes. |
| **ActivityList** | An "events ledger": time (12 meta, tabular) at left, title sans 15 with subtitle 14 muted, amount serif right-aligned, and the kind as a muted word, not a coloured icon tile. Hairline rows inside an L1 sheet. Received amounts take `--good` only with a "+" sign and words. |
| **SectionCard** | Becomes the **Sheet**: radius 10, 1px `--line`, L1 shadow, padding 24/28. h2 is serif 20/600, the subtitle sans 14 muted. `action` slot is an underlined text link, not a bordered button. `Pill` survives only as a status label with a glyph (for example "⚠ 3 below reorder"). Static metadata is never pilled. |
| **TamraCards** | `OverdueInvoicesCard` becomes **Cash at risk**: serif total and delta, ordinal ageing bar plus key, ruled "Largest balances" table. The lime and yellow stack goes. `TargetAttainmentCard`: one bullet bar, "AED 10.5M of 13.0M", serif %. `InsightCard`: removed; its text becomes the page lede or standfirst, and the mosaic is deleted. `StockAlertsList`: a table with on-hand bullet against the reorder tick, ETA text, and the "No purchase order open" warning in `--warn` with a glyph. `PayrollCard`: a sheet with lock icon and "Visible to CEO and CFO only" text, serif figures. It still renders only when `canAccess(profile,'payroll')`, and that gate stays in the page. `OverdueTable` and `CampaignTable`: real `<table>`s with ink header rule, hairline rows, serif amounts. |
| **format.ts** | Unchanged. |
| **Data** | `lib/data/queries.ts` and `types.ts` are untouched. There are no per-KPI sparklines, because `Kpi` has no history and we do not invent it. Ledes are composed from existing query results. |

## 11. Open decisions (owner: user or architect)

1. **Accent.** The recommendation is cobalt `#2337D1`. The alternative is a date-red linked to the subject (*tamra* means date), but red collides with "unfavourable" and would force a different status hue.
2. **Serif figures.** The recommendation is Source Serif 4 for all numbers. The dataviz skill's default is sans-only. Choosing all-sans keeps the system but loses most of the editorial voice.
3. **Root layout.** Fonts (`next/font`), `data-theme` on `<html>` and a no-flash theme script need `app/layout.tsx`, which is outside the DESIGN lane. The fallback is to apply fonts and theme on the `(dash)` wrapper, which leaves the login page on the old theme.
4. **Theme persistence.** The recommendation is a cookie, so the server renders the right theme with no flash. localStorage is simpler but flashes.
5. **Nav copy.** Rename "Dashboard" to "Briefing", and agree that the lede is generated from fixed templates.
6. **CONTRACT.md.** The "Design reference: Acru-style" line needs the architect to replace it with a pointer to this file.
