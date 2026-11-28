import "server-only";
import { revenueVsTarget, type Profile, type T } from "@/lib/data/queries";

const RANGES: T.Range[] = ["7d", "30d", "90d", "12m"];

/** All chart ranges up front so the client-side range selector switches instantly. */
export async function revenueSeries(p: Profile): Promise<Partial<Record<T.Range, T.SeriesPoint[]>>> {
  const all = await Promise.all(RANGES.map(async (r) => [r, await revenueVsTarget(p, r)] as const));
  return Object.fromEntries(all);
}

export function pick(kpis: T.Kpi[], keys: string[]): T.Kpi[] {
  return keys.map((k) => kpis.find((x) => x.key === k)).filter((x): x is T.Kpi => !!x);
}
