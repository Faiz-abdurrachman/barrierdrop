interface SvgMeterBarProps {
  pct: number;
  tone: 'cyan' | 'crimson' | 'navy' | 'muted';
  lowFilm?: boolean;
  label: string;
}

const SEGMENTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Pure SVG 10-segment tactical block meter (zero inline styles -> 100% style-src-attr 'none' compliant).
 */
export function SvgMeterBar({ pct, tone, lowFilm = false, label }: SvgMeterBarProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <svg
      className="meter-svg"
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${label}: ${clamped.toFixed(1)}%`}
    >
      {SEGMENTS.map((idx) => {
        const segStart = idx * 10;
        const fillRatio = Math.max(0, Math.min(1, (clamped - segStart) / 10));
        const x = idx * 10 + 0.6;
        const w = 8.4;
        return (
          <g key={idx}>
            <rect className="meter-track" x={x} y={1} width={w} height={8} />
            {fillRatio > 0 && (
              <rect
                className={lowFilm ? 'meter-fill meter-fill-low' : 'meter-fill'}
                data-tone={tone}
                x={x}
                y={1}
                width={Number((w * fillRatio).toFixed(2))}
                height={8}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
