/**
 * Architectural vector editorial schematics for Landing Showcase "THE THREE RULES" dossier cards.
 * Pure SVG geometry (zero raster bloat, infinite sharpness, zero inline styles).
 */

export function RuleSentinelSchematic() {
  return (
    <svg className="schematic-svg" viewBox="0 0 360 190" fill="none" aria-hidden="true">
      <rect width="360" height="190" fill="#E6E1D8" />
      <g stroke="#0F1923" strokeOpacity="0.1" strokeWidth="1">
        <line x1="0" y1="48" x2="360" y2="48" />
        <line x1="0" y1="95" x2="360" y2="95" />
        <line x1="0" y1="142" x2="360" y2="142" />
        <line x1="90" y1="0" x2="90" y2="190" />
        <line x1="180" y1="0" x2="180" y2="190" />
        <line x1="270" y1="0" x2="270" y2="190" />
      </g>
      {/* Architectural 3-site corridor blueprint */}
      <polygon points="48,36 146,36 146,72 178,72 178,122 146,122 146,154 48,154 48,108 82,108 82,82 48,82" fill="#0F1923" fillOpacity="0.08" stroke="#0F1923" strokeWidth="2" />
      <polygon points="212,32 312,32 312,158 212,158 212,118 248,118 248,72 212,72" fill="#0F1923" fillOpacity="0.08" stroke="#0F1923" strokeWidth="2" />
      {/* Freezetime cyan barrier wall */}
      <line x1="180" y1="22" x2="180" y2="168" stroke="#00AEEF" strokeWidth="3" strokeDasharray="8 5" />
      {/* Dominant Sentinel anchor cluster (Site B) */}
      <circle cx="106" cy="128" r="34" fill="#00AEEF" fillOpacity="0.16" stroke="#00AEEF" strokeWidth="2" />
      <circle cx="106" cy="128" r="18" fill="#00AEEF" fillOpacity="0.24" stroke="#00AEEF" strokeWidth="2" />
      <circle cx="106" cy="128" r="5" fill="#00AEEF" />
      {/* Un-anchored site gap highlight (Crimson crosshair) */}
      <rect x="242" y="46" width="56" height="44" fill="#FF4655" fillOpacity="0.1" stroke="#FF4655" strokeWidth="2" strokeDasharray="5 4" />
      <line x1="270" y1="56" x2="270" y2="80" stroke="#FF4655" strokeWidth="2" />
      <line x1="258" y1="68" x2="282" y2="68" stroke="#FF4655" strokeWidth="2" />
      <circle cx="270" cy="68" r="10" stroke="#FF4655" strokeWidth="2" />
      {/* Corner reticle ticks */}
      <path d="M14 26V14H26 M334 14H346V26 M14 164V176H26 M334 176H346V164" stroke="#0F1923" strokeWidth="2" />
    </svg>
  );
}

export function RuleCorridorSchematic() {
  return (
    <svg className="schematic-svg" viewBox="0 0 360 190" fill="none" aria-hidden="true">
      <rect width="360" height="190" fill="#E6E1D8" />
      <g stroke="#0F1923" strokeOpacity="0.1" strokeWidth="1">
        <line x1="0" y1="48" x2="360" y2="48" />
        <line x1="0" y1="95" x2="360" y2="95" />
        <line x1="0" y1="142" x2="360" y2="142" />
        <line x1="120" y1="0" x2="120" y2="190" />
        <line x1="240" y1="0" x2="240" y2="190" />
      </g>
      {/* Corridor geometry */}
      <rect x="34" y="42" width="166" height="106" fill="#0F1923" fillOpacity="0.06" stroke="#0F1923" strokeWidth="2" />
      {/* Calibrated 6.65-deg ballistic cone */}
      <polygon points="62,126 218,52 232,88" fill="#FF4655" fillOpacity="0.18" stroke="#FF4655" strokeWidth="2" />
      <line x1="62" y1="126" x2="224" y2="70" stroke="#FF4655" strokeWidth="3" />
      <circle cx="62" cy="126" r="7" fill="#FF4655" stroke="#0F1923" strokeWidth="2" />
      {/* Protractor arc */}
      <path d="M138 92 A80 80 0 0 1 146 112" stroke="#00AEEF" strokeWidth="2" />
      {/* Class D Overlay Refused hollow ring */}
      <circle cx="292" cy="122" r="28" fill="#ECE8E1" stroke="#0F1923" strokeWidth="2" strokeDasharray="6 4" />
      <line x1="274" y1="104" x2="310" y2="140" stroke="#FF4655" strokeWidth="3" />
      <line x1="310" y1="104" x2="274" y2="140" stroke="#FF4655" strokeWidth="3" />
      {/* Corner reticle ticks */}
      <path d="M14 26V14H26 M334 14H346V26 M14 164V176H26 M334 176H346V164" stroke="#0F1923" strokeWidth="2" />
    </svg>
  );
}

export function RuleOperatorSchematic() {
  return (
    <svg className="schematic-svg" viewBox="0 0 360 190" fill="none" aria-hidden="true">
      <rect width="360" height="190" fill="#E6E1D8" />
      <g stroke="#0F1923" strokeOpacity="0.1" strokeWidth="1">
        <line x1="0" y1="48" x2="360" y2="48" />
        <line x1="0" y1="95" x2="360" y2="95" />
        <line x1="0" y1="142" x2="360" y2="142" />
      </g>
      {/* Left: 4-tier economy step ramp */}
      <rect x="32" y="132" width="28" height="30" fill="#0F1923" fillOpacity="0.22" />
      <rect x="68" y="110" width="28" height="52" fill="#0F1923" fillOpacity="0.42" />
      <rect x="104" y="78" width="28" height="84" fill="#00AEEF" />
      <rect x="140" y="42" width="28" height="120" fill="#FF4655" />
      <line x1="26" y1="162" x2="176" y2="162" stroke="#0F1923" strokeWidth="2" />
      {/* Right: 0-20s Op Outcome Swing descending slope */}
      <polyline points="204,48 266,94 328,144" stroke="#0F1923" strokeWidth="3" />
      <circle cx="204" cy="48" r="8" fill="#FF4655" stroke="#0F1923" strokeWidth="2" />
      <circle cx="266" cy="94" r="7" fill="#0F1923" />
      <circle cx="328" cy="144" r="8" fill="#00AEEF" stroke="#0F1923" strokeWidth="2" />
      {/* Scope crosshair reticle overlay */}
      <circle cx="266" cy="94" r="34" stroke="#0F1923" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 4" />
      <line x1="266" y1="50" x2="266" y2="138" stroke="#0F1923" strokeOpacity="0.18" strokeWidth="1" />
      <path d="M14 26V14H26 M334 14H346V26 M14 164V176H26 M334 176H346V164" stroke="#0F1923" strokeWidth="2" />
    </svg>
  );
}
