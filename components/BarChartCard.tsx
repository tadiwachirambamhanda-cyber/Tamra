"use client";

import { useId, useState, type ReactNode } from "react";
import type { Kpi, Range, SeriesPoint } from "@/lib/data/types";
import { Aed, Delta } from "./KpiCard";
import { aed, compact } from "./format";
import { tableCls } from "./table";

const RANGES: Range[] = ["7d", "30d", "90d", "12m"];
const RANGE_TAB: Record<Range, string> = { "7d": "7 days", "30d": "30 days", "90d": "90 days", "12m": "12 months" };
const RANGE_SUB: Record<Range, string> = {
  "7d": "Daily, last 7 days",
  "30d": "Daily, last 30 days",
  "90d": "Weekly, last 13 weeks",
  "12m": "Monthly, last 12 months",
};
const PERIOD: Record<Range, string> = { "7d": "day", "30d": "day", "90d": "week", "12m": "month" };

export interface ChartEvent { label: string; text: string }

/** Two gridlines at a nice step: the top one at or above the largest value. */
function scale(maxVal: number) {
  if (maxVal <= 0) return { top: 1, step: 0.5 };
  const raw = maxVal / 2;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  const nice = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s >= n - 1e-9) ?? 10;
  const step = nice * p;
  return { top: step * 2, step };
}

