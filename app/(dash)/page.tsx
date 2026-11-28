import { Suspense } from "react";
import { canAccess } from "@/lib/permissions";
import {
  campaigns, kpis, overdueInvoices, payroll, recentActivity, stockAlerts, targetProgress,
} from "@/lib/data/queries";
import { BarChartCard } from "@/components/BarChartCard";
import { KpiCard, LOWER_IS_BETTER } from "@/components/KpiCard";
import { GaugeCard } from "@/components/GaugeCard";
import { ProgressList } from "@/components/ProgressList";
import { BreakdownCard } from "@/components/BreakdownCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import {
  InsightCard, OverdueInvoicesCard, PayrollCard, StockAlertsList, TargetAttainmentCard, channelLabel,
} from "@/components/TamraCards";
import { aed, compact } from "@/components/format";
import { getViewer } from "./_lib/viewer";
import { pick, revenueSeries } from "./_lib/data";

export default function HomePage() {
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Every department at a glance · data to 26 Nov 2026" />
      <Suspense fallback={<PageSkeleton />}>
        <Home />
      </Suspense>
    </>
  );
}

async function Home() {
  const p = await getViewer();
  const crm = canAccess(p, "crm");
  const fin = canAccess(p, "finance");
  const tgt = canAccess(p, "targets");
  const mkt = canAccess(p, "marketing");
  const erp = canAccess(p, "erp");
  const pay = canAccess(p, "payroll");

  const [k, series, quota, overdue, camp, stock, activity, payrollData] = await Promise.all([
    kpis(p),
    crm || fin ? revenueSeries(p) : null,
    tgt ? targetProgress(p) : null,
    fin ? overdueInvoices(p, 10) : null,
    mkt ? campaigns(p) : null,
    erp ? stockAlerts(p, 4) : null,
    recentActivity(p, 8),
    pay ? payroll(p) : null,
  ]);

  // One headline per department, in a fixed order.
  const headlines = pick(k, ["revenue_mtd", "target_attainment", "receivables", "leads", "open_orders", "marketing_spend", "on_time_delivery"]).slice(0, 4);
  const shown = new Set(headlines.map((x) => x.key));
  const aside = pick(k, ["pipeline_value", "cash_in_mtd", "marketing_spend", "deals_won", "collection_rate", "inventory_value"])
    .filter((x) => !shown.has(x.key))
    .slice(0, 3);
  const collection = k.find((x) => x.key === "collection_rate");

  const byChannel = camp
    ? (["google", "linkedin", "meta"] as const).map((c) => ({
        label: channelLabel(c),
        value: camp.filter((r) => r.channel === c).reduce((s, r) => s + r.spend, 0),
      }))
    : null;
  const spend = byChannel?.reduce((s, c) => s + c.value, 0) ?? 0;

  const hasRight = !!overdue || activity.length > 0;
  const insight = overdue
    ? { title: "Chase the 60+ day invoices first", body: `Two customers account for ${aed(overdue.slice(0, 2).reduce((s, i) => s + i.amountDue, 0), { compact: true })} of overdue cash. A call this week lifts the collection rate fastest.`, href: "/finance", cta: "Open finance" }
    : erp
      ? { title: "Reorder before the January rush", body: "Fit-out projects peak after the new year. Raise purchase orders for the SKUs below reorder level now.", href: "/operations", cta: "Open operations" }
      : crm
        ? { title: "Back the managers behind quota", body: `${quota?.filter((q) => q.achieved / q.target < 0.7).length ?? 0} account managers are under 70% of their Q4 quota with five weeks left. Pair them on the largest proposals.`, href: "/sales", cta: "Open sales" }
        : { title: "LinkedIn brings the bigger deals", body: "LinkedIn leads cost more but close at the highest rate. Shift budget from campaigns with no leads.", href: "/marketing", cta: "Open marketing" };

  return (
    <div className={`grid gap-5 ${hasRight ? "xl:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
      <div className="@container grid min-w-0 content-start gap-5">
        <KpiStrip kpis={headlines} label="Department headlines" />

        {series && (
          <BarChartCard
            title={tgt ? "Revenue vs target" : "Revenue"}
            series={series}
            defaultRange="7d"
            aside={aside.length ? aside.map((x) => <KpiCard key={x.key} kpi={x} bare lowerIsBetter={LOWER_IS_BETTER.has(x.key)} />) : undefined}
          />
        )}

        <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          {quota ? <TargetAttainmentCard rows={quota} /> : null}
          <InsightCard {...insight} />
        </div>

        <div className="grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {byChannel && (
            <BreakdownCard
              title="Marketing spend"
              subtitle="By channel, November"
              headline={<p className="tabular text-[30px] font-medium leading-none tracking-[-0.03em]"><span className="mr-1 align-[0.4em] text-[0.42em] text-muted">AED</span>{compact(spend)}</p>}
              items={byChannel}
            />
          )}
          {collection && (
            <GaugeCard
              title="Invoice collection rate"
              subtitle="Collected within terms, 30 days"
              value={collection.value}
              caption="of invoiced value collected"
              footnote="Based on invoices due in the past 30 days."
            />
          )}
          {quota && (
            <ProgressList
              title="Quota tracker"
              subtitle="Q4 2026 by account manager"
              items={quota.slice(0, 4).map((q) => ({ id: q.ownerId, name: q.name, value: q.achieved, target: q.target }))}
            />
          )}
          {stock && <StockAlertsList items={stock} href="/operations" />}
          {payrollData && <PayrollCard data={payrollData} />}
        </div>
      </div>

      {hasRight && (
        <aside aria-label="Receivables and activity" className="grid min-w-0 content-start gap-5">
          {overdue && <OverdueInvoicesCard invoices={overdue} href="/finance" />}
          <ActivityList items={activity} subtitle="Invoices, payments, orders and deals" />
        </aside>
      )}
    </div>
  );
}
