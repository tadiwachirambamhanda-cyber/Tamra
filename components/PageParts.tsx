import type { ReactNode } from "react";
import type { Kpi } from "@/lib/data/types";
import { KpiCard, LOWER_IS_BETTER } from "./KpiCard";
import { Skeleton } from "./SectionCard";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[24px] font-medium tracking-[-0.02em] sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function KpiStrip({ kpis, label = "Key figures" }: { kpis: Kpi[]; label?: string }) {
  if (!kpis.length) return null;
  return (
    <section aria-label={label} className="@container">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 @2xl:grid-cols-4">
        {kpis.map((k) => <KpiCard key={k.key} kpi={k} size="sm" lowerIsBetter={LOWER_IS_BETTER.has(k.key)} />)}
      </div>
    </section>
  );
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="grid gap-5">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[118px]" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[380px]" />
        <Skeleton className="h-[380px]" />
      </div>
    </div>
  );
}
