import "server-only";

const BASE = process.env.TAMRA_API_BASE ?? "https://tamra-company-apis-saqr-academy.vercel.app";

function key(): string {
  const k = process.env.TAMRA_API_KEY;
  if (!k) throw new Error("TAMRA_API_KEY is not set");
  return k;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET one path from the Tamra API. Waits and retries on 429, fails loudly on anything else. */
export async function tamraGet<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, String(v));

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key()}` }, cache: "no-store" });
    if (res.status === 429) {
      await sleep((Number(res.headers.get("Retry-After")) || 5) * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`Tamra ${res.status} on ${url.pathname}: ${await res.text()}`);
    return (await res.json()) as T;
  }
  throw new Error(`Tamra rate limit not clearing on ${url.pathname}`);
}

// --- Paging helpers, one per API style in the guide -------------------------

/** CRM: limit<=100, `after` cursor from paging.next.after. */
export async function* crmPages(type: "owners" | "companies" | "contacts" | "deals", filters: Record<string, string> = {}) {
  let after: string | undefined;
  do {
    const r = await tamraGet<{ results: unknown[]; paging?: { next?: { after: string } } }>(
      `/crm/v3/${type === "owners" ? "owners" : `objects/${type}`}`,
      { limit: 100, after, ...filters },
    );
    yield r.results;
    after = r.paging?.next?.after;
  } while (after);
}

/** ERP: page_size<=200, `next` is the next page number or null. */
export async function* erpPages(resource: string, filters: Record<string, string> = {}) {
  let page: number | null = 1;
  while (page) {
    const r: { results?: unknown[]; data?: unknown[]; next: number | null } = await tamraGet(
      `/erp/api/v1/${resource}`,
      { page, page_size: 200, ...filters },
    );
    yield (r.results ?? r.data ?? []) as unknown[];
    page = r.next;
  }
}

/** Finance: page from 1, pagination.pageCount says how many. */
export async function* financePages(resource: "Invoices" | "Payments" | "Bills" | "Employees", filters: Record<string, string> = {}) {
  let page = 1;
  let pageCount = 1;
  do {
    const r = await tamraGet<Record<string, unknown> & { pagination?: { pageCount: number } }>(
      `/finance/api.xro/2.0/${resource}`,
      { page, ...filters },
    );
    pageCount = r.pagination?.pageCount ?? 1;
    yield (r[resource] as unknown[]) ?? [];
    page++;
  } while (page <= pageCount);
}
