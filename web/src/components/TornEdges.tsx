interface TornSeamProps {
  /** Color of the lower/incoming band rendered as the jagged organic edge. */
  fillClass: string;
  /** Optional flip vertically so the ragged edge bites upward or downward. */
  flip?: boolean;
  /** Optional variant path for visual variety across bands. */
  variant?: 'a' | 'b';
}

const SEAM_PATH_A =
  'M0,56 L0,30 L28,24 L54,34 L88,18 L124,29 L162,14 L198,27 L236,12 L278,24 L318,9 L364,25 L408,14 L452,29 L496,11 L542,26 L588,16 L632,28 L678,8 L724,22 L768,14 L816,27 L862,10 L908,24 L956,15 L1002,29 L1048,12 L1096,26 L1144,9 L1192,23 L1238,16 L1284,28 L1332,12 L1378,25 L1412,18 L1440,26 L1440,56 Z';

const SEAM_PATH_B =
  'M0,56 L0,22 L34,32 L72,15 L112,28 L154,10 L196,24 L240,17 L286,31 L330,12 L378,26 L426,9 L472,22 L520,14 L568,30 L616,11 L664,25 L712,16 L760,29 L808,9 L856,23 L904,13 L952,28 L1000,11 L1048,26 L1096,17 L1144,31 L1192,12 L1240,24 L1288,10 L1336,27 L1384,15 L1418,24 L1440,19 L1440,56 Z';

export function TornBandSeam({ fillClass, flip = false, variant = 'a' }: TornSeamProps) {
  return (
    <div
      className={`pointer-events-none relative z-10 w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        className={`block h-8 w-full sm:h-11 md:h-14 ${fillClass}`}
      >
        <path d={variant === 'a' ? SEAM_PATH_A : SEAM_PATH_B} />
      </svg>
    </div>
  );
}

/** Ragged sumi-ink mountain ridge rising out of parchment into the obsidian footer (Dota 2 VP Gaming tribute). */
export function InkMountainRidge() {
  return (
    <div className="pointer-events-none relative z-10 -mb-px w-full overflow-hidden leading-none" aria-hidden="true">
      <svg
        viewBox="0 0 1440 128"
        preserveAspectRatio="none"
        className="block h-16 w-full fill-[var(--obsidian-deep)] sm:h-24 md:h-28"
      >
        <path d="M0,128 L0,96 L36,88 L74,94 L112,72 L148,80 L192,56 L232,68 L274,48 L312,62 L364,44 L408,58 L452,32 L494,46 L538,24 L582,42 L624,18 L668,36 L712,12 L754,30 L798,22 L842,40 L888,26 L936,48 L982,36 L1026,58 L1074,44 L1122,64 L1168,52 L1216,74 L1264,62 L1312,82 L1358,74 L1404,90 L1440,84 L1440,128 Z" />
      </svg>
    </div>
  );
}

interface RegionEmblemProps {
  kind: 'haven' | 'self-scout' | 'summit';
  className?: string;
}

/** 100% Original Barrierdrop Heraldic-Tactical Vector Crests (Zero Riot/C9 Trademarks). */
export function RegionEmblem({ kind, className = 'h-24 w-24' }: RegionEmblemProps) {
  if (kind === 'haven') {
    // Three-Site Monolith Citadel Crest
    return (
      <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <path
          d="M60 8 L98 28 L98 76 L60 112 L22 76 L22 28 Z"
          stroke="#132526"
          strokeWidth="4"
          fill="none"
        />
        <path d="M60 18 L89 34 L89 72 L60 100 L31 72 L31 34 Z" fill="#132526" />
        {/* Three site pillars (A, B, C) split by an angled buy-phase barrier */}
        <rect x="40" y="42" width="8" height="34" fill="#EDE7DB" />
        <rect x="56" y="32" width="8" height="46" fill="#58C8A4" />
        <rect x="72" y="42" width="8" height="34" fill="#EDE7DB" />
        <path d="M35 84 L86 33" stroke="#B9262A" strokeWidth="4.5" strokeLinecap="square" />
        <path d="M56 12 L60 4 L64 12 Z" fill="#B9262A" />
      </svg>
    );
  }

  if (kind === 'self-scout') {
    // Twin-Feed 5Hz/1Hz Diamond Radar Crest
    return (
      <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <path d="M60 8 L108 60 L60 112 L12 60 Z" stroke="#132526" strokeWidth="4" />
        <path d="M60 20 L96 60 L60 100 L24 60 Z" fill="#132526" />
        <circle cx="60" cy="60" r="21" stroke="#58C8A4" strokeWidth="3" strokeDasharray="6 4" />
        <circle cx="60" cy="60" r="10" stroke="#EDE7DB" strokeWidth="2.5" />
        <circle cx="60" cy="60" r="4" fill="#58C8A4" />
        <path d="M60 28 L60 42 M60 78 L60 92 M28 60 L42 60 M78 60 L92 60" stroke="#EDE7DB" strokeWidth="3" />
        <path d="M60 60 L79 41" stroke="#B9262A" strokeWidth="3.5" />
      </svg>
    );
  }

  // Summit: Shattered Honesty Shield Crest
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <path d="M26 20 L94 20 L94 64 C94 88 74 103 60 112 C46 103 26 88 26 64 Z" fill="#132526" />
      <path d="M20 14 L100 14 L100 66 C100 92 78 108 60 118 C42 108 20 92 20 66 Z" stroke="#B9262A" strokeWidth="3.5" />
      {/* Sharp refusal fracture slash */}
      <path d="M36 84 L55 56 L47 52 L84 30" stroke="#EDE7DB" strokeWidth="5" strokeLinecap="square" />
      <path d="M40 34 L80 74" stroke="#B9262A" strokeWidth="5" strokeLinecap="square" />
      <circle cx="60" cy="54" r="22" stroke="#B9262A" strokeWidth="3" strokeDasharray="5 4" />
    </svg>
  );
}
