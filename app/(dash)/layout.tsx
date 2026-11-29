import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { Skeleton } from "@/components/SectionCard";
import { LogoutButton } from "@/lib/supabase/logout-button";
import { kpis } from "@/lib/data/queries";
import { aed } from "@/components/format";
import { getViewer } from "./_lib/viewer";
import { dateline, today } from "./_lib/lede";

export const metadata: Metadata = {
  title: { default: "Tamra Briefing", template: "%s | Tamra Briefing" },
  description: "The Tamra executive briefing",
};

// Guard logic (who may open which page) is owned by the ACCESS lane: see lib/auth.ts.
// Pages additionally check canAccess before every query.
export default function DashLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: ReactNode }) {
  // Auth and database reads are per-request; opt out of prerendering before any Date.now() in the session code.
  await connection();
  const profile = await getViewer();
  const k = await kpis(profile);
  const get = (key: string) => k.find((x) => x.key === key);
  const overdue = get("overdue_amount");
  const stock = get("stock_alerts");
  const won = get("deals_won");
  const leads = get("leads");
  const notes = [
    overdue && `Overdue invoices stand at ${aed(overdue.value, { compact: true })}.`,
    stock && `${stock.value} SKUs are below reorder level.`,
    won && `${won.value} deals won so far this month.`,
    leads && `${leads.value} new leads this month.`,
  ].filter((x): x is string => !!x);
  return (
    <AppShell
      profile={profile}
      notifications={notes}
      dateline={dateline(await today())}
      signOut={<LogoutButton className="link text-secondary" />}
    >
      {children}
    </AppShell>
  );
}

function ShellFallback() {
  return (
    <div className="flex min-h-dvh w-full" aria-busy="true">
      <div className="hidden w-[232px] shrink-0 border-r border-line bg-surface lg:block" />
      <div className="mx-auto w-full max-w-[1336px] flex-1 px-4 md:px-8 xl:px-12">
        <div className="h-16 lg:h-[72px]" />
        <div className="border-b-2 border-rule" />
        <Skeleton className="mt-7 h-10 max-w-[620px]" />
        <Skeleton className="mt-3 h-10 max-w-[480px]" />
        <Skeleton className="mt-8 h-[150px]" />
        <Skeleton className="mt-6 h-[460px]" />
      </div>
    </div>
  );
}
