interface BarrierdropCrestProps {
  className?: string;
}

/**
 * 100% Original Barrierdrop geometric split-barrier monolith crest.
 * Zero Riot or Cloud9 trademark motifs.
 */
export function BarrierdropCrest({ className = 'h-7 w-7' }: BarrierdropCrestProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <polygon points="4,4 16,4 12,32 4,32" fill="#ECE8E1" />
      <polygon points="21,4 32,4 32,20 18,20" fill="#ECE8E1" />
      <polygon points="17.5,2 21,2 15.5,34 12,34" fill="#00AEEF" />
      <polygon points="18,23 32,23 32,32 16.5,32" fill="#FF4655" />
    </svg>
  );
}
