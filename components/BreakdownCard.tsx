import type { ReactNode } from "react";
import { SectionCard } from "./SectionCard";
import { ChartFrame } from "./ChartFrame";
import { tableCls } from "./table";

export interface BreakdownItem {
  label: string;
  value: number;
  /** Right-hand figure text; defaults to the share in %. */
  display?: string;
  /** Secondary text under the label. */
  note?: string;
}

/** Fixed series order. Never re-ranked: the same category keeps the same colour everywhere. */
export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)"] as const;

/** Ordinal cobalt ramp interpolated across n steps (stages, ageing). */
export function rampColor(i: number, n: number) {
  const t = n <= 1 ? 100 : Math.round((i / (n - 1)) * 100);
  return `color-mix(in oklab, var(--age-1), var(--age-4) ${t}%)`;
}

/**
 * Horizontal bars, one per category, each direct-labelled (name, figure, share).
 * colour: "single" = cobalt; "series" = series 1 to 3 in fixed order (max 3); "ramp" = ordinal ramp; "ink".
 */
export function BreakdownBars({
  items,
  colour = "single",
  caption,
  valueHeader = "Value",
  size = "md",
}: {
  items: BreakdownItem[];
  colour?: "single" | "series" | "ramp" | "ink";
  caption: string;
  valueHeader?: string;
  size?: "sm" | "md";
}) {
  const shown = colour === "series" ? items.slice(0, 3) : items;
  const total = shown.reduce((s, i) => s + i.value, 0) || 1;
  const max = Math.max(...shown.map((i) => i.value), 1);
  const fill = (i: number) =>
    colour === "series" ? SERIES[i] : colour === "ramp" ? rampColor(i, shown.length) : colour === "ink" ? "var(--ink)" : "var(--series-1)";
  const chart = (
    <ul className={`flex flex-col ${size === "sm" ? "gap-3" : "gap-4"}`}>
      {shown.map((it, i) => (
        <li key={it.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-secondary text-ink-2">
              {it.label}
              {it.note && <span className="text-muted">, {it.note}</span>}
            </span>
            <span className="num shrink-0 text-body text-ink">{it.display ?? `${Math.round((it.value / total) * 100)}%`}</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full">
            <div
              className="h-full rounded-r-[2px] transition-[width] duration-[180ms]"
              style={{ width: `${Math.max((it.value / max) * 100, it.value > 0 ? 1 : 0)}%`, background: fill(i) }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
  const table = (
    <table className={tableCls.table}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className={tableCls.th}>Category</th>
          <th scope="col" className={`${tableCls.th} text-right`}>{valueHeader}</th>
          <th scope="col" className={`${tableCls.th} text-right`}>Share</th>
        </tr>
      </thead>
      <tbody>
        {shown.map((it) => (
          <tr key={it.label}>
            <th scope="row" className={`${tableCls.td} font-normal`}>{it.label}{it.note ? `, ${it.note}` : ""}</th>
            <td className={`${tableCls.td} ${tableCls.num}`}>{it.display ?? it.value.toLocaleString("en-AE")}</td>
            <td className={`${tableCls.td} ${tableCls.num}`}>{Math.round((it.value / total) * 100)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return <ChartFrame chart={chart} table={table} />;
}

export function BreakdownCard({
  title,
  subtitle,
  headline,
  items,
  action,
  footnote,
  colour = "single",
  valueHeader,
}: {
  title: string;
  subtitle?: string;
  headline?: ReactNode;
  items: BreakdownItem[];
  action?: ReactNode;
  footnote?: ReactNode;
  colour?: "single" | "series" | "ramp" | "ink";
  valueHeader?: string;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      {headline && <div className="mb-5">{headline}</div>}
      <BreakdownBars items={items} colour={colour} caption={`${title}${subtitle ? `, ${subtitle}` : ""}`} valueHeader={valueHeader} />
      {footnote && <p className="mt-4 text-meta text-muted">{footnote}</p>}
    </SectionCard>
  );
}
