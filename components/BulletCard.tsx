import type { ReactNode } from "react";
import { SectionCard } from "./SectionCard";
import { BulletBar } from "./ProgressList";
import { Delta } from "./KpiCard";

/** A rate (0 to 100) as a value, a horizontal bullet and an optional goal tick. Replaces the gauge. */
export function BulletRate({
  label,
  value,
  goal,
  caption,
  deltaPct,
  fill = "ink",
}: {
  label: string;
  value: number;
  goal?: number;
  caption?: string;
  deltaPct?: number;
  fill?: "ink" | "accent";
}) {
  return (
    <div className="min-w-0">
      <p className="num text-fig-sm">{value.toFixed(1)}%</p>
      {caption && <p className="mt-1 text-secondary text-muted">{caption}</p>}
      <BulletBar
        className="mt-4"
        value={value}
        goal={goal}
        max={100}
        fill={fill}
        height={10}
        label={`${label}: ${value.toFixed(1)}%${goal !== undefined ? ` against a ${goal}% goal` : ""}`}
      />
      <div aria-hidden="true" className="relative mt-1.5 h-4 text-meta text-muted">
        <span className="absolute left-0">0</span>
        {goal !== undefined && (
          <span className="absolute -translate-x-1/2 whitespace-nowrap text-ink" style={{ left: `${goal}%` }}>
            Goal {goal}%
          </span>
        )}
        <span className="absolute right-0">{goal !== undefined && goal > 88 ? "" : "100%"}</span>
      </div>
      {deltaPct !== undefined && <Delta value={deltaPct} className="mt-3" />}
    </div>
  );
}

export function BulletCard({
  title,
  subtitle,
  value,
  goal,
  caption,
  deltaPct,
  footnote,
  action,
}: {
  title: string;
  subtitle?: string;
  value: number;
  goal?: number;
  caption?: string;
  deltaPct?: number;
  footnote?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      <BulletRate label={title} value={value} goal={goal} caption={caption} deltaPct={deltaPct} />
      {footnote && <p className="mt-4 text-meta text-muted">{footnote}</p>}
    </SectionCard>
  );
}
