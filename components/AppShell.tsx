"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { pagesFor, type Page, type Profile } from "@/lib/permissions";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";

const ROLE_LABEL: Record<Profile["role"], string> = {
  ceo: "Chief Executive",
  finance: "Finance",
  sales: "Sales",
  marketing: "Marketing",
  operations: "Operations",
};

const SCOPE: Record<Profile["role"], string> = {
  ceo: "You see every department, payroll included.",
  finance: "You see finance.",
  sales: "You see sales, for the whole team.",
  marketing: "You see marketing.",
  operations: "You see operations.",
};

export interface ShellProfile extends Profile {
  name?: string;
  email?: string;
}

export function roleLabel(p: Profile) {
  return p.role === "finance" && p.isCfo ? "Chief Financial Officer" : ROLE_LABEL[p.role];
}

function scopeLine(p: Profile) {
  if (p.role === "finance") return p.isCfo ? "You see finance, payroll included." : SCOPE.finance;
  return SCOPE[p.role];
}

/** "Dashboard" in lib/permissions.ts is shown as "Briefing". */
export function navLabel(p: Page) {
  return p.href === "/" ? "Briefing" : p.label;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

function Wordmark({ compact }: { compact?: boolean }) {
  return (
    <Link href="/" className="block rounded-[6px]" aria-label="Tamra briefing, home">
      <span className="block font-serif text-[24px] font-semibold leading-none tracking-[-0.01em] text-ink">Tamra</span>
      {!compact && <span className="mt-1.5 block text-meta text-muted">Executive briefing</span>}
    </Link>
  );
}

function NavList({ pages, onNavigate }: { pages: Page[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="grid gap-0.5">
      {pages.map((p) => {
        const active = isActive(pathname, p.href);
        return (
          <li key={p.href}>
            <Link
              href={p.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={[
                "relative block rounded-[6px] px-3 py-2 text-[15px] transition-colors duration-[120ms]",
                active ? "bg-sunken font-medium text-ink" : "text-ink-2 hover:bg-sunken hover:text-ink",
              ].join(" ")}
            >
              {active && <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[2px] rounded-[2px] bg-accent" />}
              {navLabel(p)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function AccessNote({ profile, signOut }: { profile: Profile; signOut?: ReactNode }) {
  return (
    <div className="border-t border-line pt-4 text-secondary text-muted">
      <p>
        Viewing as <span className="font-medium text-ink-2">{roleLabel(profile)}</span>. {scopeLine(profile)}
      </p>
      {signOut && <div className="mt-3">{signOut}</div>}
    </div>
  );
}

function QuickSearch({ pages, className = "" }: { pages: Page[]; className?: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const router = useRouter();
  const id = useId();
  const results = useMemo(
    () => (q.trim() ? pages.filter((p) => navLabel(p).toLowerCase().includes(q.trim().toLowerCase())) : pages),
    [q, pages],
  );
  const go = (p?: Page) => {
    if (!p) return;
    setOpen(false);
    setQ("");
    router.push(p.href);
  };
  return (
    <div className={`relative ${className}`}>
      <label htmlFor={`${id}-input`} className="sr-only">Go to a page</label>
      <span aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted">
        <Icon name="search" size={16} />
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
        placeholder="Go to"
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
        className="h-9 w-full rounded-[6px] border border-line bg-surface pl-8 pr-3 text-secondary text-ink placeholder:text-muted hover:border-axis focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
      />
      {open && results.length > 0 && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Pages"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 min-w-[180px] rounded-[6px] border border-line bg-surface p-1 shadow-pop"
        >
          {results.map((p, i) => (
            <li
              key={p.href}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); go(p); }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer rounded-[4px] px-3 py-1.5 text-secondary ${i === active ? "bg-sunken text-ink" : "text-ink-2"}`}
            >
              {navLabel(p)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Notifications({ items }: { items?: string[] }) {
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
  const count = items?.length ?? 0;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notes${count ? `, ${count}` : ""}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-9 place-items-center rounded-[6px] border border-line bg-surface text-ink-2 transition-colors duration-[120ms] hover:border-axis hover:text-ink"
      >
        <Icon name="bell" size={18} />
        {count > 0 && <span aria-hidden="true" className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />}
      </button>
      {open && (
        <div id={id} className="absolute right-0 top-[calc(100%+8px)] z-30 w-[min(320px,calc(100vw-32px))] rounded-[10px] border border-line bg-surface p-4 shadow-pop">
          <p className="font-serif text-[17px] font-semibold">Notes for today</p>
          {count ? (
            <ul className="mt-2 grid gap-2 text-secondary text-ink-2">
              {items!.map((n) => <li key={n} className="border-t border-line pt-2 first:border-t-0 first:pt-0">{n}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-secondary text-muted">Nothing needs your attention.</p>
          )}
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
  dateline,
}: {
  profile: ShellProfile;
  children: ReactNode;
  /** Server-rendered sign-out control (the ACCESS lane's <LogoutButton/>). */
  signOut?: ReactNode;
  /** Short lines shown in the notes popover. */
  notifications?: string[];
  /** "Saturday 28 November 2026, week 48". */
  dateline?: string;
}) {
  const pages = pagesFor(profile);
  const drawer = useRef<HTMLDialogElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const closeDrawer = () => drawer.current?.close();

  // The sticky header gains a hairline once the page has scrolled.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="flex min-h-dvh w-full">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas">
        Skip to content
      </a>

      {/* Rail */}
      <div className="hidden w-[232px] shrink-0 border-r border-line bg-surface lg:block">
        <aside aria-label="Main" className="sticky top-0 flex h-dvh flex-col gap-8 px-5 py-7">
          <div className="px-2"><Wordmark /></div>
          <nav aria-label="Primary">
            <NavList pages={pages} />
          </nav>
          <div className="mt-auto px-2">
            <AccessNote profile={profile} signOut={signOut} />
          </div>
        </aside>
      </div>

      {/* Phone and tablet drawer: native modal dialog gives focus trapping and Esc to close. */}
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => { if (e.target === drawer.current) closeDrawer(); }}
        className="m-0 h-dvh max-h-dvh w-[min(300px,86vw)] max-w-none border-r border-line bg-surface p-0 text-ink open:flex open:flex-col"
      >
        <div className="flex h-full flex-col gap-6 px-5 py-6">
          <div className="flex items-start justify-between px-2">
            <Wordmark />
            <button type="button" onClick={closeDrawer} aria-label="Close menu" className="grid size-9 place-items-center rounded-[6px] text-ink-2 hover:bg-sunken">
              <Icon name="close" size={18} />
            </button>
          </div>
          <QuickSearch pages={pages} className="px-2" />
          <nav aria-label="Primary">
            <NavList pages={pages} onNavigate={closeDrawer} />
          </nav>
          <div className="mt-auto px-2">
            <AccessNote profile={profile} signOut={signOut} />
          </div>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <div ref={sentinel} aria-hidden="true" className="h-px" />
        <header className={`sticky top-0 z-20 -mt-px border-b bg-canvas transition-colors duration-[120ms] ${scrolled ? "border-line" : "border-transparent"}`}>
          <div className="mx-auto flex h-16 w-full max-w-[1336px] items-center gap-3 px-4 md:px-8 lg:h-[72px] xl:px-12">
            <button
              type="button"
              onClick={() => drawer.current?.showModal()}
              aria-label="Open menu"
              className="grid size-9 shrink-0 place-items-center rounded-[6px] border border-line bg-surface text-ink-2 lg:hidden"
            >
              <Icon name="menu" size={18} />
            </button>
            <div className="lg:hidden"><Wordmark compact /></div>
            {dateline && <p className="hidden text-secondary text-muted lg:block">{dateline}</p>}
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <ThemeToggle className="hidden sm:flex" />
              <QuickSearch pages={pages} className="hidden w-[168px] lg:block" />
              <Notifications items={notifications} />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1336px] flex-1 px-4 pb-16 focus:outline-none md:px-8 xl:px-12">
          <div className="border-b-2 border-rule pb-3 lg:hidden">
            {dateline && <p className="text-secondary text-muted">{dateline}</p>}
            <ThemeToggle className="mt-2 sm:hidden" />
          </div>
          <div aria-hidden="true" className="hidden border-b-2 border-rule lg:block" />
          {children}
        </main>
      </div>
    </div>
  );
}