/** Axis labels: "5M", "2.5M", "400K". The unit is written once per label, no decimals beyond need. */
function tick(v: number) {
  if (v >= 1e6) return `${+(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `${+(v / 1e3).toFixed(1)}K`;
  return `${v}`;
}

/**
 * Revenue against target. Bars are the measure (cobalt), the target is a 2px ink tick across each bar,
 * a month in progress is outlined and labelled, and at most three annotations are drawn:
 * the latest value, the best period, and one event. Hover or arrow keys read each bar.
 */
export function BarChartCard({
  title,
  series,
  defaultRange = "12m",
  aside,
  metricLabel = "Revenue",
  currentMonth,
  events,
}: {
  title: string;
  series: Partial<Record<Range, SeriesPoint[]>>;
  defaultRange?: Range;
  /** Up to one extra headline figure for the hero row (pipeline, cash collected). */
  aside?: Kpi[];
  metricLabel?: string;
  /** Short label of the month in progress ("Nov"): that bar of the 12-month view is marked partial. */
  currentMonth?: string;
  /** One event annotation per range, e.g. { "12m": [{ label: "Mar", text: "Ramadan" }] }. */
  events?: Partial<Record<Range, ChartEvent[]>>;
}) {
  const ranges = RANGES.filter((r) => series[r]?.length);
  const [range, setRange] = useState<Range>(series[defaultRange]?.length ? defaultRange : ranges[0]);
  const [active, setActive] = useState<number | null>(null);
  const [first, setFirst] = useState(true);
  const [asTable, setAsTable] = useState(false);
  const id = useId();

  const points = series[range] ?? [];
  const n = points.length;
  const last = n - 1;
  const partialIdx = range === "12m" && currentMonth && points[last]?.label === currentMonth ? last : -1;
  const hasTarget = points.some((p) => p.target !== undefined);

  const total = points.reduce((s, p) => s + p.actual, 0);
  // Attainment compares complete periods only: a month in progress is never compared as if complete.
  const complete = points.filter((_, i) => i !== partialIdx);
  const doneActual = complete.reduce((s, p) => s + p.actual, 0);
  const doneTarget = complete.reduce((s, p) => s + (p.target ?? 0), 0);
  const attainment = hasTarget && doneTarget > 0 ? doneActual / doneTarget : null;

  const { top, step } = scale(Math.max(...points.map((p) => Math.max(p.actual, p.target ?? 0)), 0));
  const pct = (v: number) => Math.max(0, Math.min(100, (v / top) * 100));

  // Annotations (max three): latest, best (if not the latest), one event (if not crowded).
  const best = points.reduce((b, p, i) => (i !== partialIdx && p.actual > (points[b]?.actual ?? -1) ? i : b), 0);
  const showBest = n > 2 && best !== last;
  const ev = (events?.[range] ?? []).map((e) => ({ ...e, i: points.findIndex((p) => p.label === e.label) }))
    .find((e) => e.i >= 0 && e.i !== last && (!showBest || Math.abs(e.i - best) > 1));

  const every = Math.max(1, Math.ceil(n / 12));
  const everyPhone = Math.max(1, Math.ceil(n / 4));
  const a = active !== null ? points[active] : undefined;

  const changeRange = (r: Range) => {
    setFirst(false);
    setRange(r);
    setActive(null);
  };
  const move = (to: number) => setActive(Math.max(0, Math.min(last, to)));

  const finding =
    `${title}, ${RANGE_SUB[range].toLowerCase()}: ${aed(total, { compact: true })}` +
    (attainment !== null ? `, ${Math.round(attainment * 100)}% of target for complete ${PERIOD[range]}s` : "") +
    (showBest ? `. Best ${PERIOD[range]} ${points[best].label}, ${aed(points[best].actual, { compact: true })}` : "") +
    (partialIdx >= 0 ? `. ${points[partialIdx].label} is in progress` : "");

  return (
    <section aria-labelledby={`${id}-t`} className="@container min-w-0 rounded-[10px] border border-line bg-surface p-5 shadow-sheet sm:px-7 sm:pb-7 sm:pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id={`${id}-t`} className="font-serif text-section font-semibold tracking-[-0.005em]">{title}</h2>
          <p className="mt-1 text-secondary text-muted">{RANGE_SUB[range]}</p>
        </div>
        {ranges.length > 1 && (
          <>
            <div role="group" aria-label="Date range" className="hidden gap-5 border-b border-line sm:flex">
              {ranges.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={r === range}
                  onClick={() => changeRange(r)}
                  className={`-mb-px border-b-2 pb-2 pt-1 text-secondary transition-colors duration-[120ms] ${
                    r === range ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {RANGE_TAB[r]}
                </button>
              ))}
            </div>
            <div className="relative sm:hidden">
              <label htmlFor={`${id}-range`} className="sr-only">Date range</label>
              <select
                id={`${id}-range`}
                value={range}
                onChange={(e) => changeRange(e.target.value as Range)}
                className="h-9 appearance-none rounded-[6px] border border-line bg-surface pl-3 pr-8 text-secondary text-ink"
              >
                {ranges.map((r) => <option key={r} value={r}>{RANGE_TAB[r]}</option>)}
              </select>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
            </div>
          </>
        )}
      </div>

      {/* Hero figures */}
      <div className="mt-5 flex flex-wrap gap-x-10 gap-y-5">
        <div className="min-w-0">
          <p className="num text-[40px] leading-none tracking-[-0.025em] sm:text-fig-lg"><Aed />{compact(total)}</p>
          <p className="mt-2 text-secondary text-muted">{metricLabel}, {RANGE_TAB[range]}</p>
        </div>
        {attainment !== null && (
          <div className="min-w-0 border-l border-line pl-6 sm:pl-10">
            <p className="num text-[40px] leading-none tracking-[-0.025em] sm:text-fig-lg">{Math.round(attainment * 100)}%</p>
            <p className="mt-2 text-secondary text-muted">
              of the {aed(doneTarget, { compact: true })} target{partialIdx >= 0 ? ", complete months" : ""}
            </p>
          </div>
        )}
        {aside?.slice(0, attainment !== null ? 1 : 2).map((k) => (
          <div key={k.key} className="hidden min-w-0 border-l border-line pl-10 @[760px]:block @[760px]:self-end">
            <p className="num text-fig-sm">{k.unit === "aed" && <Aed />}{k.unit === "aed" ? compact(k.value) : k.unit === "pct" ? `${k.value.toFixed(1)}%` : k.value}</p>
            <p className="mt-2 text-secondary text-muted">{k.label}</p>
            {k.deltaPct !== undefined && <Delta value={k.deltaPct} className="sr-only" />}
          </div>
        ))}
      </div>

      {asTable ? (
        <div id={`${id}-table`} className="mt-6 overflow-x-auto">
          <DataTable points={points} hasTarget={hasTarget} partialIdx={partialIdx} caption={`${title}, ${RANGE_SUB[range].toLowerCase()}`} />
        </div>
      ) : (
        <>
          {/* Plot */}
          <div
            role="group"
            aria-roledescription="bar chart"
            aria-label={`${finding}. Use the left and right arrow keys to read each bar.`}
            tabIndex={0}
            onFocus={() => setActive((i) => i ?? last)}
            onBlur={() => setActive(null)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); move((active ?? -1) + 1); }
              if (e.key === "ArrowLeft") { e.preventDefault(); move((active ?? n) - 1); }
              if (e.key === "Home") { e.preventDefault(); move(0); }
              if (e.key === "End") { e.preventDefault(); move(last); }
              if (e.key === "Escape") setActive(null);
            }}
            className="relative mt-11 rounded-[6px] focus-visible:outline-offset-8"
          >
            <div className="relative h-[200px] sm:h-[260px]">
              {/* Gridlines: two hairlines plus the baseline; labels sit on the line at the left. */}
              {[step, top].map((v) => (
                <div key={v} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ bottom: `${pct(v)}%` }}>
                  <span className="absolute bottom-1 left-0 text-meta text-muted">{tick(v)}</span>
                </div>
              ))}
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 border-t border-axis" />

              {/* Bars */}
              <div className="absolute inset-y-0 left-9 right-[60px] sm:left-10 sm:right-[84px]" onMouseLeave={() => setActive(null)}>
                <div className="absolute inset-0 flex">
                  {points.map((p, i) => {
                    const partial = i === partialIdx;
                    const narrow = n > 14;
                    return (
                      <div key={i} className="relative h-full flex-1" onMouseEnter={() => setActive(i)} aria-hidden="true">
                        {i === active && <div className="absolute inset-y-0 left-[6%] right-[6%] rounded-[4px] bg-sunken" />}
                        <div
                          className={[
                            "absolute bottom-0 left-[24%] w-[52%] transition-[height] duration-[180ms] ease-[cubic-bezier(.2,.7,.2,1)]",
                            narrow ? "rounded-t-[2px]" : "rounded-t-[4px]",
                            partial ? "border-[1.5px] border-b-0 border-series-1 bg-accent-wash" : "bg-series-1",
                            first ? "bar-rise" : "",
                          ].join(" ")}
                          style={{ height: `${Math.max(pct(p.actual), p.actual > 0 ? 0.6 : 0)}%`, animationDelay: first ? `${i * 12}ms` : undefined }}
                        />
                        {p.target !== undefined && (
                          <div
                            className="absolute left-[14%] w-[72%] translate-y-1/2 bg-ink"
                            style={{ bottom: `${pct(p.target)}%`, height: 2 }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Annotations */}
                {showBest && (
                  <Note i={best} n={n} bottom={pct(Math.max(points[best].actual, points[best].target ?? 0))} className="hidden sm:block">
                    <span className="block text-meta text-muted">Best {PERIOD[range]}</span>
                    <span className="num block text-[15px] leading-tight text-ink">{compact(points[best].actual)}</span>
                  </Note>
                )}
                {ev && (
                  <Note i={ev.i} n={n} bottom={pct(Math.max(points[ev.i].actual, points[ev.i].target ?? 0))} className="hidden sm:block">
                    <span className="block text-meta text-muted">{ev.text}</span>
                  </Note>
                )}

                {/* Tooltip */}
                {a && active !== null && (
                  <div
                    aria-hidden="true"
                    className="tip-in pointer-events-none absolute z-10 w-max min-w-[176px] -translate-x-1/2 rounded-[6px] border border-line bg-surface px-3 py-2.5 text-secondary shadow-pop"
                    style={{
                      left: `clamp(88px, ${((active + 0.5) / n) * 100}%, calc(100% - 88px))`,
                      bottom: `min(calc(${pct(Math.max(a.actual, a.target ?? 0))}% + 14px), calc(100% - ${a.target !== undefined ? 64 : 24}px))`,
                    }}
                  >
                    <p className="text-meta text-muted">{a.label}{active === partialIdx ? ", in progress" : ""}</p>
                    <p className="mt-1 flex items-baseline justify-between gap-4"><span>{metricLabel}</span><span className="num text-body">{aed(a.actual, { compact: true })}</span></p>
                    {a.target !== undefined && (
                      <>
                        <p className="flex items-baseline justify-between gap-4"><span>Target</span><span className="num text-body">{aed(a.target, { compact: true })}</span></p>
                        <p className="flex items-baseline justify-between gap-4 text-muted">
                          <span>Attained</span>
                          <span className="num text-body text-ink">{active === partialIdx ? "to date " : ""}{Math.round((a.actual / a.target) * 100)}%</span>
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Latest value, direct-labelled in the right gutter with a leader line. */}
              {n > 0 && (
                <div
                  aria-hidden="true"
                  className="absolute right-0 w-[56px] translate-y-1/2 sm:w-[78px]"
                  style={{ bottom: `${pct(points[last].actual)}%` }}
                >
                  <span className="absolute -left-1 top-1/2 h-px w-[7px] bg-axis" />
                  <span className="block pl-3 sm:pl-4">
                    <span className="num block text-[15px] leading-tight text-ink">{compact(points[last].actual)}</span>
                    <span className="block whitespace-nowrap text-meta text-muted">{partialIdx === last ? "to date" : points[last].label}</span>
                  </span>
                </div>
              )}
            </div>

            {/* X labels */}
            <div aria-hidden="true" className="ml-9 mr-[60px] mt-2 flex h-[18px] text-meta text-muted sm:ml-10 sm:mr-[84px]">
              {points.map((p, i) => {
                const onDesk = (last - i) % every === 0;
                const onPhone = (last - i) % everyPhone === 0;
                return (
                  <span key={i} className="relative flex-1">
                    {(onDesk || onPhone) && (
                      <span className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${onPhone ? (onDesk ? "" : "sm:hidden") : "max-sm:hidden"} ${i === active ? "text-ink" : ""}`}>
                        {p.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>

            <p className="sr-only" aria-live="polite">
              {a ? `${a.label}${active === partialIdx ? ", in progress" : ""}: ${metricLabel.toLowerCase()} ${aed(a.actual)}${a.target !== undefined ? `, target ${aed(a.target)}, ${Math.round((a.actual / a.target) * 100)}% attained` : ""}` : ""}
            </p>
          </div>

          <div className="sr-only">
            <DataTable points={points} hasTarget={hasTarget} partialIdx={partialIdx} caption={`${title}, ${RANGE_SUB[range].toLowerCase()}`} />
          </div>

          {/* Legend: needed because the target and the partial period are encodings, not series. */}
          <ul aria-hidden="true" className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-secondary text-ink-2">
            <li className="flex items-center gap-2"><span className="size-2.5 rounded-[2px] bg-series-1" />{metricLabel}</li>
            {hasTarget && <li className="flex items-center gap-2"><span className="h-[2px] w-3.5 bg-ink" />Target</li>}
            {partialIdx >= 0 && <li className="flex items-center gap-2"><span className="size-2.5 rounded-[2px] border-[1.5px] border-series-1 bg-accent-wash" />Month in progress</li>}
          </ul>
        </>
      )}

      <button
        type="button"
        onClick={() => setAsTable((v) => !v)}
        aria-expanded={asTable}
        aria-controls={`${id}-table`}
        className="mt-4 text-meta text-muted underline decoration-line underline-offset-[3px] transition-colors duration-[120ms] hover:text-ink hover:decoration-axis"
      >
        {asTable ? "Show as chart" : "Show as table"}
      </button>
    </section>
  );
}

function Note({ i, n, bottom, className = "", children }: { i: number; n: number; bottom: number; className?: string; children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-center ${className}`}
      style={{ left: `${((i + 0.5) / n) * 100}%`, bottom: `calc(${bottom}% + 8px)` }}
    >
      {children}
    </div>
  );
}

function DataTable({ points, hasTarget, partialIdx, caption }: { points: SeriesPoint[]; hasTarget: boolean; partialIdx: number; caption: string }) {
  return (
    <table className={tableCls.table}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className={tableCls.th}>Period</th>
          <th scope="col" className={`${tableCls.th} text-right`}>Actual (AED)</th>
          {hasTarget && <th scope="col" className={`${tableCls.th} text-right`}>Target (AED)</th>}
          {hasTarget && <th scope="col" className={`${tableCls.th} text-right`}>Attained</th>}
        </tr>
      </thead>
      <tbody>
        {points.map((p, i) => (
          <tr key={i}>
            <th scope="row" className={`${tableCls.td} font-normal`}>{p.label}{i === partialIdx ? ", in progress" : ""}</th>
            <td className={`${tableCls.td} ${tableCls.num}`}>{aed(p.actual).replace("AED ", "")}</td>
            {hasTarget && <td className={`${tableCls.td} ${tableCls.num}`}>{p.target !== undefined ? aed(p.target).replace("AED ", "") : "n/a"}</td>}
            {hasTarget && <td className={`${tableCls.td} ${tableCls.num}`}>{p.target ? `${Math.round((p.actual / p.target) * 100)}%` : "n/a"}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
