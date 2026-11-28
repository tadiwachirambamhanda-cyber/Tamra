import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { Skeleton } from "@/components/SectionCard";
import { LogoutButton } from "@/lib/supabase/logout-button";
import { kpis } from "@/lib/data/queries";
import { aed } from "@/components/format";
import { getViewer } from "./_lib/viewer";

export const metadata: Metadata = {
  title: { default: "Tamra · Dashboard", template: "%s · Tamra" },
  description: "Tamra management dashboard",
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
      signOut={
        <LogoutButton className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-2.5 text-[14px] font-medium text-white hover:bg-ink-2" />
      }
    >
      {children}
    </AppShell>
  );
}

function ShellFallback() {
  return (
    <div className="flex min-h-dvh w-full" aria-busy="true">
      <div className="hidden w-[252px] shrink-0 border-r border-line bg-surface lg:block" />
      <div className="flex-1 p-4 lg:p-6">
        <Skeleton className="h-11 max-w-[420px] rounded-2xl" />
        <div className="mt-6 grid gap-5">
          <Skeleton className="h-[118px]" />
          <Skeleton className="h-[380px]" />
        </div>
      </div>
    </div>
  );
}
