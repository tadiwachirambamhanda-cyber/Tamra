import type { ReactNode } from "react";
import { SectionCard } from "./SectionCard";
import { tableCls } from "./ChartFrame";
import { aed, compact } from "./format";

/**
 * Bullet bar: a sunken track, an ink (or cobalt) fill and a 2px ink goal tick.
 * `max` is the end of the scale; by default it leaves headroom past the goal so the tick is visible.
 */
export function BulletBar({
  value,
  goal,
  max,
  label,
  fill = "ink",
  height = 8,
  className = "",
}: {
  value: number;
  goal?: number;
  max?: number;
  label: string;
  fill?: "ink" | "accent" | "prior";
  height?: number;
  className?: string;
}) {
  const end = max ?? (Math.max(value, goal ?? 0) * 1.1 || 1);
  const v = Math.max(0, Math.min(100, (value / end) * 100));
  const g = goal !== undefined ? Math.max(0, Math.min(100, (goal / end) * 100)) : null;
  const fills = { ink: "bg-ink", accent: "bg-accent", prior: "bg-prior" };
  return (
    <div role="img" aria-label={label} className={`relative w-full ${className}`} style={{ height: height + 8 }}>
      <div className="absolute inset-x-0 rounded-[2px] bg-sunken shadow-[inset_0_0_0_1px_var(--line)]" style={{ top: 4, height }} />
      <div className={`absolute left-0 rounded-[2px] ${fills[fill]}`} style={{ top: 4, height, width: `${Math.max(v, value > 0 ? 0.8 : 0)}%` }} />
      {g !== null && (
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-[2px] -translate-x-1/2 bg-ink shadow-[0_0_0_1.5px_var(--surface)]"
          style={{ left: `${g}%` }}
        />
      )}
    </div>
  );
}

export interface ProgressItem {
  id: string;
  name: string;
  value: number;
  target: number;
  /** "money" shows AED amounts; "units" shows plain numbers. */
  kind?: "money" | "units";
}

/** Colour for the % text only, never the bar fill. */
export function toneFor(ratio: number): string {
  return ratio >= 0.9 ? "text-good" : ratio >= 0.7 ? "text-ink" : "text-bad";
}

/** Ranked quota table: name, bullet bar (target tick), AED to go, % in serif. */
export function QuotaTable({ items, caption, compactRows }: { items: ProgressItem[]; caption: string; compactRows?: boolean }) {
  const ranked = [...items].sort((a, b) => b.value / (b.target || 1) - a.value / (a.target || 1));
  const max = Math.max(...ranked.map((i) => Math.max(i.value, i.target))) * 1.08 || 1;
  return (
    <table className={tableCls.table}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className={tableCls.th}>Name</th>
          <th scope="col" className={`${tableCls.th} w-[38%] ${compactRows ? "hidden @md:table-cell" : "hidden sm:table-cell"}`}>Against target</th>
          {!compactRows && <th scope="col" className={`${tableCls.th} hidden text-right md:table-cell`}>To go</th>}
          <th scope="col" className={`${tableCls.th} text-right`}>Attained</th>
        </tr>
      </thead>
      <tbody>
        {ranked.map((it) => {
          const ratio = it.target > 0 ? it.value / it.target : 0;
          const money = (it.kind ?? "money") === "money";
          const fmt = (n: number) => (money ? aed(n, { compact: true }) : n.toLocaleString("en-AE"));
          const toGo = it.target - it.value;
          return (
            <tr key={it.id}>
              <th scope="row" className={`${tableCls.td} font-normal`}>
                <span className="block text-body text-ink">{it.name}</span>
                <span className="block text-meta text-muted">
                  {money ? compact(it.value) : fmt(it.value)} of {money ? compact(it.target) : fmt(it.target)}
                </span>
              </th>
              <td className={`${tableCls.td} ${compactRows ? "hidden @md:table-cell" : "hidden sm:table-cell"} align-middle`}>
                <BulletBar value={it.value} goal={it.target} max={max} label={`${Math.round(ratio * 100)}% of target`} />
              </td>
              {!compactRows && (
                <td className={`${tableCls.td} hidden text-right text-muted md:table-cell`}>{toGo > 0 ? `${fmt(toGo)} to go` : "Target reached"}</td>
              )}
              <td className={`${tableCls.td} num text-right text-[22px] leading-tight ${toneFor(ratio)}`}>{Math.round(ratio * 100)}%</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Quota tracker as a sheet. */
export function ProgressList({
  title,
  subtitle,
  items,
  action,
}: {
  title: string;
  subtitle?: string;
  items: ProgressItem[];
  action?: ReactNode;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action} className="@container">
      <QuotaTable items={items} caption={`${title}${subtitle ? `, ${subtitle}` : ""}`} />
    </SectionCard>
  );
}
