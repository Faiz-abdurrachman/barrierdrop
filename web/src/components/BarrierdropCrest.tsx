interface BarrierdropCrestProps {
  className?: string;
}

/**
 * 100% Original Barrierdrop "Dropping Barrier Monolith" tactical crest.
 * Hexagonal obsidian shield split by a descending emerald buy-phase barrier beam
 * and a crimson breach chevron. Zero Riot or Cloud9 trademark motifs.
 */
export function BarrierdropCrest({ className = 'h-7 w-7' }: BarrierdropCrestProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      {/* Sharp hexagonal tactical shield frame */}
      <path
        d="M20 2 L35 9.5 L35 26.5 L20 38 L5 26.5 L5 9.5 Z"
        fill="#071618"
        stroke="#4FD1A5"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      {/* Left armored barrier plate */}
      <path d="M9.5 12.5 L17.5 12.5 L15.5 27.5 L9.5 23.5 Z" fill="#F3F0E8" />
      {/* Right upper armored plate */}
      <path d="M23 12.5 L30.5 12.5 L30.5 19.5 L21.5 19.5 Z" fill="#F3F0E8" />
      {/* Crimson breach accent plate (lower right tactical cut) */}
      <path d="M22.5 22 L30.5 22 L30.5 24 L23.5 29.5 L21 27.5 Z" fill="#C92A32" />
      {/* Descending emerald barrier drop beam + downward chevron tip */}
      <path d="M19.5 6.5 L22.5 6.5 L19.2 31.5 L16.2 28.8 Z" fill="#4FD1A5" />
      <path d="M14.5 28.5 L18.5 34 L22.8 29.5 L19 30.8 Z" fill="#4FD1A5" />
    </svg>
  );
}
