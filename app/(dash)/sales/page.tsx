import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { kpis, pipelineByStage, recentActivity, targetProgress } from "@/lib/data/queries";
import { BarChartCard } from "@/components/BarChartCard";
import { BreakdownCard } from "@/components/BreakdownCard";
import { ProgressList } from "@/components/ProgressList";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { TargetAttainmentCard } from "@/components/TamraCards";
import { Aed } from "@/components/KpiCard";
import { aed, compact } from "@/components/format";
import { getViewer } from "../_lib/viewer";
import { pick, revenueSeries } from "../_lib/data";
import { dubaiDay, quarter, quotaStandfirst, salesLede, today } from "../_lib/lede";

export const metadata: Metadata = { title: "Sales" };

export default function SalesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Sales />
    </Suspense>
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
  const t = dubaiDay(await today());
  const q = quarter(t);
  const lede = salesLede(quota, k, t);
  const open = stages.filter((s) => s.stage !== "Closed won");
  const openValue = open.reduce((s, x) => s + x.amount, 0);
  const openCount = open.reduce((s, x) => s + x.count, 0);
  const deals = activity.filter((a) => a.kind === "deal");
  const largest = [...open].sort((a, b) => b.amount - a.amount)[0];
  const standfirst = largest
    ? `The open pipeline holds ${aed(openValue, { compact: true })} across ${openCount} deals. ${largest.stage} is the largest stage, at ${aed(largest.amount, { compact: true })}.`
    : quotaStandfirst(quota, t);

  return (
    <>
      <PageHeader eyebrow="Sales" title={lede.title} standfirst={standfirst} />
      <KpiStrip kpis={pick(k, ["revenue_mtd", "pipeline_value", "deals_won", "win_rate"])} leadKey={lede.leadKey} />

      <div className="mt-6 grid items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-4 sm:gap-6">
          <BarChartCard
            title={tgt ? "Revenue against target" : "Revenue"}
            series={series}
            defaultRange="12m"
            currentMonth={t.monthShort}
            events={{ "12m": [{ label: "Mar", text: "Ramadan" }] }}
          />
          {quota && (
            <ProgressList
              title="Quota by account manager"
              subtitle={`${q.name}, ranked by attainment. The tick marks each target.`}
              items={quota.map((r) => ({ id: r.ownerId, name: r.name, value: r.achieved, target: r.target }))}
            />
          )}
        </div>
        <div className="grid min-w-0 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-1">
          <BreakdownCard
            title="Pipeline by stage"
            subtitle={`${openCount} open deals, earliest stage first`}
            headline={<p className="num text-fig-sm"><Aed />{compact(openValue)}</p>}
            colour="ramp"
            valueHeader="Value (AED)"
            items={open.map((s) => ({ label: s.stage, note: `${s.count} deals`, value: s.amount, display: compact(s.amount) }))}
          />
          {quota && <TargetAttainmentCard rows={quota} period={q.name} />}
          <ActivityList title="Latest deals" items={deals.length ? deals : activity} empty="No deal activity yet." />
        </div>
      </div>
    </>
  );
}
