import type { ReactNode } from "react";
import { SectionCard } from "./SectionCard";

const CX = 120, CY = 118, R = 92, W = 30, SEGMENTS = 5, GAP = 0.045;
const COLORS = ["var(--lime-300)", "var(--lime-400)", "var(--lime-500)", "var(--lime-500)", "var(--lime-600)"];

const pt = (a: number) => `${(CX + R * Math.cos(a)).toFixed(2)} ${(CY - R * Math.sin(a)).toFixed(2)}`;
const arc = (from: number, to: number) => `M ${pt(from)} A ${R} ${R} 0 0 1 ${pt(to)}`;

/** Segmented half-donut gauge (the reference's "financial health"). value is 0-100. */
export function Gauge({ value, label, caption }: { value: number; label: string; caption?: string }) {
  const v = Math.max(0, Math.min(100, value)) / 100;
  const fillTo = Math.PI - v * Math.PI;
  const seg = Math.PI / SEGMENTS;
  return (
    <figure className="m-0">
      <div className="relative mx-auto w-full max-w-[280px]">
        <svg viewBox="0 0 240 132" className="w-full" role="img" aria-label={`${label}: ${value.toFixed(1)}%`}>
          <defs>
            <pattern id="gauge-stripes" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="2" height="7" fill="rgb(255 255 255 / 0.3)" />
            </pattern>
          </defs>
          {Array.from({ length: SEGMENTS }, (_, i) => {
            const s = Math.PI - i * seg - (i === 0 ? 0 : GAP / 2);
            const e = Math.PI - (i + 1) * seg + (i === SEGMENTS - 1 ? 0 : GAP / 2);
            const colouredEnd = Math.max(e, fillTo);
            const hasColour = fillTo < s;
            return (
              <g key={i}>
                <path d={arc(s, e)} stroke="var(--grey-bar)" strokeWidth={W} fill="none" />
                {hasColour && (
                  <>
                    <path d={arc(s, colouredEnd)} stroke={COLORS[i]} strokeWidth={W} fill="none" />
                    <path d={arc(s, colouredEnd)} stroke="url(#gauge-stripes)" strokeWidth={W} fill="none" />
                  </>
                )}
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <p className="tabular text-[30px] font-medium leading-none tracking-[-0.03em]">{value.toFixed(1)}%</p>
          {caption && <p className="mt-1 text-[12px] text-muted">{caption}</p>}
        </div>
      </div>
    </figure>
  );
}

export function GaugeCard({
  title,
  subtitle,
  value,
  caption,
  headline,
  footnote,
  action,
}: {
  title: string;
  subtitle?: string;
  value: number;
  caption?: string;
  headline?: ReactNode;
  footnote?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      {headline && <div className="mb-4">{headline}</div>}
      <Gauge value={value} label={title} caption={caption} />
      {footnote && <p className="mt-4 text-[12.5px] leading-snug text-ink-2">{footnote}</p>}
    </SectionCard>
  );
}
