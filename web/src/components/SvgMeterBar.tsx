interface SvgMeterBarProps {
  pct: number;
  tone: 'cyan' | 'amber' | 'muted';
  lowFilm?: boolean;
  label: string;
}

/**
 * Pure SVG geometric bar meter (zero inline style attributes -> 100% style-src-attr 'none' compliant).
 */
export function SvgMeterBar({ pct, tone, lowFilm = false, label }: SvgMeterBarProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <svg
      className="meter-svg"
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${label}: ${clamped.toFixed(1)}%`}
    >
      <rect className="meter-track" x={0} y={0} width={100} height={8} rx={2} />
      <rect
        className={lowFilm ? 'meter-fill meter-fill-low' : 'meter-fill'}
        data-tone={tone}
        x={0}
        y={0}
        width={clamped}
        height={8}
        rx={2}
      />
    </svg>
  );
}
