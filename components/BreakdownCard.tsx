import type { ReactNode } from "react";
import { SectionCard } from "./SectionCard";

export interface BreakdownItem {
  label: string;
  value: number;
  /** Optional right-hand text; defaults to the share in %. */
  display?: string;
}

export const BREAKDOWN_COLORS = [
  "var(--orange-400)",
  "var(--yellow-400)",
  "var(--lime-300)",
  "var(--lime-400)",
  "var(--lime-500)",
  "var(--lime-600)",
  "#c9ccc6",
];

/** Segmented bar + legend list with coloured squares (the reference's "cost analysis"). */
export function BreakdownCard({
  title,
  subtitle,
  headline,
  items,
  action,
  footnote,
}: {
  title: string;
  subtitle?: string;
  headline?: ReactNode;
  items: BreakdownItem[];
  action?: ReactNode;
  footnote?: ReactNode;
}) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      {headline && <div className="mb-4">{headline}</div>}
      <div aria-hidden="true" className="flex h-7 w-full gap-1">
        {items.map((it, i) => (
          <div
            key={it.label}
            className="stripes h-full rounded-[6px] first:rounded-l-[10px] last:rounded-r-[10px]"
            style={{ flexGrow: it.value, flexBasis: 0, minWidth: 6, backgroundColor: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }}
          />
        ))}
      </div>
      <ul className="mt-5 flex flex-col gap-2.5">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden="true" className="size-3 shrink-0 rounded-[4px]" style={{ backgroundColor: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }} />
              <span className="truncate text-ink-2">{it.label}</span>
            </span>
            <span className="tabular shrink-0 font-medium">{it.display ?? `${Math.round((it.value / total) * 100)}%`}</span>
          </li>
        ))}
      </ul>
      {footnote && <p className="mt-4 text-[12.5px] text-muted">{footnote}</p>}
    </SectionCard>
  );
}
