import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { kpis, pipelineByStage, recentActivity, targetProgress } from "@/lib/data/queries";
import { BarChartCard } from "@/components/BarChartCard";
import { BreakdownCard } from "@/components/BreakdownCard";
import { ProgressList } from "@/components/ProgressList";
import { GaugeCard } from "@/components/GaugeCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { TargetAttainmentCard } from "@/components/TamraCards";
import { aed, compact } from "@/components/format";
import { getViewer } from "../_lib/viewer";
import { pick, revenueSeries } from "../_lib/data";

export const metadata: Metadata = { title: "Sales" };

export default function SalesPage() {
  return (
    <>
      <PageHeader title="Sales" subtitle="Pipeline, revenue and quota for the whole sales team" />
      <Suspense fallback={<PageSkeleton />}>
        <Sales />
      </Suspense>
    </>
  );
}

async function Sales() {
  const p = await getViewer();
  if (!canAccess(p, "crm")) notFound();
  const tgt = canAccess(p, "targets");

  const [k, series, stages, quota, activity] = await Promise.all([
    kpis(p),
    revenueSeries(p),
    pipelineByStage(p),
    tgt ? targetProgress(p) : null,
    recentActivity(p, 8),
  ]);
  const winRate = k.find((x) => x.key === "win_rate");
  const open = stages.filter((s) => s.stage !== "Closed won");
  const openValue = open.reduce((s, x) => s + x.amount, 0);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="@container grid min-w-0 content-start gap-5">
        <KpiStrip kpis={pick(k, ["revenue_mtd", "pipeline_value", "deals_won", "target_attainment"])} />
        <BarChartCard title={tgt ? "Revenue vs target" : "Revenue"} series={series} defaultRange="12m" />
        {quota && <TargetAttainmentCard rows={quota} />}
        <div className="grid gap-5 @2xl:grid-cols-2">
          <BreakdownCard
            title="Pipeline by stage"
            subtitle={`${open.reduce((s, x) => s + x.count, 0)} open deals`}
            headline={<p className="tabular text-[30px] font-medium leading-none tracking-[-0.03em]"><span className="mr-1 align-[0.4em] text-[0.42em] text-muted">AED</span>{compact(openValue)}</p>}
            items={stages.map((s) => ({ label: `${s.stage} (${s.count})`, value: s.amount, display: aed(s.amount, { compact: true }) }))}
          />
          {quota && (
            <ProgressList
              title="Quota tracker"
              subtitle="Q4 2026 by account manager"
              items={quota.map((q) => ({ id: q.ownerId, name: q.name, value: q.achieved, target: q.target }))}
            />
          )}
        </div>
      </div>
      <aside aria-label="Win rate and activity" className="grid min-w-0 content-start gap-5">
        {winRate && (
          <GaugeCard
            title="Win rate"
            subtitle="Closed deals, last 90 days"
            value={winRate.value}
            caption="of decided deals won"
            footnote={`${winRate.deltaPct && winRate.deltaPct > 0 ? "Up" : "Down"} ${Math.abs(winRate.deltaPct ?? 0).toFixed(1)}% on the previous 90 days.`}
          />
        )}
        <ActivityList title="Deal activity" items={activity} />
      </aside>
    </div>
  );
}
