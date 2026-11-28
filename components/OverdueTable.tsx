"use client";

import { useState } from "react";
import type { OverdueInvoice } from "@/lib/data/types";
import { tableCls } from "./ChartFrame";
import { aed, date } from "./format";

type Key = "customerName" | "dueDate" | "daysOverdue" | "amountDue";
const COLS: { key: Key; label: string; numeric?: boolean; className?: string }[] = [
  { key: "customerName", label: "Customer" },
  { key: "dueDate", label: "Due", className: "hidden sm:table-cell" },
  { key: "daysOverdue", label: "Days late", numeric: true },
  { key: "amountDue", label: "Amount due", numeric: true },
];

/** The full overdue list, as a real table with sortable columns. */
export function OverdueTable({ invoices, caption = "Overdue invoices" }: { invoices: OverdueInvoice[]; caption?: string }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "daysOverdue", dir: -1 });
  const rows = [...invoices].sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
  });
  return (
    <div className="overflow-x-auto">
      <table className={`${tableCls.table} min-w-[320px]`}>
        <caption className="sr-only">{caption}, sortable by column</caption>
        <thead>
          <tr>
            {COLS.map((c) => {
              const on = sort.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                  className={`${tableCls.th} ${c.numeric ? "text-right" : ""} ${c.className ?? ""}`}
                >
                  <button
                    type="button"
                    onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : c.numeric ? -1 : 1 }))}
                    className={`inline-flex items-center gap-1 rounded-[4px] hover:text-ink ${on ? "font-medium text-ink" : ""}`}
                  >
                    {c.label}
                    <span aria-hidden="true" className={on ? "" : "invisible"}>{sort.dir === 1 ? "↑" : "↓"}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id} className="transition-colors duration-[120ms] hover:bg-sunken">
              <th scope="row" className={`${tableCls.td} font-normal`}>
                <span className="block text-body text-ink">{i.customerName}</span>
                <span className="block text-meta text-muted">{i.id}</span>
              </th>
              <td className={`${tableCls.td} hidden text-ink-2 sm:table-cell`}>{date(i.dueDate)}</td>
              <td className={`${tableCls.td} text-right`}>
                <span className={`num text-body ${i.daysOverdue > 60 ? "text-bad" : "text-ink"}`}>{i.daysOverdue}</span>
                {i.daysOverdue > 60 && <span className="sr-only">, more than 60 days late</span>}
              </td>
              <td className={`${tableCls.td} ${tableCls.num}`}>{aed(i.amountDue).replace("AED ", "")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-meta text-muted">Amounts in AED. Days late in red are more than 60 days past due.</p>
    </div>
  );
}
