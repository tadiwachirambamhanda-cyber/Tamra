import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { kpis, recentActivity, stockAlerts } from "@/lib/data/queries";
import { GaugeCard } from "@/components/GaugeCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { InsightCard, StockAlertsList } from "@/components/TamraCards";
import { getViewer } from "../_lib/viewer";
import { pick } from "../_lib/data";

export const metadata: Metadata = { title: "Operations" };

export default function OperationsPage() {
  return (
    <>
      <PageHeader title="Operations" subtitle="Orders, delivery and stock across the Jebel Ali warehouse" />
      <Suspense fallback={<PageSkeleton />}>
        <Operations />
      </Suspense>
    </>
  );
}

async function Operations() {
  const p = await getViewer();
  if (!canAccess(p, "erp")) notFound();
  const [k, stock, activity] = await Promise.all([kpis(p), stockAlerts(p, 9), recentActivity(p, 8)]);
  const otd = k.find((x) => x.key === "on_time_delivery");
  const noPo = stock.filter((s) => !s.incomingQty);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="@container grid min-w-0 content-start gap-5">
        <KpiStrip kpis={pick(k, ["open_orders", "on_time_delivery", "stock_alerts", "inventory_value"])} />
        <div className="grid gap-5 @2xl:grid-cols-2">
          {otd && (
            <GaugeCard
              title="On-time delivery"
              subtitle="Orders delivered by promised date, 30 days"
              value={otd.value}
              caption="delivered on time"
              footnote="Based on deliveries promised in the past 30 days."
            />
          )}
          <InsightCard
            title={`${noPo.length} SKUs have no purchase order`}
            body={`${noPo.map((s) => s.name).join(", ")} are below reorder level with nothing incoming.`}
          />
        </div>
        <StockAlertsList items={stock} />
      </div>
      <aside aria-label="Activity" className="grid min-w-0 content-start gap-5">
        <ActivityList title="Orders and warehouse" items={activity} />
      </aside>
    </div>
  );
}
