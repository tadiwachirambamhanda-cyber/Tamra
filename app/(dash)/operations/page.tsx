import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { kpis, recentActivity, stockAlerts } from "@/lib/data/queries";
import { BulletCard } from "@/components/BulletCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { StockAlertsList } from "@/components/TamraCards";
import { getViewer } from "../_lib/viewer";
import { pick } from "../_lib/data";
import { dubaiDay, operationsLede, today } from "../_lib/lede";

export const metadata: Metadata = { title: "Operations" };

export default function OperationsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Operations />
    </Suspense>
  );
}

async function Operations() {
  const p = await getViewer();
  if (!canAccess(p, "erp")) notFound();
  const [k, stock, activity] = await Promise.all([kpis(p), stockAlerts(p, 9), recentActivity(p, 8)]);
  const t = dubaiDay(await today());
  const lede = operationsLede(k, stock, t);
  const otd = k.find((x) => x.key === "on_time_delivery");

  return (
    <>
      <PageHeader eyebrow="Operations" title={lede.title} standfirst={lede.standfirst} />
      <KpiStrip kpis={pick(k, ["open_orders", "on_time_delivery", "stock_alerts", "inventory_value"])} leadKey={lede.leadKey} />

      <div className="mt-6 grid items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <StockAlertsList items={stock} />
        <div className="grid min-w-0 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-1">
          {otd && (
            <BulletCard
              title="On-time delivery"
              subtitle="Orders delivered by the promised date, 30 days"
              value={otd.value}
              caption="delivered on time"
              deltaPct={otd.deltaPct}
              footnote="Based on deliveries promised in the past 30 days."
            />
          )}
          <ActivityList title="Orders and warehouse" items={activity} />
        </div>
      </div>
    </>
  );
}
