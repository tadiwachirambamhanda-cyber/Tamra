import type { ReactNode } from "react";
import type { Kpi } from "@/lib/data/types";
import { KpiCard, LOWER_IS_BETTER } from "./KpiCard";
import { Skeleton } from "./SectionCard";

/**
 * The page opening: a one-sentence finding (h1, serif) and an optional standfirst naming the action.
 * The 2px ink rule above it belongs to the shell's dateline.
 */
export function PageHeader({
  title,
  standfirst,
  eyebrow,
}: {
  /** The finding, one sentence. */
  title: ReactNode;
  standfirst?: ReactNode;
  /** The page name, shown small above the lede (role pages). */
  eyebrow?: string;
}) {
  return (
    <header className="grid gap-x-12 gap-y-4 pb-7 pt-6 sm:pb-8 sm:pt-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)] lg:items-end">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-secondary font-medium text-accent">{eyebrow}</p>}
        <h1 className="max-w-[26ch] text-balance font-serif text-[28px] font-normal leading-[1.18] tracking-[-0.01em] sm:text-lede">
          {title}
        </h1>
      </div>
      {standfirst && <p className="max-w-[36ch] text-pretty text-body text-ink-2">{standfirst}</p>}
    </header>
  );
}

/** The ledger: one sheet of ruled columns, not four cards. `leadKey` carries the cobalt tab. */
export function KpiStrip({ kpis, label = "Headline figures", leadKey }: { kpis: Kpi[]; label?: string; leadKey?: string }) {
  if (!kpis.length) return null;
  const cols = kpis.length >= 4 ? "@2xl:grid-cols-4" : kpis.length === 3 ? "@2xl:grid-cols-3" : "";
  return (
    <section aria-label={label} className="@container">
      <div className={`grid grid-cols-2 overflow-hidden rounded-[10px] border border-line bg-surface shadow-sheet ${cols}`}>
        {kpis.map((k, i) => (
          <div
            key={k.key}
            className={[
              "relative min-w-0 px-4 pb-5 pt-4 sm:px-6 sm:pb-[22px] sm:pt-5",
              // Hairline dividers: left between columns, top between rows (2x2 on narrow widths).
              i % 2 === 1 ? "border-l border-line" : "",
              i >= 2 ? "border-t border-line @2xl:border-t-0" : "",
              i === 2 ? "@2xl:border-l" : "",
            ].join(" ")}
          >
            {k.key === leadKey && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
            <KpiCard kpi={k} lowerIsBetter={LOWER_IS_BETTER.has(k.key)} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading the briefing" className="pt-6">
      <Skeleton className="h-10 max-w-[620px]" />
      <Skeleton className="mt-3 h-10 max-w-[480px]" />
      <Skeleton className="mt-8 h-[150px]" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-[460px]" />
        <Skeleton className="h-[460px]" />
      </div>
    </div>
  );
}
