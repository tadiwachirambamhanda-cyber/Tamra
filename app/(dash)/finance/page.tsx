import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { kpis, overdueInvoices, payroll, recentActivity } from "@/lib/data/queries";
import { BarChartCard } from "@/components/BarChartCard";
import { BulletCard } from "@/components/BulletCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { OverdueInvoicesCard, PayrollCard } from "@/components/TamraCards";
import { getViewer } from "../_lib/viewer";
import { pick, revenueSeries } from "../_lib/data";
import { dubaiDay, financeLede, overdueStandfirst, today } from "../_lib/lede";

export const metadata: Metadata = { title: "Finance" };

export default function FinancePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Finance />
    </Suspense>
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
  const t = dubaiDay(await today());
  const lede = financeLede(k, t);
  const collection = k.find((x) => x.key === "collection_rate");
  const money = activity.filter((a) => a.kind === "invoice" || a.kind === "payment");

  return (
    <>
      <PageHeader eyebrow="Finance" title={lede.title} standfirst={overdueStandfirst(overdue)} />
      <KpiStrip kpis={pick(k, ["receivables", "overdue_amount", "collection_rate", "cash_in_mtd"])} leadKey={lede.leadKey} />

      <div className="mt-6 grid gap-4 sm:gap-6">
        <OverdueInvoicesCard invoices={overdue} kpi={k.find((x) => x.key === "overdue_amount")} variant="full" />
        <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <BarChartCard
            title={canAccess(p, "targets") ? "Revenue against target" : "Revenue"}
            series={series}
            defaultRange="12m"
            currentMonth={t.monthShort}
            events={{ "12m": [{ label: "Mar", text: "Ramadan" }] }}
          />
          <div className="grid min-w-0 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-1">
            {collection && (
              <BulletCard
                title="Invoice collection rate"
                subtitle="Collected within terms, 30 days"
                value={collection.value}
                goal={90}
                caption="of invoiced value collected"
                deltaPct={collection.deltaPct}
                footnote="Based on invoices due in the past 30 days."
              />
            )}
            <ActivityList title="Invoices and payments" items={money} empty="No invoices or payments yet this week." />
          </div>
        </div>
        {payrollData && <PayrollCard data={payrollData} />}
      </div>
    </>
  );
}
