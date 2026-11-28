"use client";

import { useId, useState, type ReactNode } from "react";
import type { Range, SeriesPoint } from "@/lib/data/types";
import { aed, compact } from "./format";

const RANGE_LABEL: Record<Range, string> = { "7d": "7d", "30d": "30d", "90d": "90d", "12m": "12m" };
const RANGE_LONG: Record<Range, string> = { "7d": "last 7 days", "30d": "last 30 days", "90d": "last 90 days", "12m": "last 12 months" };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

/**
 * Bar chart with hover/keyboard tooltip and a 7d/30d/90d/12m selector.
 * Grey ghost bar = target, solid bar = actual (lime when target met, yellow when below).
 * All ranges are fetched on the server and passed in, so switching is instant.
 */
export function BarChartCard({
  title,
  series,
  defaultRange = "7d",
  aside,
  metricLabel = "Revenue",
}: {
  title: string;
  series: Partial<Record<Range, SeriesPoint[]>>;
  defaultRange?: Range;
  /** Optional right-hand column (e.g. stacked KPIs), as in the reference. */
  aside?: ReactNode;
  metricLabel?: string;
}) {
  const ranges = (Object.keys(RANGE_LABEL) as Range[]).filter((r) => series[r]);
  const [range, setRange] = useState<Range>(series[defaultRange] ? defaultRange : ranges[0]);
  const points = series[range] ?? [];
  const [active, setActive] = useState<number>(points.length - 1);
  const id = useId();

  const hasTarget = points.some((p) => p.target !== undefined);
  const total = points.reduce((s, p) => s + p.actual, 0);
  const totalTarget = points.reduce((s, p) => s + (p.target ?? 0), 0);
  // Headroom above the tallest bar so the tooltip can sit over the active bar.
  const max = niceMax(Math.max(...points.map((p) => Math.max(p.actual, p.target ?? 0)), 1) * 1.3);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const labelEvery = Math.max(1, Math.ceil(points.length / 7));
  const a = points[Math.min(active, points.length - 1)];

  const changeRange = (r: Range) => {
    setRange(r);
    setActive((series[r]?.length ?? 1) - 1);
  };

  return (
    <section aria-labelledby={`${id}-t`} className="min-w-0 rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
      <div className={aside ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_220px]" : ""}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="tabular text-[34px] font-medium leading-none tracking-[-0.03em] sm:text-[40px]">
                <span className="mr-1 align-[0.4em] text-[0.42em] tracking-normal text-muted">AED</span>
                {compact(total)}
              </p>
              <h2 id={`${id}-t`} className="mt-2 text-[13px] text-muted">
                {title}, {RANGE_LONG[range]}
                {hasTarget && totalTarget > 0 && (
                  <> · <span className="font-medium text-ink-2">{Math.round((total / totalTarget) * 100)}% of target</span></>
                )}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {ranges.length > 1 && (
                <div className="relative">
                  <label htmlFor={`${id}-range`} className="sr-only">Date range</label>
                  <select
                    id={`${id}-range`}
                    value={range}
                    onChange={(e) => changeRange(e.target.value as Range)}
                    className="h-9 appearance-none rounded-xl border border-line bg-surface py-0 pl-3 pr-8 text-[13px] font-medium hover:bg-surface-2"
                  >
                    {ranges.map((r) => <option key={r} value={r}>{RANGE_LABEL[r]}</option>)}
                  </select>
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                </div>
              )}
            </div>
          </div>

          <ul className="mt-4 flex flex-wrap gap-x-4 sm:justify-end gap-y-1 text-[12px] text-ink-2" aria-label="Legend">
            {hasTarget ? (
              <>
                <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-lime-500" />Met target</li>
                <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-sun-400" />Below target</li>
                <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-grey-bar ring-1 ring-line" />Target</li>
              </>
            ) : (
              <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-lime-500" />{metricLabel}</li>
            )}
          </ul>

          {/* Chart */}
          <div
            role="group"
            aria-roledescription="bar chart"
            aria-label={`${title}. Use left and right arrow keys to read each bar.`}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); setActive((i) => Math.min(i + 1, points.length - 1)); }
              if (e.key === "ArrowLeft") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
              if (e.key === "Home") { e.preventDefault(); setActive(0); }
              if (e.key === "End") { e.preventDefault(); setActive(points.length - 1); }
            }}
            className="relative mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3"
          >
            {/* y axis */}
            <div aria-hidden="true" className="relative h-[220px] w-9 text-right text-[11px] text-muted sm:h-[250px]">
              {ticks.map((t) => (
                <span key={t} className="tabular absolute right-0" style={{ bottom: `${(t / max) * 100}%`, transform: "translateY(50%)" }}>
                  {compact(t)}
                </span>
              ))}
            </div>
            <div className="relative h-[220px] sm:h-[250px]" onMouseLeave={() => setActive(points.length - 1)}>
              {ticks.map((t) => (
                <div key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${(t / max) * 100}%` }} />
              ))}
              <div className={`absolute inset-0 flex items-end ${points.length > 14 ? "gap-[3px]" : "gap-2 sm:gap-4"}`}>
                {points.map((p, i) => {
                  const met = p.target === undefined || p.actual >= p.target;
                  const isActive = i === active;
                  return (
                    <div
                      key={`${p.label}-${i}`}
                      className="relative flex h-full flex-1 items-end justify-center"
                      onMouseEnter={() => setActive(i)}
                      aria-hidden="true"
                    >
                      {p.target !== undefined && (
                        <div className="absolute bottom-0 w-full max-w-[56px] rounded-[10px] bg-grey-bar" style={{ height: `${(p.target / max) * 100}%` }} />
                      )}
                      <div
                        className={[
                          "relative w-full max-w-[56px] transition-[height,opacity] duration-300",
                          points.length > 14 ? "rounded-[4px]" : "rounded-[10px]",
                          met ? "bg-lime-500" : "bg-sun-400",
                          isActive ? "stripes opacity-100" : "opacity-75",
                        ].join(" ")}
                        style={{ height: `${Math.max((p.actual / max) * 100, 1)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              {/* Tooltip */}
              {a && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 w-max min-w-[150px] -translate-x-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-[12px] shadow-card"
                  style={{
                    left: `clamp(80px, ${((active + 0.5) / points.length) * 100}%, calc(100% - 80px))`,
                    bottom: `min(calc(${(Math.max(a.actual, a.target ?? 0) / max) * 100}% + 10px), calc(100% - ${a.target !== undefined ? 76 : 44}px))`,
                  }}
                >
                  <p className="text-[11px] text-muted">{a.label}</p>
                  <p className="mt-1 flex justify-between gap-4"><span className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${a.target === undefined || a.actual >= a.target ? "bg-lime-500" : "bg-sun-400"}`} />Actual</span><span className="tabular font-medium">{aed(a.actual, { compact: true })}</span></p>
                  {a.target !== undefined && (
                    <>
                      <p className="flex justify-between gap-4"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-grey-bar ring-1 ring-line" />Target</span><span className="tabular font-medium">{aed(a.target, { compact: true })}</span></p>
                      <p className="flex justify-between gap-4"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-tang-400" />Attainment</span><span className="tabular font-medium">{Math.round((a.actual / a.target) * 100)}%</span></p>
                    </>
                  )}
                </div>
              )}
            </div>
            {/* x labels */}
            <div aria-hidden="true" />
            <div aria-hidden="true" className={`mt-2 flex text-[11px] text-muted ${points.length > 14 ? "gap-[3px]" : "gap-2 sm:gap-4"}`}>
              {points.map((p, i) => (
                <span key={`${p.label}-${i}`} className="flex-1 truncate text-center">
                  {i % labelEvery === (points.length - 1) % labelEvery ? p.label : ""}
                </span>
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              {a ? `${a.label}: actual ${aed(a.actual)}${a.target !== undefined ? `, target ${aed(a.target)}` : ""}` : ""}
            </p>
          </div>

          <table className="sr-only">
            <caption>{title}, {RANGE_LONG[range]}</caption>
            <thead><tr><th scope="col">Period</th><th scope="col">Actual</th>{hasTarget && <th scope="col">Target</th>}</tr></thead>
            <tbody>
              {points.map((p, i) => (
                <tr key={i}><th scope="row">{p.label}</th><td>{aed(p.actual)}</td>{hasTarget && <td>{p.target !== undefined ? aed(p.target) : "n/a"}</td>}</tr>
              ))}
            </tbody>
          </table>
        </div>
        {aside && <div className="grid content-start gap-6 border-line pt-1 sm:grid-cols-3 xl:grid-cols-1 xl:border-l xl:pl-6">{aside}</div>}
      </div>
    </section>
  );
}
