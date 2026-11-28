"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark" | "system";
const OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

// The source of truth is <html data-theme>, which the root layout's head script sets from the cookie
// before the first paint. The pressed look is pure CSS on that attribute (globals.css), so it is right
// before hydration; this store only keeps aria-pressed in step.
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function read(): Theme {
  const t = document.documentElement.getAttribute("data-theme");
  return t === "light" || t === "dark" ? t : "system";
}

function apply(theme: Theme) {
  const root = document.documentElement;
  const year = 60 * 60 * 24 * 365;
  if (theme === "system") {
    root.removeAttribute("data-theme");
    document.cookie = `theme=; Path=/; Max-Age=0; SameSite=Lax`;
  } else {
    root.setAttribute("data-theme", theme);
    document.cookie = `theme=${theme}; Path=/; Max-Age=${year}; SameSite=Lax`;
  }
  listeners.forEach((fn) => fn());
}

/** Light / Dark / System. Remembered in a cookie; System follows prefers-color-scheme. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, read, () => null);
  return (
    <div role="group" aria-label="Colour theme" className={`flex gap-1 ${className}`}>
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          data-theme-opt={o.value}
          aria-pressed={theme === null ? undefined : theme === o.value}
          onClick={() => apply(o.value)}
          className="h-7 rounded-[6px] border border-line px-2.5 text-[13px] leading-none transition-colors duration-[120ms] hover:border-axis"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
