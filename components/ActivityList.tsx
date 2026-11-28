import type { ReactNode } from "react";
import type { ActivityItem } from "@/lib/data/types";
import { SectionCard } from "./SectionCard";
import { Icon, type IconName } from "./Icon";
import { aed } from "./format";

const KIND: Record<ActivityItem["kind"], { icon: IconName; tile: string; status: string; sign: string; statusTone: string }> = {
  payment: { icon: "payment", tile: "bg-lime-500 text-ink", status: "Received", sign: "+", statusTone: "text-lime-700" },
  invoice: { icon: "invoice", tile: "bg-sun-400 text-ink", status: "Invoiced", sign: "", statusTone: "text-muted" },
  order: { icon: "order", tile: "bg-ink text-white", status: "Order", sign: "", statusTone: "text-muted" },
  deal: { icon: "deal", tile: "bg-lime-100 text-lime-700", status: "Pipeline", sign: "", statusTone: "text-muted" },
  message: { icon: "message", tile: "bg-tang-300 text-ink", status: "Teams", sign: "", statusTone: "text-muted" },
};

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Dubai" });

/** Right-hand activity list (the reference's "transaction history"). */
export function ActivityList({
  title = "Recent activity",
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
        <p className="text-[13px] text-muted">{empty}</p>
      ) : (
        <>
          <div aria-hidden="true" className="mb-2 flex justify-between text-[12px] text-muted"><span>Name</span><span>Amount</span></div>
          <ul className="flex flex-col gap-3.5">
            {items.map((it) => {
              const k = KIND[it.kind];
              const won = it.kind === "deal" && it.title.startsWith("Deal won");
              return (
                <li key={it.id} className="flex items-center gap-3">
                  <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${k.tile}`}>
                    <Icon name={k.icon} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{it.title}</p>
                    <p className="truncate text-[12px] text-muted">
                      <time dateTime={it.date}>{fmt.format(new Date(it.date))}</time> · {it.subtitle}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {it.amount !== undefined && (
                      <p className="tabular text-[13.5px] font-medium">{won ? "+" : k.sign}{aed(it.amount, { compact: true })}</p>
                    )}
                    <p className={`text-[12px] ${won ? "text-lime-700" : k.statusTone}`}>{won ? "Won" : k.status}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </SectionCard>
  );
}
