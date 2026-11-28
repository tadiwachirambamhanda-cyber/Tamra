import type { ReactNode } from "react";
import type { ActivityItem } from "@/lib/data/types";
import { SectionCard } from "./SectionCard";
import { compact } from "./format";

const KIND: Record<ActivityItem["kind"], string> = {
  payment: "Payment received",
  invoice: "Invoice issued",
  order: "Order",
  deal: "Pipeline",
  message: "Teams",
};

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dubai" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Dubai" });

/** Meta strings use commas, not middle dots. */
const commas = (s: string) => s.replace(/\s+·\s+/g, ", ");

/** The events ledger: time, what happened, amount. Hairline rows inside one sheet. */
export function ActivityList({
  title = "Latest",
  subtitle,
  items,
  action,
  empty = "Nothing new in your areas yet.",
}: {
  title?: string;
  subtitle?: string;
  items: ActivityItem[];
  action?: ReactNode;
  empty?: string;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      {items.length === 0 ? (
        <p className="text-secondary text-muted">{empty}</p>
      ) : (
        <ol className="border-t border-rule">
          {items.map((it) => {
            const won = it.kind === "deal" && it.title.startsWith("Deal won");
            const received = it.kind === "payment";
            const d = new Date(it.date);
            return (
              <li key={it.id} className="grid grid-cols-[52px_minmax(0,1fr)_auto] gap-x-3 border-b border-line py-3 last:border-b-0">
                <time dateTime={it.date} className="pt-[3px] text-meta text-muted [font-variant-numeric:tabular-nums]">
                  <span className="block">{timeFmt.format(d)}</span>
                  <span className="block">{dayFmt.format(d)}</span>
                </time>
                <div className="min-w-0">
                  <p className="text-[15px] leading-snug text-ink">{it.title}</p>
                  <p className="mt-0.5 truncate text-secondary text-muted">{commas(it.subtitle)}</p>
                </div>
                <div className="text-right">
                  {it.amount !== undefined && (
                    <p className={`num text-body leading-snug ${received ? "text-good" : "text-ink"}`}>
                      {received ? "+" : ""}
                      {compact(it.amount)}
                    </p>
                  )}
                  <p className="mt-0.5 whitespace-nowrap text-meta text-muted">{won ? "Deal won" : KIND[it.kind]}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {items.some((i) => i.amount !== undefined) && <p className="mt-3 text-meta text-muted">Amounts in AED.</p>}
    </SectionCard>
  );
}
