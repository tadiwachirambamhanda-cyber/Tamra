import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { canAccess } from "@/lib/permissions";
import {
  campaigns, kpis, overdueInvoices, payroll, recentActivity, stockAlerts, targetProgress,
} from "@/lib/data/queries";
import { BarChartCard } from "@/components/BarChartCard";
import { BulletRate } from "@/components/BulletCard";
import { QuotaTable } from "@/components/ProgressList";
import { BreakdownBars } from "@/components/BreakdownCard";
import { ActivityList } from "@/components/ActivityList";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { SectionCard } from "@/components/SectionCard";
import { Aed } from "@/components/KpiCard";
import { CHANNELS, OverdueInvoicesCard, PayrollCard, StockTable, channelLabel } from "@/components/TamraCards";
import { compact } from "@/components/format";
import { getViewer } from "./_lib/viewer";
import { pick, revenueSeries } from "./_lib/data";
import { dubaiDay, homeLede, overdueStandfirst, quarter, quotaStandfirst, stockStandfirst, today } from "./_lib/lede";

export const metadata: Metadata = { title: { absolute: "Tamra Briefing" } };

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Home />
    </Suspense>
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
  const t = dubaiDay(await today());

  const lede = homeLede(k, series?.["12m"], t);
  const deadCampaigns = camp?.filter((c) => c.leads === 0 && c.spend > 0).length ?? 0;
  const standfirst =
    overdueStandfirst(overdue) ??
    stockStandfirst(stock) ??
    quotaStandfirst(quota, t) ??
    (deadCampaigns ? `${deadCampaigns} campaign${deadCampaigns === 1 ? " has" : "s have"} spend but no leads yet.` : undefined);

  // One headline per department, in a fixed order.
  const headlines = pick(k, ["revenue_mtd", "target_attainment", "receivables", "leads", "open_orders", "marketing_spend", "on_time_delivery"]).slice(0, 4);
  const shown = new Set(headlines.map((x) => x.key));
  const aside = pick(k, ["pipeline_value", "cash_in_mtd"]).filter((x) => !shown.has(x.key));
  const overdueKpi = k.find((x) => x.key === "overdue_amount");
  const collection = k.find((x) => x.key === "collection_rate");

  const byChannel = camp
    ? CHANNELS.map((c) => ({ label: channelLabel(c), value: camp.filter((r) => r.channel === c).reduce((s, r) => s + r.spend, 0) }))
    : null;
  const spend = byChannel?.reduce((s, c) => s + c.value, 0) ?? 0;

  const quadrants: { key: string; title: string; href: string; link: string; body: ReactNode }[] = [];
  if (quota?.length) {
    quadrants.push({
      key: "sales", title: "Sales quota", href: "/sales", link: "Open sales",
      body: (
        <>
          <p className="mb-3 text-secondary text-muted">{quarter(t).name}, ranked by attainment</p>
          <QuotaTable items={quota.slice(0, 4).map((q) => ({ id: q.ownerId, name: q.name, value: q.achieved, target: q.target }))} caption="Quota attainment, top four account managers" compactRows />
        </>
      ),
    });
  }
  if (byChannel) {
    quadrants.push({
      key: "marketing", title: "Marketing spend", href: "/marketing", link: "Open marketing",
      body: (
        <>
          <p className="num mb-1 text-fig-sm"><Aed />{compact(spend)}</p>
          <p className="mb-4 text-secondary text-muted">By channel, {t.monthLong} to date</p>
          <BreakdownBars items={byChannel.map((c) => ({ ...c, display: compact(c.value) }))} colour="series" caption="Marketing spend by channel" valueHeader="Spend (AED)" size="sm" />
        </>
      ),
    });
  }
  if (collection) {
    quadrants.push({
      key: "finance", title: "Invoice collection", href: "/finance", link: "Open finance",
      body: <BulletRate label="Invoice collection rate" value={collection.value} goal={90} caption="of invoiced value collected within terms, 30 days" deltaPct={collection.deltaPct} />,
    });
  }
  if (stock) {
    quadrants.push({
      key: "operations", title: "Stock alerts", href: "/operations", link: "Open operations",
      body: stock.length ? <StockTable items={stock} compactRows /> : <p className="text-secondary text-muted">Every SKU is above its reorder level.</p>,
    });
  }

  const hasChart = !!series;
  const side = [overdue ? "cash" : null, activity.length ? "latest" : null].filter(Boolean);
  const loneSide = side.length === 1 ? "md:col-span-2 xl:col-span-1" : "";

  return (
    <>
      <PageHeader title={lede.title} standfirst={standfirst} />
      <KpiStrip kpis={headlines} label="Department headlines" leadKey={lede.leadKey} />

      <div className={`mt-6 grid items-start gap-4 sm:gap-6 md:grid-cols-2 ${side.length ? "xl:grid-cols-[minmax(0,1fr)_340px]" : "xl:grid-cols-1"}`}>
        {hasChart && (
          <div className="order-1 min-w-0 md:col-span-2 xl:order-none xl:col-span-1">
            <BarChartCard
              title={tgt ? "Revenue against target" : "Revenue"}
              series={series}
              defaultRange="12m"
              aside={aside}
              currentMonth={t.monthShort}
              events={{ "12m": [{ label: "Mar", text: "Ramadan" }] }}
            />
          </div>
        )}

        {overdue && (
          <div className={`order-3 min-w-0 xl:order-none ${loneSide}`}>
            <OverdueInvoicesCard invoices={overdue} kpi={overdueKpi} href="/finance" />
          </div>
        )}

        {quadrants.length > 0 && (
          <div className="order-2 min-w-0 md:col-span-2 xl:order-none xl:col-span-1">
            <SectionCard title="Departments" subtitle="One view per department you can read" className="@container">
              <div className="-mx-5 grid border-t border-line sm:-mx-7 @2xl:grid-cols-2">
                {quadrants.map((q, i) => (
                  <section
                    key={q.key}
                    aria-labelledby={`dept-${q.key}`}
                    className={[
                      "min-w-0 border-b border-line px-5 py-6 sm:px-7",
                      i % 2 === 1 ? "@2xl:border-l" : "",
                      quadrants.length % 2 === 1 && i === quadrants.length - 1 ? "@2xl:col-span-2" : "",
                      // The last row has no bottom rule: the sheet edge closes it.
                      i >= quadrants.length - (quadrants.length % 2 === 0 ? 2 : 1) ? "@2xl:border-b-0" : "",
                      i === quadrants.length - 1 ? "border-b-0" : "",
                    ].join(" ")}
                  >
                    <div className="mb-4 flex items-baseline justify-between gap-3">
                      <h3 id={`dept-${q.key}`} className="font-serif text-[17px] font-semibold">{q.title}</h3>
                      <Link href={q.href} className="link text-secondary">{q.link}</Link>
                    </div>
                    {q.body}
                  </section>
                ))}
              </div>
              <div className="-mb-5 sm:-mb-7" />
            </SectionCard>
          </div>
        )}

        {activity.length > 0 && (
          <div className={`order-4 min-w-0 xl:order-none ${loneSide}`}>
            <ActivityList items={activity} subtitle="Invoices, payments, orders and deals" />
          </div>
        )}

        {payrollData && (
          <div className="order-5 min-w-0 md:col-span-2 xl:order-none xl:col-span-1">
            <PayrollCard data={payrollData} />
          </div>
        )}
      </div>
    </>
  );
}
