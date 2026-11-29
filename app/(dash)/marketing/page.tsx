import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { campaigns, kpis } from "@/lib/data/queries";
import { BreakdownBars } from "@/components/BreakdownCard";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { SectionCard } from "@/components/SectionCard";
import { Aed } from "@/components/KpiCard";
import { CHANNELS, CampaignTable, channelLabel } from "@/components/TamraCards";
import { compact, num } from "@/components/format";
import { getViewer } from "../_lib/viewer";
import { pick } from "../_lib/data";
import { dubaiDay, marketingLede, today } from "../_lib/lede";

export const metadata: Metadata = { title: "Marketing" };

export default function MarketingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Marketing />
    </Suspense>
  );
}

async function Marketing() {
  const p = await getViewer();
  if (!canAccess(p, "marketing")) notFound();
  const [k, rows] = await Promise.all([kpis(p), campaigns(p)]);
  const t = dubaiDay(await today());
  const lede = marketingLede(rows, channelLabel, k, t);

  const byChannel = CHANNELS.map((c) => {
    const r = rows.filter((x) => x.channel === c);
    const spend = r.reduce((s, x) => s + x.spend, 0);
    const leads = r.reduce((s, x) => s + x.leads, 0);
    const won = r.reduce((s, x) => s + x.dealsWon, 0);
    return { c, label: channelLabel(c), spend, leads, won };
  });
  const totalSpend = byChannel.reduce((s, x) => s + x.spend, 0);
  const totalLeads = byChannel.reduce((s, x) => s + x.leads, 0);
  const totalWon = rows.reduce((s, r) => s + r.dealsWon, 0);

  return (
    <>
      <PageHeader eyebrow="Marketing" title={lede.title} standfirst={lede.standfirst} />
      <KpiStrip
        kpis={[
          ...pick(k, ["marketing_spend", "leads", "cost_per_lead"]),
          { key: "campaign_deals", label: "Deals won from campaigns", value: totalWon, unit: "count" },
        ]}
        leadKey={lede.leadKey}
      />

      <div className="mt-6 grid gap-4 sm:gap-6">
        <SectionCard title="Spend and leads by channel" subtitle={`${t.monthLong} to date. Same channel, same colour, same order.`} className="@container">
          <div className="grid gap-8 @2xl:grid-cols-3 @2xl:gap-0">
            <div className="min-w-0 @2xl:pr-7">
              <h3 className="text-secondary text-muted">Spend</h3>
              <p className="num mb-4 mt-1 text-fig-sm"><Aed />{compact(totalSpend)}</p>
              <BreakdownBars colour="series" caption="Spend by channel" valueHeader="Spend (AED)" items={byChannel.map((x) => ({ label: x.label, value: x.spend, display: compact(x.spend) }))} />
            </div>
            <div className="min-w-0 border-t border-line pt-6 @2xl:border-l @2xl:border-t-0 @2xl:px-7 @2xl:pt-0">
              <h3 className="text-secondary text-muted">Leads</h3>
              <p className="num mb-4 mt-1 text-fig-sm">{num(totalLeads)}</p>
              <BreakdownBars colour="series" caption="Leads by channel" valueHeader="Leads" items={byChannel.map((x) => ({ label: x.label, value: x.leads, display: num(x.leads) }))} />
            </div>
            <div className="min-w-0 border-t border-line pt-6 @2xl:border-l @2xl:border-t-0 @2xl:pl-7 @2xl:pt-0">
              <h3 className="text-secondary text-muted">Deals won</h3>
              <p className="num mb-4 mt-1 text-fig-sm">{num(totalWon)}</p>
              <BreakdownBars colour="series" caption="Deals won by channel" valueHeader="Deals" items={byChannel.map((x) => ({ label: x.label, value: x.won, display: num(x.won) }))} />
            </div>
          </div>
        </SectionCard>
        <CampaignTable rows={rows} />
      </div>
    </>
  );
}
