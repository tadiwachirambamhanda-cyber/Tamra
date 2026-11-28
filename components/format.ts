// Number formatting shared by every widget. Money is AED.
const full = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 1, minimumFractionDigits: 0 });

/** 3912400 -> "3.91M", 186400 -> "186.4K", 452 -> "452" */
export function compact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${(n / 1_000_000).toFixed(a >= 10_000_000 ? 1 : 2)}M`;
  if (a >= 10_000) return `${one.format(n / 1000)}K`;
  return full.format(n);
}

export function aed(n: number, opts: { compact?: boolean } = {}): string {
  return `AED ${opts.compact ? compact(n) : full.format(n)}`;
}

export function num(n: number): string {
  return full.format(n);
}

export function pct(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}

export function formatValue(value: number, unit: "aed" | "count" | "pct", compactMoney = true): string {
  if (unit === "aed") return aed(value, { compact: compactMoney });
  if (unit === "pct") return pct(value);
  return num(value);
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dubai" });
export function date(iso: string, withYear = true): string {
  return (withYear ? dateFmt : shortFmt).format(new Date(iso));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}
