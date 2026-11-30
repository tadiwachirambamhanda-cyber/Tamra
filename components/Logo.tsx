/**
 * The Tamra mark: a single date (tamra, the fruit) with its calyx cap, set apart by a hairline gap.
 * Two precise shapes, tilted like a date lying in the hand. It is drawn in currentColor, so it follows
 * the --accent / --ink tokens in light and dark. Static copies: public/logo-mark.svg, public/logo.svg, app/icon.svg.
 */
const MARK_TRANSFORM = "translate(16 16) scale(.97) translate(-15.74 -16.5) rotate(-28 16 17)";
const FRUIT = "M16 9.4c3.9 0 6.1 4.2 6.1 10s-2.4 10.6-6.1 10.6-6.1-4.8-6.1-10.6 2.2-10 6.1-10Z";
const CAP = "M11.4 7.3C12.4 4.4 14 2.9 16 2.9s3.6 1.5 4.6 4.4C19.2 6.6 17.7 6.3 16 6.3s-3.2.3-4.6 1Z";

/** Decorative: always aria-hidden. Pair it with visible text or give the parent an accessible name. */
export function LogoMark({ size = 24, className = "text-accent" }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      fill="currentColor"
    >
      <g transform={MARK_TRANSFORM}>
        <path d={FRUIT} />
        <path d={CAP} />
      </g>
    </svg>
  );
}

/**
 * The lockup: mark plus the serif wordmark. The visible word "Tamra" is the accessible name;
 * pass `subtitle` for the rail's "Executive briefing" line.
 */
export function Logo({
  size = "md",
  subtitle,
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  className?: string;
}) {
  const s = {
    sm: { mark: 20, text: "text-[20px]", gap: 6 },
    md: { mark: 26, text: "text-[24px]", gap: 8 },
    lg: { mark: 32, text: "text-[30px]", gap: 10 },
  }[size];
  return (
    <span className={`inline-flex flex-col ${className}`}>
      <span className="inline-flex items-center" style={{ gap: s.gap }}>
        <LogoMark size={s.mark} />
        <span className={`font-serif ${s.text} font-semibold leading-none tracking-[-0.01em] text-ink`}>Tamra</span>
      </span>
      {subtitle && <span className="mt-1.5 block text-meta text-muted" style={{ paddingLeft: s.mark + s.gap }}>{subtitle}</span>}
    </span>
  );
}
