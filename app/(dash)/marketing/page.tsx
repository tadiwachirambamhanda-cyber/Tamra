import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canAccess } from "@/lib/permissions";
import { campaigns, kpis } from "@/lib/data/queries";
import { BreakdownCard } from "@/components/BreakdownCard";
import { KpiStrip, PageHeader, PageSkeleton } from "@/components/PageParts";
import { CampaignTable, InsightCard, channelLabel } from "@/components/TamraCards";
import { aed, compact } from "@/components/format";
import { getViewer } from "../_lib/viewer";
import { pick } from "../_lib/data";

export const metadata: Metadata = { title: "Marketing" };

export default function MarketingPage() {
  return (
    <>
      <PageHeader title="Marketing" subtitle="Spend, leads and cost per lead across Google, Meta and LinkedIn" />
      <Suspense fallback={<PageSkeleton />}>
        <Marketing />
      </Suspense>
    </>
  );
}

const CHANNELS = ["google", "linkedin", "meta"] as const;

async function Marketing() {
  const p = await getViewer();
  if (!canAccess(p, "marketing")) notFound();
  const [k, rows] = await Promise.all([kpis(p), campaigns(p)]);

  const byChannel = CHANNELS.map((c) => {
    const r = rows.filter((x) => x.channel === c);
    const spend = r.reduce((s, x) => s + x.spend, 0);
    const leads = r.reduce((s, x) => s + x.leads, 0);
    const won = r.reduce((s, x) => s + x.dealsWon, 0);
    return { c, label: channelLabel(c), spend, leads, won, cpl: leads ? spend / leads : 0 };
  });
  const totalSpend = byChannel.reduce((s, x) => s + x.spend, 0);
  const totalLeads = byChannel.reduce((s, x) => s + x.leads, 0);
  const best = [...byChannel].sort((a, b) => b.won / Math.max(1, b.leads) - a.won / Math.max(1, a.leads))[0];
  const dead = rows.filter((r) => r.leads === 0);

  return (
    <div className="@container grid min-w-0 gap-5">
      <KpiStrip
        kpis={[
          ...pick(k, ["marketing_spend", "leads", "cost_per_lead"]),
          { key: "campaign_deals", label: "Deals from campaigns", value: rows.reduce((s, r) => s + r.dealsWon, 0), unit: "count" },
        ]}
      />
      <div className="grid gap-5 @3xl:grid-cols-2 @5xl:grid-cols-3">
        <BreakdownCard
          title="Spend by channel"
          subtitle="November to date"
          headline={<p className="tabular text-[30px] font-medium leading-none tracking-[-0.03em]"><span className="mr-1 align-[0.4em] text-[0.42em] text-muted">AED</span>{compact(totalSpend)}</p>}
          items={byChannel.map((x) => ({ label: x.label, value: x.spend }))}
        />
        <BreakdownCard
          title="Leads by channel"
          subtitle="November to date"
          headline={<p className="tabular text-[30px] font-medium leading-none tracking-[-0.03em]">{totalLeads}<span className="ml-1.5 text-[0.42em] tracking-normal text-muted">leads</span></p>}
          items={byChannel.map((x) => ({ label: x.label, value: x.leads, display: `${x.leads} · ${aed(Math.round(x.cpl))} per lead` }))}
        />
        <InsightCard
          title={`${best.label} converts best`}
          body={`${best.label} turns ${((best.won / Math.max(1, best.leads)) * 100).toFixed(1)}% of leads into deals.${dead.length ? ` ${dead.length} campaign${dead.length > 1 ? "s have" : " has"} spend but no leads yet: ${dead.map((d) => d.name).join(", ")}.` : ""}`}
        />
      </div>
      <CampaignTable rows={rows} />
    </div>
  );
}
