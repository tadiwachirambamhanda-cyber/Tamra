"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { pagesFor, type Page, type Profile } from "@/lib/permissions";
import { Icon, type IconName } from "./Icon";

const NAV_ICONS: Record<string, IconName> = {
  "/": "dashboard",
  "/sales": "sales",
  "/finance": "finance",
  "/marketing": "marketing",
  "/operations": "operations",
};

const ROLE_LABEL: Record<Profile["role"], string> = {
  ceo: "Chief Executive",
  finance: "Finance",
  sales: "Sales",
  marketing: "Marketing",
  operations: "Operations",
};

export interface ShellProfile extends Profile {
  name?: string;
  email?: string;
}

export function roleLabel(p: Profile) {
  return p.role === "finance" && p.isCfo ? "Chief Financial Officer" : ROLE_LABEL[p.role];
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2 py-1" aria-label="Tamra dashboard home">
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-lime-500 text-ink">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 7h14M12 7v12M8 11.5c0 3 1.8 4.5 4 4.5" />
        </svg>
      </span>
      {!collapsed && <span className="text-[19px] font-semibold tracking-[0.18em]">TAMRA</span>}
    </Link>
  );
}

function NavList({ pages, collapsed, onNavigate }: { pages: Page[]; collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1.5">
      {pages.map((p) => {
        const active = isActive(pathname, p.href);
        return (
          <li key={p.href} className="relative">
            {active && (
              <span aria-hidden="true" className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-full bg-ink" />
            )}
            <Link
              href={p.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={collapsed ? p.label : undefined}
              className={[
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] transition-colors",
                collapsed ? "justify-center" : "",
                active ? "bg-surface-2 font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)]" : "text-ink-2 hover:bg-surface-2",
              ].join(" ")}
            >
              <Icon name={NAV_ICONS[p.href] ?? "dashboard"} />
              <span className={collapsed ? "sr-only" : ""}>{p.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function AccessNote({ profile }: { profile: Profile }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-ink text-white">
        <Icon name="lock" size={16} />
      </span>
      <p className="mt-3 text-[15px] font-semibold">Your access</p>
      <p className="mt-1 text-[13px] leading-snug text-muted">
        You are viewing as <span className="font-medium text-ink-2">{roleLabel(profile)}</span>. Pages you
        are not cleared for are hidden.
      </p>
    </div>
  );
}

function QuickSearch({ pages }: { pages: Page[] }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const router = useRouter();
  const id = useId();
  const results = useMemo(
    () => (q.trim() ? pages.filter((p) => p.label.toLowerCase().includes(q.trim().toLowerCase())) : pages),
    [q, pages],
  );
  const go = (p?: Page) => {
    if (!p) return;
    setOpen(false);
    setQ("");
    router.push(p.href);
  };
  return (
    <div className="relative w-full">
      <label htmlFor={`${id}-input`} className="sr-only">Quick search pages</label>
      <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
        <Icon name="search" size={18} />
      </span>
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Quick search"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); go(results[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
        className="h-11 w-full rounded-2xl border border-line bg-surface pl-11 pr-4 text-[15px] placeholder:text-muted focus:border-ink/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-ink"
      />
      {open && results.length > 0 && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Pages"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-card"
        >
          {results.map((p, i) => (
            <li
              key={p.href}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); go(p); }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-[14px] ${i === active ? "bg-surface-2" : ""}`}
            >
              <Icon name={NAV_ICONS[p.href] ?? "dashboard"} size={18} />
              {p.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Popover({ label, icon, children, badge }: { label: string; icon: IconName; children: ReactNode; badge?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-11 place-items-center rounded-2xl border border-line bg-surface text-ink-2 transition-colors hover:bg-surface-2"
      >
        <Icon name={icon} />
        {badge && <span aria-hidden="true" className="absolute right-3 top-3 size-2 rounded-full bg-tang-400 ring-2 ring-surface" />}
      </button>
      {open && (
        <div id={id} className="absolute right-0 top-[calc(100%+8px)] z-30 w-72 rounded-2xl border border-line bg-surface p-4 shadow-card">
          {children}
        </div>
      )}
    </div>
  );
}

export function AppShell({
  profile,
  children,
  signOut,
  notifications,
}: {
  profile: ShellProfile;
  children: ReactNode;
  /** Server-rendered sign-out control (e.g. the ACCESS lane's <LogoutButton/>). */
  signOut?: ReactNode;
  /** Short notification lines shown in the bell popover. */
  notifications?: string[];
}) {
  const pages = pagesFor(profile);
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const displayName = profile.name ?? roleLabel(profile);
  const initials = displayName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const closeDrawer = () => drawer.current?.close();

  return (
    <div className="flex min-h-dvh w-full">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <div className="hidden shrink-0 border-r border-line bg-surface lg:block">
      <aside
        aria-label="Main"
        className={`sticky top-0 flex h-dvh flex-col px-5 py-6 transition-[width] duration-200 ${collapsed ? "w-[92px]" : "w-[252px]"}`}
      >
        <Brand collapsed={collapsed} />
        <nav aria-label="Primary" className="mt-8">
          <NavList pages={pages} collapsed={collapsed} />
        </nav>
        <div className="mt-auto flex flex-col gap-4">
          {!collapsed && <AccessNote profile={profile} />}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] text-ink-2 hover:bg-surface-2 ${collapsed ? "justify-center" : ""}`}
          >
            <Icon name={collapsed ? "expand" : "collapse"} />
            <span className={collapsed ? "sr-only" : ""}>{collapsed ? "Expand sidebar" : "Collapse sidebar"}</span>
          </button>
        </div>
      </aside>
      </div>

      {/* Mobile drawer: native modal dialog gives focus trapping and Esc to close. */}
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => { if (e.target === drawer.current) closeDrawer(); }}
        className="m-0 h-dvh max-h-dvh w-[min(300px,86vw)] max-w-none bg-surface p-0 text-ink backdrop:bg-ink/40 open:flex open:flex-col"
      >
        <div className="flex h-full flex-col px-5 py-5">
          <div className="flex items-center justify-between">
            <Brand />
            <button type="button" onClick={closeDrawer} aria-label="Close menu" className="grid size-10 place-items-center rounded-xl hover:bg-surface-2">
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Primary" className="mt-6 pl-3">
            <NavList pages={pages} onNavigate={closeDrawer} />
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <AccessNote profile={profile} />
            {signOut}
          </div>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 bg-page/85 px-4 pb-3 pt-4 backdrop-blur lg:px-6 lg:pt-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => drawer.current?.showModal()}
              aria-label="Open menu"
              className="grid size-11 shrink-0 place-items-center rounded-2xl border border-line bg-surface lg:hidden"
            >
              <Icon name="menu" />
            </button>
            <div className="lg:hidden"><Brand collapsed /></div>
            <div className="hidden max-w-[420px] flex-1 sm:block">
              <QuickSearch pages={pages} />
            </div>
            <div className="ml-auto flex items-center gap-2.5">
              <Popover label={`Notifications${notifications?.length ? `, ${notifications.length} new` : ""}`} icon="bell" badge={!!notifications?.length}>
                <p className="text-[14px] font-semibold">Notifications</p>
                {notifications?.length ? (
                  <ul className="mt-2 flex flex-col gap-2 text-[13px] text-ink-2">
                    {notifications.map((n) => (
                      <li key={n} className="flex gap-2"><span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-tang-400" />{n}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[13px] text-muted">You are all caught up.</p>
                )}
              </Popover>
              <div className="hidden sm:block">
                <Popover label="Settings" icon="settings">
                  <p className="text-[14px] font-semibold">Settings</p>
                  <p className="mt-1 text-[13px] text-muted">Signed in as {roleLabel(profile)}.</p>
                  {signOut && <div className="mt-3">{signOut}</div>}
                </Popover>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface py-1.5 pl-1.5 pr-1.5 sm:pr-4">
                <span aria-hidden="true" className="grid size-8 place-items-center rounded-xl bg-lime-100 text-[13px] font-semibold text-lime-700">
                  {initials}
                </span>
                <span className="hidden flex-col leading-tight sm:flex">
                  <span className="text-[13px] font-medium">{displayName}</span>
                  <span className="text-[12px] text-muted">{profile.email ?? (profile.name ? roleLabel(profile) : "Tamra")}</span>
                </span>
                <span className="sr-only sm:hidden">Signed in as {displayName}</span>
              </div>
            </div>
          </div>
          <div className="mt-3 sm:hidden">
            <QuickSearch pages={pages} />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 px-4 pb-12 pt-1 focus:outline-none lg:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
