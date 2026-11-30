// Single source of truth for who can see what.
// Enforced again in the database (RLS) and in server guards; the UI only mirrors it.

export const ROLES = ["ceo", "finance", "sales", "marketing", "operations"] as const;
export type Role = (typeof ROLES)[number];

export const DOMAINS = [
  "crm",
  "erp",
  "finance",
  "payroll",
  "marketing",
  "targets",
  "teams_sales",
  "teams_operations",
  "teams_finance",
  "teams_leadership",
] as const;
export type Domain = (typeof DOMAINS)[number];

const ROLE_DOMAINS: Record<Role, readonly Domain[]> = {
  ceo: DOMAINS,
  finance: ["finance", "teams_finance"],
  sales: ["crm", "targets", "teams_sales"],
  marketing: ["marketing"],
  operations: ["erp", "teams_operations"],
};

export interface Profile {
  role: Role;
  /** True only for the CFO. Payroll is visible to the CFO and the CEO, nobody else. */
  isCfo?: boolean;
}

export function canAccess(profile: Profile, domain: Domain): boolean {
  if (domain === "payroll") {
    return profile.role === "ceo" || (profile.role === "finance" && !!profile.isCfo);
  }
  return ROLE_DOMAINS[profile.role].includes(domain);
}

export interface Page {
  href: string;
  label: string;
  /** Domains the person must be able to read to open this page. */
  needs: readonly Domain[];
}

export const PAGES: readonly Page[] = [
  { href: "/", label: "Dashboard", needs: [] },
  { href: "/sales", label: "Sales", needs: ["crm"] },
  { href: "/finance", label: "Finance", needs: ["finance"] },
  { href: "/marketing", label: "Marketing", needs: ["marketing"] },
  { href: "/operations", label: "Operations", needs: ["erp"] },
  // The chat is open to every signed-in role; what it can answer is limited by the role (see lib/chat/tools.ts).
  { href: "/ask", label: "Ask", needs: [] },
];

export function pagesFor(profile: Profile): Page[] {
  return PAGES.filter((p) => p.needs.every((d) => canAccess(profile, d)));
}

export function canOpen(profile: Profile, pathname: string): boolean {
  const page = PAGES.filter((p) => p.href !== "/")
    .find((p) => pathname === p.href || pathname.startsWith(p.href + "/"));
  if (!page) return pathname === "/";
  return page.needs.every((d) => canAccess(profile, d));
}
