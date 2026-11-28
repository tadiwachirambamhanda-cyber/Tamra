import Link from "next/link";
import type { ReactNode } from "react";

/** The Sheet: an L1 surface with a hairline border. Every section of a page sits in one. */
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
  headingLevel = 2,
  id,
  label,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** An underlined text link (see SheetLink), not a button. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
  id?: string;
  /** aria-label when there is no visible title. */
  label?: string;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title && headingId ? headingId : undefined}
      aria-label={!title ? label : undefined}
      className={`min-w-0 rounded-[10px] border border-line bg-surface p-5 shadow-sheet sm:px-7 sm:pb-7 sm:pt-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            {title && (
              <H id={headingId} className="font-serif text-section font-semibold tracking-[-0.005em]">
                {title}
              </H>
            )}
            {subtitle && <p className="mt-1 text-secondary text-muted">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0 pt-1 text-secondary">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export const Sheet = SectionCard;

export function SheetLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="link text-secondary">
      {children}
    </Link>
  );
}

/** A status label with a glyph. Only for status, never for static metadata. */
export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const tones = { neutral: "text-ink-2", good: "text-good", warn: "text-warn", bad: "text-bad" };
  return <span className={`inline-flex items-center gap-1 text-secondary font-medium ${tones[tone]}`}>{children}</span>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-[10px] bg-sunken motion-safe:animate-pulse ${className}`} />;
}
