import type { ReactNode } from "react";

/** The big rounded white card every widget sits in. */
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
  headingLevel = 2,
  id,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
  id?: string;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`min-w-0 rounded-[28px] bg-surface p-5 shadow-card sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <H id={headingId} className="text-[17px] font-medium leading-tight tracking-[-0.01em]">{title}</H>}
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const tones = {
    neutral: "border border-line text-ink-2",
    good: "bg-lime-100 text-lime-700",
    warn: "bg-sun-300/60 text-[#6b5800]",
    bad: "bg-tang-300/45 text-bad",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-[28px] bg-surface/70 motion-safe:animate-pulse ${className}`} />;
}
