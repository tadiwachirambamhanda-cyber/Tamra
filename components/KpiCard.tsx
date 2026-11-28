import type { Kpi } from "@/lib/data/types";
import { formatValue } from "./format";
import { Icon } from "./Icon";

/**
 * Large KPI number with a small green/red delta.
 * `lowerIsBetter` flips the colour (e.g. overdue amount, cost per lead).
 */
export function KpiCard({
  kpi,
  lowerIsBetter,
  bare,
  hint = "vs last month",
  size = "md",
}: {
  kpi: Kpi;
  lowerIsBetter?: boolean;
  /** Render without its own card (for stacking inside another card, as in the reference). */
  bare?: boolean;
  hint?: string;
  size?: "md" | "lg";
}) {
  const d = kpi.deltaPct;
  const good = d === undefined ? undefined : lowerIsBetter ? d <= 0 : d >= 0;
  const value = formatValue(kpi.value, kpi.unit);
  const [prefix, rest] = kpi.unit === "aed" ? ["AED", value.slice(4)] : [null, value];
  const body = (
    <div className="min-w-0">
      <p className="text-[13px] text-muted">{kpi.label}</p>
      <p className={`tabular mt-1 font-medium leading-none tracking-[-0.03em] ${size === "lg" ? "text-[34px] sm:text-[40px]" : "text-[28px] sm:text-[30px]"}`}>
        {prefix && <span className="mr-1 align-[0.35em] text-[0.45em] font-medium tracking-normal text-muted">{prefix}</span>}
        {rest}
      </p>
      {d !== undefined && (
        <p className={`mt-2 flex items-center gap-1 text-[12.5px] ${good ? "text-lime-700" : "text-bad"}`}>
          <Icon name={d >= 0 ? "up" : "down"} size={14} strokeWidth={2.2} />
          <span className="font-medium">{d > 0 ? "+" : ""}{d.toFixed(1)}%</span>
          <span className="text-muted">{hint}</span>
          <span className="sr-only">{good ? "(favourable)" : "(unfavourable)"}</span>
        </p>
      )}
    </div>
  );
  if (bare) return body;
  return <div className="min-w-0 rounded-[28px] bg-surface p-5 shadow-card sm:p-6">{body}</div>;
}

/** Keys where a rising number is bad news. */
export const LOWER_IS_BETTER = new Set(["overdue_amount", "cost_per_lead", "stock_alerts", "receivables"]);
