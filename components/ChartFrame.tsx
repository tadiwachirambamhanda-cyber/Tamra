"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Wraps a chart with a "Show as table" toggle (Our World in Data style).
 * The table is always in the DOM: visually hidden (but read by screen readers) while the chart shows,
 * and visible in place of the chart when toggled.
 */
export function ChartFrame({
  chart,
  table,
  className = "",
}: {
  /** The visual. Rendered aria-hidden: the table carries the data for assistive tech. */
  chart: ReactNode;
  table: ReactNode;
  className?: string;
}) {
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  return (
    <div className={className}>
      {!asTable && <div aria-hidden="true">{chart}</div>}
      <div id={id} className={asTable ? "overflow-x-auto" : "sr-only"}>{table}</div>
      <TableToggle asTable={asTable} onToggle={() => setAsTable((v) => !v)} controls={id} />
    </div>
  );
}

export function TableToggle({ asTable, onToggle, controls }: { asTable: boolean; onToggle: () => void; controls?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={asTable}
      aria-controls={controls}
      className="mt-4 text-meta text-muted underline decoration-line underline-offset-[3px] transition-colors duration-[120ms] hover:text-ink hover:decoration-axis"
    >
      {asTable ? "Show as chart" : "Show as table"}
    </button>
  );
}

/** Shared look for small data tables (ink header rule, hairline rows, serif amounts). */
export const tableCls = {
  table: "w-full border-collapse text-left text-secondary",
  th: "border-b border-rule pb-2 pr-3 text-meta font-normal text-muted last:pr-0",
  td: "border-b border-line py-2.5 pr-3 align-top last:pr-0",
  num: "num text-right text-body",
};
