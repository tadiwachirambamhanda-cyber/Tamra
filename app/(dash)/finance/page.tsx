import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { kpis, overdueInvoices, payroll, recentActivity } from "@/lib/data/queries";
import { BarChartCard } from "@/components/BarChartCard";
import { GaugeCard } from "@/components/GaugeCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiCard } from "@/components/KpiCard";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { OverdueInvoicesCard, OverdueTable, PayrollCard } from "@/components/TamraCards";
import { getViewer } from "../_lib/viewer";
import { pick, revenueSeries } from "../_lib/data";

export const metadata: Metadata = { title: "Finance" };

export default function FinancePage() {
  return (
    <>
      <PageHeader title="Finance" subtitle="Revenue, receivables and collections" />
      <Suspense fallback={<PageSkeleton />}>
        <Finance />
      </Suspense>
    </>
  );
}

async function Finance() {
  const p = await getViewer();
  if (!canAccess(p, "finance")) notFound();
  // Payroll: CEO and CFO only. Never queried for anyone else.
  const showPayroll = canAccess(p, "payroll");

  const [k, series, overdue, activity, payrollData] = await Promise.all([
    kpis(p),
    revenueSeries(p),
    overdueInvoices(p, 10),
    recentActivity(p, 12),
    showPayroll ? payroll(p) : null,
  ]);
  const collection = k.find((x) => x.key === "collection_rate");
  const cash = k.find((x) => x.key === "cash_in_mtd");
  const money = activity.filter((a) => a.kind === "invoice" || a.kind === "payment");

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="@container grid min-w-0 content-start gap-5">
        <KpiStrip kpis={pick(k, ["revenue_mtd", "receivables", "overdue_amount", "cash_in_mtd"])} />
        <BarChartCard title="Revenue" series={series} defaultRange="12m" />
        <div className="grid items-start gap-5 @2xl:grid-cols-2">
          {collection && (
            <GaugeCard
              title="Invoice collection rate"
              subtitle="Collected within terms, 30 days"
              value={collection.value}
              caption="of invoiced value collected"
              headline={cash ? <KpiCard kpi={cash} bare /> : undefined}
              footnote="Based on invoices due in the past 30 days."
            />
          )}
          {payrollData && <PayrollCard data={payrollData} />}
        </div>
        <OverdueTable invoices={overdue} />
      </div>
      <aside aria-label="Overdue and activity" className="grid min-w-0 content-start gap-5">
        <OverdueInvoicesCard invoices={overdue} />
        <ActivityList title="Invoices and payments" items={money} />
      </aside>
    </div>
  );
}
