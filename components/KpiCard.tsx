import type { Kpi } from "@/lib/data/types";
import { compact, num } from "./format";

/** Keys where a rising number is bad news. */
export const LOWER_IS_BETTER = new Set(["overdue_amount", "cost_per_lead", "stock_alerts", "receivables"]);

const SIZE = {
  sm: "text-fig-sm",
  md: "text-[34px] leading-[1.05] tracking-[-0.02em] sm:text-fig-md",
  lg: "text-[40px] leading-none tracking-[-0.025em] sm:text-fig-lg",
} as const;

/** A serif figure with "AED" set small before it. */
export function Figure({
  value,
  unit,
  size = "md",
  className = "",
}: {
  value: number;
  unit: Kpi["unit"];
  size?: keyof typeof SIZE;
  className?: string;
}) {
  return (
    <p className={`num ${SIZE[size]} ${className}`}>
      {unit === "aed" && <Aed />}
      {unit === "aed" ? compact(value) : unit === "pct" ? `${value.toFixed(1)}%` : num(value)}
    </p>
  );
}

/** The unit, in sans 500 at 14px, muted, raised towards the cap height. */
export function Aed() {
  return <span className="mr-1.5 align-[0.95em] font-sans text-secondary font-medium leading-none tracking-normal text-muted">AED</span>;
}

/** "▲ 6.4% on last month", coloured by whether the move is good news, with the verdict in words for screen readers. */
export function Delta({
  value,
  lowerIsBetter,
  hint = "on last month",
  className = "",
}: {
  value: number;
  lowerIsBetter?: boolean;
  hint?: string;
  className?: string;
}) {
  const flat = value === 0;
  const good = lowerIsBetter ? value <= 0 : value >= 0;
  // Say "favourable" in words when the direction is counter-intuitive (a fall that is good news).
  const sayIt = !flat && value < 0 && good;
  return (
    <p className={`text-secondary text-muted ${className}`}>
      <span className={`font-medium ${flat ? "text-ink-2" : good ? "text-good" : "text-bad"}`}>
        <span aria-hidden="true">{flat ? "■" : value > 0 ? "▲" : "▼"} </span>
        <span className="sr-only">{flat ? "Unchanged" : value > 0 ? "Up" : "Down"} </span>
        {Math.abs(value).toFixed(1)}%
      </span>{" "}
      {hint}
      {sayIt ? ", favourable" : ""}
      {!sayIt && !flat && <span className="sr-only"> ({good ? "favourable" : "unfavourable"})</span>}
    </p>
  );
}

/** A ledger cell: label, serif figure, delta. */
export function KpiCard({
  kpi,
  lowerIsBetter,
  hint = "on last month",
  size = "md",
}: {
  kpi: Kpi;
  lowerIsBetter?: boolean;
  hint?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <div className="min-w-0">
      <p className="text-secondary text-muted">{kpi.label}</p>
      <Figure value={kpi.value} unit={kpi.unit} size={size} className="mt-2.5" />
      {kpi.deltaPct !== undefined && (
        <Delta value={kpi.deltaPct} lowerIsBetter={lowerIsBetter ?? LOWER_IS_BETTER.has(kpi.key)} hint={hint} className="mt-2.5" />
      )}
    </div>
  );
}
