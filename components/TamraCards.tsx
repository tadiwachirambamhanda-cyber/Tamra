// Tamra-specific cards composed from the generic widgets.
import Link from "next/link";
import type { CampaignRow, OverdueInvoice, PayrollSummary, StockAlert, TargetProgress } from "@/lib/data/types";
import { SectionCard, Pill } from "./SectionCard";
import { StripedBar, toneFor } from "./ProgressList";
import { Icon } from "./Icon";
import { aed, compact, date, num } from "./format";

/** Replaces the reference's "My card": a lime card with the overdue total plus ageing tiles. */
export function OverdueInvoicesCard({ invoices, href }: { invoices: OverdueInvoice[]; href?: string }) {
  const total = invoices.reduce((s, i) => s + i.amountDue, 0);
  const oldest = invoices.reduce((m, i) => Math.max(m, i.daysOverdue), 0);
  const buckets = [
    { label: "1–30", test: (d: number) => d <= 30 },
    { label: "31–60", test: (d: number) => d > 30 && d <= 60 },
    { label: "61–90", test: (d: number) => d > 60 && d <= 90 },
    { label: "90+", test: (d: number) => d > 90 },
  ].map((b) => {
    const rows = invoices.filter((i) => b.test(i.daysOverdue));
    return { ...b, count: rows.length, amount: rows.reduce((s, i) => s + i.amountDue, 0) };
  });
  const severe = buckets[2].amount + buckets[3].amount;
  return (
    <SectionCard
      title="Overdue invoices"
      subtitle="Receivables past due date"
      action={href ? <Link href={href} className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-[12.5px] font-medium hover:bg-surface-2">View all<Icon name="arrowRight" size={14} /></Link> : undefined}
    >
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-y-3 -right-2 w-[40%] rounded-[20px] bg-sun-300 sm:-right-3" />
        <div className="stripes relative mr-6 rounded-[20px] bg-lime-500 p-4 text-ink sm:p-5">
          <div className="flex items-center justify-between text-[12px] font-medium">
            <span>Overdue total</span>
            <span className="rounded-full bg-ink/10 px-2 py-0.5">{invoices.length} invoices</span>
          </div>
          <p className="tabular mt-5 text-[30px] font-semibold leading-none tracking-[-0.03em]">
            <span className="mr-1 align-[0.4em] text-[0.42em] font-medium tracking-normal">AED</span>{compact(total)}
          </p>
          <div className="mt-5 flex items-end justify-between text-[12px]">
            <span>Oldest {oldest} days</span>
            <span>61+ days: {aed(severe, { compact: true })}</span>
          </div>
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-4 gap-2" aria-label="Overdue by age">
        {buckets.map((b) => (
          <li key={b.label} className="flex flex-col items-center gap-1.5 text-center">
            <span className={`grid size-12 place-items-center rounded-2xl border text-[15px] font-semibold ${b.label === "90+" && b.count ? "border-tang-400 bg-tang-300/40" : "border-line"}`}>
              {b.count}
            </span>
            <span className="text-[12px] text-ink-2">{b.label} days</span>
          </li>
        ))}
      </ul>
      <p className="mb-2 mt-5 text-[13px] font-medium">Largest balances</p>
      <ul className="flex flex-col gap-2.5">
        {[...invoices].sort((a, b) => b.amountDue - a.amountDue).slice(0, 3).map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="min-w-0">
              <span className="block truncate font-medium">{i.customerName}</span>
              <span className="text-[12px] text-muted">{i.id} · {i.daysOverdue} days late</span>
            </span>
            <span className="tabular shrink-0 font-medium">{aed(i.amountDue, { compact: true })}</span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

/** Big striped bar: the reference's "monthly spending limit" used for overall target attainment. */
export function TargetAttainmentCard({ rows }: { rows: TargetProgress[] }) {
  const achieved = rows.reduce((s, r) => s + r.achieved, 0);
  const target = rows.reduce((s, r) => s + r.target, 0);
  const ratio = target ? achieved / target : 0;
  return (
    <SectionCard
      title="Overall target attainment"
      subtitle={`Q4 2026 · ${rows.length} account managers`}
      action={<Pill tone={ratio >= 0.9 ? "good" : ratio >= 0.7 ? "warn" : "bad"}>{Math.round(ratio * 100)}%</Pill>}
    >
      <StripedBar value={achieved} target={target} tone={toneFor(ratio)} label={`Overall target attainment ${Math.round(ratio * 100)}%`} height="h-6" />
      <div className="tabular mt-2 flex justify-between text-[12.5px]">
        <span className="font-medium">{aed(achieved, { compact: true })}</span>
        <span className="text-muted">{aed(target, { compact: true })}</span>
      </div>
    </SectionCard>
  );
}

/** The reference's "quick tips" card, with the decorative block mosaic. */
export function InsightCard({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  const blocks = ["bg-lime-300", "bg-lime-500", "", "bg-sun-300", "bg-lime-400", "bg-tang-300", "bg-lime-500", "bg-lime-300", "bg-sun-400", "bg-lime-400", "bg-tang-400", "bg-lime-500"];
  return (
    <section className="relative min-w-0 overflow-hidden rounded-[28px] bg-surface p-5 shadow-card sm:p-6">
      <div className="relative z-10 max-w-[70%]">
        <h2 className="text-[17px] font-medium leading-tight">{title}</h2>
        <p className="mt-2 text-[13px] leading-snug text-ink-2">{body}</p>
        {href && (
          <Link href={href} className="mt-4 inline-flex items-center gap-1 text-[13.5px] font-medium hover:underline">
            {cta ?? "Read more"} <Icon name="arrowRight" size={14} />
          </Link>
        )}
      </div>
      <div aria-hidden="true" className="absolute right-5 top-1/2 grid w-[24%] max-w-[112px] -translate-y-1/2 grid-cols-3 auto-rows-[18px] gap-1.5 opacity-90 sm:auto-rows-[22px]">
        {blocks.map((b, i) => <span key={i} className={`stripes rounded-md ${b}`} />)}
      </div>
    </section>
  );
}

export function StockAlertsList({ items, title = "Stock alerts", href }: { items: StockAlert[]; title?: string; href?: string }) {
  return (
    <SectionCard
      title={title}
      subtitle="SKUs at or below reorder level"
      action={href ? <Link href={href} className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-[12.5px] font-medium hover:bg-surface-2">View all<Icon name="arrowRight" size={14} /></Link> : <Pill tone="bad">{items.length} SKUs</Pill>}
    >
      <ul className="flex flex-col gap-4">
        {items.map((s) => {
          const ratio = s.reorderLevel ? s.onHand / s.reorderLevel : 0;
          return (
            <li key={s.sku}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium">{s.name}</span>
                  <span className="text-[12px] text-muted">{s.sku}</span>
                </span>
                <span className="tabular shrink-0 text-[12.5px] font-medium">{num(s.onHand)}<span className="text-muted"> / {num(s.reorderLevel)}</span></span>
              </div>
              <div className="mt-1.5">
                <StripedBar value={s.onHand} target={s.reorderLevel} tone={ratio < 0.25 ? "tang" : "sun"} label={`${s.name}: ${s.onHand} on hand of reorder level ${s.reorderLevel}`} height="h-2" />
              </div>
              <p className="mt-1 text-[12px] text-muted">
                {s.incomingQty ? <>+{num(s.incomingQty)} incoming{s.incomingEta ? `, ETA ${date(s.incomingEta, false)}` : ""}</> : <span className="font-medium text-bad">No purchase order open</span>}
              </p>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}

export function OverdueTable({ invoices }: { invoices: OverdueInvoice[] }) {
  return (
    <SectionCard title="Overdue invoice list" subtitle="Sorted by days overdue">
      <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <thead className="text-[12px] text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pr-3 font-normal">Invoice</th>
              <th scope="col" className="py-2 pr-3 font-normal">Customer</th>
              <th scope="col" className="py-2 pr-3 font-normal">Due</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Days late</th>
              <th scope="col" className="py-2 text-right font-normal">Amount due</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id} className="border-b border-line last:border-0">
                <td className="py-2.5 pr-3 font-medium">{i.id}</td>
                <td className="py-2.5 pr-3">{i.customerName}</td>
                <td className="py-2.5 pr-3 text-ink-2">{date(i.dueDate)}</td>
                <td className="py-2.5 pr-3 text-right">
                  <Pill tone={i.daysOverdue > 60 ? "bad" : i.daysOverdue > 30 ? "warn" : "neutral"}>{i.daysOverdue}</Pill>
                </td>
                <td className="tabular py-2.5 text-right font-medium">{aed(i.amountDue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

const CHANNEL_LABEL = { google: "Google Ads", meta: "Meta", linkedin: "LinkedIn" } as const;
const CHANNEL_DOT = { google: "bg-tang-400", linkedin: "bg-sun-400", meta: "bg-lime-300" } as const; // same order/colours as the channel breakdowns
export function channelLabel(c: CampaignRow["channel"]) { return CHANNEL_LABEL[c]; }

export function CampaignTable({ rows }: { rows: CampaignRow[] }) {
  return (
    <SectionCard title="Campaigns" subtitle="November to date">
      <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        <table className="w-full min-w-[620px] text-left text-[13px]">
          <thead className="text-[12px] text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pr-3 font-normal">Campaign</th>
              <th scope="col" className="py-2 pr-3 font-normal">Channel</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Spend</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Leads</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">Cost per lead</th>
              <th scope="col" className="py-2 text-right font-normal">Deals won</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-line last:border-0">
                <td className="py-2.5 pr-3 font-medium">{c.name}</td>
                <td className="py-2.5 pr-3"><span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className={`size-2.5 rounded-[3px] ${CHANNEL_DOT[c.channel]}`} />{CHANNEL_LABEL[c.channel]}</span></td>
                <td className="tabular py-2.5 pr-3 text-right">{aed(c.spend)}</td>
                <td className="tabular py-2.5 pr-3 text-right">{num(c.leads)}</td>
                <td className="tabular py-2.5 pr-3 text-right">{c.costPerLead === null ? <span className="text-bad">No leads</span> : aed(c.costPerLead)}</td>
                <td className="tabular py-2.5 text-right">{c.dealsWon}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

export function PayrollCard({ data }: { data: PayrollSummary }) {
  return (
    <SectionCard
      title="Payroll"
      subtitle="Restricted: CEO and CFO only"
      action={<span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[12px] font-medium text-white"><Icon name="lock" size={12} />Confidential</span>}
    >
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-[13px] text-muted">Monthly payroll</p>
          <p className="tabular mt-1 text-[28px] font-medium leading-none tracking-[-0.03em]"><span className="mr-1 align-[0.35em] text-[0.45em] text-muted">AED</span>{compact(data.monthlyTotal)}</p>
        </div>
        <div>
          <p className="text-[13px] text-muted">Headcount</p>
          <p className="tabular mt-1 text-[28px] font-medium leading-none tracking-[-0.03em]">{data.headcount}</p>
        </div>
      </div>
      <p className="mt-4 text-[12.5px] text-muted">Average cost per employee {aed(Math.round(data.monthlyTotal / Math.max(1, data.headcount)))} a month.</p>
    </SectionCard>
  );
}

export function NoAccess({ area }: { area: string }) {
  return (
    <SectionCard title="Not available">
      <p className="text-[14px] text-ink-2">Your role does not include {area} data. Ask an administrator if you need it.</p>
    </SectionCard>
  );
}
