import { SectionCard } from "./SectionCard";
import { aed, initials } from "./format";
import type { ReactNode } from "react";

export interface ProgressItem {
  id: string;
  name: string;
  value: number;
  target: number;
  /** Small line under the bar. Defaults to "AED x to go". */
  note?: string;
  /** "money" shows AED amounts; "units" shows plain numbers. */
  kind?: "money" | "units";
  /** Fill colour. Defaults by attainment: lime >= 90%, yellow >= 70%, orange below. */
  tone?: "lime" | "sun" | "tang";
}

const FILL = { lime: "bg-lime-500", sun: "bg-sun-400", tang: "bg-tang-400" };

export function StripedBar({ value, target, tone, label, height = "h-3" }: { value: number; target: number; tone: keyof typeof FILL; label: string; height?: string }) {
  const p = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p)}
      className={`${height} w-full overflow-hidden rounded-full bg-grey-bar`}
    >
      <div className={`stripes h-full rounded-full ${FILL[tone]}`} style={{ width: `${Math.max(p, 2)}%` }} />
    </div>
  );
}

export function toneFor(ratio: number): keyof typeof FILL {
  return ratio >= 0.9 ? "lime" : ratio >= 0.7 ? "sun" : "tang";
}

/** "Goal tracker" rows: avatar, name, value / target, striped progress, note. */
export function ProgressList({
  title,
  subtitle,
  items,
  action,
  groupLabel,
}: {
  title: string;
  subtitle?: string;
  items: ProgressItem[];
  action?: ReactNode;
  groupLabel?: string;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      {groupLabel && <p className="mb-2 text-[12px] text-muted">{groupLabel}</p>}
      <ul className="flex flex-col gap-4">
        {items.map((it) => {
          const ratio = it.target > 0 ? it.value / it.target : 0;
          const money = (it.kind ?? "money") === "money";
          const fmt = (n: number) => (money ? aed(n, { compact: true }) : n.toLocaleString("en-AE"));
          const tone = it.tone ?? toneFor(ratio);
          return (
            <li key={it.id} className="flex items-center gap-3">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-2 text-[13px] font-semibold text-ink-2 ring-1 ring-line">
                {initials(it.name) || it.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[14px] font-medium">{it.name}</span>
                  <span className="tabular shrink-0 text-[12.5px] font-medium">
                    {fmt(it.value)}<span className="text-muted"> / {fmt(it.target)}</span>
                  </span>
                </div>
                <div className="mt-1.5">
                  <StripedBar value={it.value} target={it.target} tone={tone} label={`${it.name}: ${Math.round(ratio * 100)}% of target`} height="h-2.5" />
                </div>
                <p className="mt-1 flex justify-between text-[12px] text-muted">
                  <span>{it.note ?? (ratio >= 1 ? "Target reached" : `${fmt(it.target - it.value)} to go`)}</span>
                  <span className="tabular">{Math.round(ratio * 100)}%</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
