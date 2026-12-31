import type { ValorantRole } from '../lib/valorant';

interface IconProps {
  className?: string;
}

/** Original crisp tactical role glyphs inspired by VALORANT class archetypes (zero copyrighted assets). */
export function ValorantRoleIcon({ role, className = 'h-3.5 w-3.5' }: { role: ValorantRole; className?: string }) {
  if (role === 'Sentinel') {
    return (
      <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
        <path
          d="M10 2L17 5.2V10.5C17 14.3 14 17.2 10 18.5C6 17.2 3 14.3 3 10.5V5.2L10 2Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M10 6V14M6.5 10H13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (role === 'Controller') {
    return (
      <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
        <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2.5" />
        <circle cx="10" cy="10" r="2.5" fill="currentColor" />
      </svg>
    );
  }
  if (role === 'Duelist') {
    return (
      <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
        <path d="M10 2L14 10L10 18L6 10L10 2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <circle cx="10" cy="10" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  // Initiator: radar pulse / flash burst
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2V5M10 15V18M2 10H5M15 10H18M4.5 4.5L6.8 6.8M13.2 13.2L15.5 15.5M15.5 4.5L13.2 6.8M6.8 13.2L4.5 15.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
}

/** Original sleek sniper rifle silhouette for Operator (4,700¤) & Outlaw (2,400¤) callouts. */
export function SniperRifleIcon({ className = 'h-3.5 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 14" fill="none" className={className} aria-hidden="true">
      <path
        d="M2 7.5H12L14.5 5.2H22L23.5 6.8H34V8.4H24L22.5 9.8H16.5L14.5 12.2H11.5L12.8 9.2H6.5L4.5 11.2H2V7.5Z"
        fill="currentColor"
      />
      <rect x="14" y="2.2" width="7" height="2" rx="0.8" fill="currentColor" />
    </svg>
  );
}

/** Original geometric spike beacon icon for Site A/B/C plant zones. */
export function SpikeBeaconIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M10 2L16 12L10 18L4 12L10 2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="10" cy="11" r="2" fill="currentColor" />
    </svg>
  );
}
