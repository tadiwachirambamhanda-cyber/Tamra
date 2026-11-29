// Tamra-specific sheets composed from the generic parts.
import type { CampaignRow, Kpi, OverdueInvoice, PayrollSummary, StockAlert, TargetProgress } from "@/lib/data/types";
import { SectionCard, SheetLink } from "./SectionCard";
import { BulletBar } from "./ProgressList";
import { ChartFrame } from "./ChartFrame";
import { tableCls } from "./table";
import { Aed, Delta } from "./KpiCard";
import { Icon } from "./Icon";
import { aed, compact, date, num } from "./format";
import { OverdueTable } from "./OverdueTable";

export { OverdueTable };

const BUCKETS = [
  { label: "1–30 days", short: "1–30 d", test: (d: number) => d <= 30, colour: "var(--age-1)" },
  { label: "31–60 days", short: "31–60 d", test: (d: number) => d > 30 && d <= 60, colour: "var(--age-2)" },
  { label: "61–90 days", short: "61–90 d", test: (d: number) => d > 60 && d <= 90, colour: "var(--age-3)" },
  { label: "More than 90 days", short: "90+ d", test: (d: number) => d > 90, colour: "var(--age-4)" },
];

/** Ageing bar on the ordinal cobalt ramp (older = stronger), with a keyed list and a table view. */
export function AgeingBar({ invoices }: { invoices: OverdueInvoice[] }) {
  const buckets = BUCKETS.map((b) => {
    const rows = invoices.filter((i) => b.test(i.daysOverdue));
    return { ...b, count: rows.length, amount: rows.reduce((s, i) => s + i.amountDue, 0) };
  });
  const chart = (
    <>
      <div className="flex h-7 w-full gap-[2px]">
        {buckets.filter((b) => b.amount > 0).map((b) => (
          <div key={b.label} className="h-full first:rounded-l-[4px] last:rounded-r-[4px]" style={{ flexGrow: b.amount, flexBasis: 0, background: b.colour }} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {buckets.map((b) => (
          <li key={b.label} className="min-w-0">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-meta text-muted">
              <span className="size-2 shrink-0 rounded-[2px]" style={{ background: b.colour }} />
              {b.short}
            </span>
            <span className="num mt-0.5 block text-body text-ink">{compact(b.amount)}</span>
          </li>
        ))}
      </ul>
    </>
  );
  const table = (
    <table className={tableCls.table}>
      <caption className="sr-only">Overdue invoices by age</caption>
      <thead>
        <tr>
          <th scope="col" className={tableCls.th}>Age</th>
          <th scope="col" className={`${tableCls.th} text-right`}>Invoices</th>
          <th scope="col" className={`${tableCls.th} text-right`}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {buckets.map((b) => (
          <tr key={b.label}>
            <th scope="row" className={`${tableCls.td} font-normal`}>{b.label}</th>
            <td className={`${tableCls.td} ${tableCls.num}`}>{b.count}</td>
            <td className={`${tableCls.td} ${tableCls.num}`}>{aed(b.amount, { compact: true })}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return <ChartFrame chart={chart} table={table} />;
}

/**
 * Cash at risk: serif total and delta, ageing bar, then either the three largest balances
 * (`variant="summary"`) or the full sortable overdue table (`variant="full"`).
 */
export function OverdueInvoicesCard({
  invoices,
  kpi,
  href,
  variant = "summary",
}: {
  invoices: OverdueInvoice[];
  /** The overdue_amount KPI, for the delta. */
  kpi?: Kpi;
  href?: string;
  variant?: "summary" | "full";
}) {
  const sum = invoices.reduce((s, i) => s + i.amountDue, 0);
  const total = kpi?.value ?? sum;
  const complete = Math.abs(total - sum) < 1;
  const largest = [...invoices].sort((a, b) => b.amountDue - a.amountDue).slice(0, 3);
  const full = variant === "full";
  const head = (
    <div>
      <p className="num text-[34px] leading-[1.05] tracking-[-0.02em] sm:text-fig-md"><Aed />{compact(total)}</p>
      {kpi?.deltaPct !== undefined ? (
        <Delta value={kpi.deltaPct} lowerIsBetter hint={`on last month${complete && invoices.length ? `, ${invoices.length} invoices` : ""}`} className="mt-2" />
      ) : (
        invoices.length > 0 && <p className="mt-2 text-secondary text-muted">{invoices.length} invoices past due</p>
      )}
    </div>
  );
  return (
    <SectionCard
      title="Cash at risk"
      subtitle="Overdue invoices by age"
      className={full ? "@container" : ""}
    >
      {invoices.length === 0 ? (
        <p className="text-secondary text-muted">No invoices are past due.</p>
      ) : full ? (
        <div className="grid gap-8 @3xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
          <div className="grid content-start gap-6">
            {head}
            <AgeingBar invoices={invoices} />
          </div>
          <OverdueTable invoices={invoices} caption="Overdue invoices" />
        </div>
      ) : (
        <>
          {head}
          <div className="mt-6"><AgeingBar invoices={invoices} /></div>
          <table className={`${tableCls.table} mt-6`}>
            <caption className="sr-only">Largest overdue balances</caption>
            <thead>
              <tr>
                <th scope="col" className={tableCls.th}>Largest balances</th>
                <th scope="col" className={`${tableCls.th} text-right`}>AED</th>
              </tr>
            </thead>
            <tbody>
              {largest.map((i) => (
                <tr key={i.id}>
                  <th scope="row" className={`${tableCls.td} font-normal`}>
                    <span className="block text-body text-ink">{i.customerName}</span>
                    <span className="block text-meta text-muted">{i.daysOverdue} days late</span>
                  </th>
                  <td className={`${tableCls.td} ${tableCls.num}`}>{compact(i.amountDue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {href && <p className="mt-4"><SheetLink href={href}>See all overdue invoices</SheetLink></p>}
        </>
      )}
    </SectionCard>
  );
}

/** Overall attainment: one bullet bar, "AED 10.5M of 13.0M", serif %. */
export function TargetAttainmentCard({ rows, period = "Q4 2026" }: { rows: TargetProgress[]; period?: string }) {
  const achieved = rows.reduce((s, r) => s + r.achieved, 0);
  const target = rows.reduce((s, r) => s + r.target, 0);
  const ratio = target ? achieved / target : 0;
  return (
    <SectionCard title="Target attainment" subtitle={`${period}, ${rows.length} account managers`}>
      <div className="flex items-end justify-between gap-4">
        <p className="num text-fig-sm">{Math.round(ratio * 100)}%</p>
        <p className="pb-1 text-secondary text-muted">
          <span className="num text-body text-ink">{aed(achieved, { compact: true })}</span> of {aed(target, { compact: true })}
        </p>
      </div>
      <BulletBar className="mt-3" value={achieved} goal={target} label={`Overall target attainment ${Math.round(ratio * 100)}%`} height={10} />
    </SectionCard>
  );
}

/** Stock alerts: on-hand bullet against the reorder tick, incoming and ETA. */
export function StockTable({ items, compactRows }: { items: StockAlert[]; compactRows?: boolean }) {
  return (
    <table className={tableCls.table}>
      <caption className="sr-only">SKUs at or below reorder level</caption>
      <thead>
        <tr>
          <th scope="col" className={tableCls.th}>Item</th>
          <th scope="col" className={`${tableCls.th} w-[30%] ${compactRows ? "hidden" : "hidden md:table-cell"}`}>On hand against reorder level</th>
          <th scope="col" className={`${tableCls.th} text-right`}>On hand</th>
          {!compactRows && <th scope="col" className={`${tableCls.th} hidden text-right sm:table-cell`}>Incoming</th>}
        </tr>
      </thead>
      <tbody>
        {items.map((s) => (
          <tr key={s.sku}>
            <th scope="row" className={`${tableCls.td} font-normal`}>
              <span className="block text-body leading-snug text-ink">{s.name}</span>
              <span className="block text-meta text-muted">
                {s.sku}
                {!s.incomingQty && <span className={compactRows ? "" : "sm:hidden"}>, <span className="font-medium text-warn"><span aria-hidden="true">⚠ </span>no purchase order open</span></span>}
              </span>
            </th>
            <td className={`${tableCls.td} ${compactRows ? "hidden" : "hidden md:table-cell"} align-middle`}>
              <BulletBar value={s.onHand} goal={s.reorderLevel} max={s.reorderLevel * 1.15} label={`${s.onHand} on hand against a reorder level of ${s.reorderLevel}`} />
            </td>
            <td className={`${tableCls.td} text-right`}>
              <span className="num text-body text-ink">{num(s.onHand)}</span>
              <span className="block text-meta text-muted">of {num(s.reorderLevel)}</span>
            </td>
            {!compactRows && (
              <td className={`${tableCls.td} hidden text-right sm:table-cell`}>
                {s.incomingQty ? (
                  <>
                    <span className="num text-body text-ink">+{num(s.incomingQty)}</span>
                    {s.incomingEta && <span className="block text-meta text-muted">ETA {date(s.incomingEta, false)}</span>}
                  </>
                ) : (
                  <span className="text-secondary font-medium text-warn"><span aria-hidden="true">⚠ </span>No purchase order open</span>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function StockAlertsList({ items, title = "Stock alerts", href }: { items: StockAlert[]; title?: string; href?: string }) {
  const noPo = items.filter((s) => !s.incomingQty).length;
  return (
    <SectionCard
      title={title}
      subtitle="SKUs at or below reorder level"
      action={href ? <SheetLink href={href}>Open operations</SheetLink> : noPo ? <span className="font-medium text-warn"><span aria-hidden="true">⚠ </span>{noPo} without a purchase order</span> : undefined}
    >
      {items.length ? <StockTable items={items} /> : <p className="text-secondary text-muted">Every SKU is above its reorder level.</p>}
    </SectionCard>
  );
}

const CHANNEL_LABEL = { google: "Google Ads", meta: "Meta", linkedin: "LinkedIn" } as const;
/** Fixed channel order, matching series 1 to 3. */
export const CHANNELS = ["google", "linkedin", "meta"] as const;
export const CHANNEL_COLOUR = { google: "var(--series-1)", linkedin: "var(--series-2)", meta: "var(--series-3)" } as const;
export function channelLabel(c: CampaignRow["channel"]) { return CHANNEL_LABEL[c]; }

export function CampaignTable({ rows }: { rows: CampaignRow[] }) {
  const sorted = [...rows].sort((a, b) => CHANNELS.indexOf(a.channel) - CHANNELS.indexOf(b.channel) || b.spend - a.spend);
  return (
    <SectionCard title="Campaigns" subtitle="November to date, grouped by channel">
      <div className="overflow-x-auto">
        <table className={`${tableCls.table} min-w-[340px]`}>
          <caption className="sr-only">Campaigns: spend, leads, cost per lead and deals won</caption>
          <thead>
            <tr>
              <th scope="col" className={tableCls.th}>Campaign</th>
              <th scope="col" className={`${tableCls.th} text-right`}>Spend</th>
              <th scope="col" className={`${tableCls.th} text-right`}>Leads</th>
              <th scope="col" className={`${tableCls.th} hidden text-right sm:table-cell`}>Cost per lead</th>
              <th scope="col" className={`${tableCls.th} text-right`}>Deals</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr key={c.id} className="transition-colors duration-[120ms] hover:bg-sunken">
                <th scope="row" className={`${tableCls.td} font-normal`}>
                  <span className="block text-body leading-snug text-ink">{c.name}</span>
                  <span className="flex items-center gap-1.5 text-meta text-muted">
                    <span aria-hidden="true" className="size-2 rounded-[2px]" style={{ background: CHANNEL_COLOUR[c.channel] }} />
                    {CHANNEL_LABEL[c.channel]}
                  </span>
                </th>
                <td className={`${tableCls.td} ${tableCls.num}`}>{num(c.spend)}</td>
                <td className={`${tableCls.td} ${tableCls.num}`}>{num(c.leads)}</td>
                <td className={`${tableCls.td} hidden text-right sm:table-cell`}>
                  {c.costPerLead === null ? <span className="text-secondary font-medium text-warn"><span aria-hidden="true">⚠ </span>No leads yet</span> : <span className="num text-body">{num(c.costPerLead)}</span>}
                </td>
                <td className={`${tableCls.td} ${tableCls.num}`}>{c.dealsWon}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-meta text-muted">Spend and cost per lead in AED. Deals are closed-won deals attributed to each campaign.</p>
    </SectionCard>
  );
}

/** Payroll: restricted, visibly marked. The canAccess(profile, "payroll") gate stays in the page. */
export function PayrollCard({ data }: { data: PayrollSummary }) {
  const avg = data.headcount > 0 ? data.monthlyTotal / data.headcount : null;
  return (
    <SectionCard
      title="Payroll"
      subtitle={
        <span className="inline-flex items-center gap-1.5">
          <Icon name="lock" size={14} />
          Visible to CEO and CFO only
        </span>
      }
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
        <div>
          <dt className="text-secondary text-muted">Monthly payroll</dt>
          <dd className="num mt-1.5 text-fig-sm"><Aed />{compact(data.monthlyTotal)}</dd>
        </div>
        <div className="border-l border-line pl-6">
          <dt className="text-secondary text-muted">People</dt>
          <dd className="num mt-1.5 text-fig-sm">{num(data.headcount)}</dd>
        </div>
        {avg !== null && (
          <div className="sm:border-l sm:border-line sm:pl-6">
            <dt className="text-secondary text-muted">Average per person</dt>
            <dd className="num mt-1.5 text-fig-sm"><Aed />{compact(Math.round(avg))}</dd>
          </div>
        )}
      </dl>
    </SectionCard>
  );
}

export function NoAccess({ area }: { area: string }) {
  return (
    <SectionCard title="Not available">
      <p className="text-body text-ink-2">Your role does not include {area} data. Ask an administrator if you need it.</p>
    </SectionCard>
  );
}
