import { memo } from 'react';
import type { BallisticOrRayCorridor, CadMapData, TeamMapBrief } from '../types/schema';

interface BlueprintCanvasProps {
  cad: CadMapData;
  brief: TeamMapBrief | null;
  activeRule: 'all' | '1' | '2' | '3';
  showLayer1: boolean;
  showLayer2: boolean;
  highlightSector?: string | null;
  compact?: boolean;
  instanceKey?: string;
}

function buildConePath(cor: BallisticOrRayCorridor): string {
  const halfAngleRad = ((cor.med_angle_deg ?? 6.5) * Math.PI) / 180;
  const rInner = Math.max(12, Math.min(180, cor.p25_svg));
  const rOuter = Math.max(rInner + 18, Math.min(240, cor.p75_svg));
  const baseAngle = Math.atan2(cor.svg_uy, cor.svg_ux);
  const a1 = baseAngle - halfAngleRad;
  const a2 = baseAngle + halfAngleRad;

  const x1i = cor.svg_ox + Math.cos(a1) * rInner;
  const y1i = cor.svg_oy + Math.sin(a1) * rInner;
  const x1o = cor.svg_ox + Math.cos(a1) * rOuter;
  const y1o = cor.svg_oy + Math.sin(a1) * rOuter;
  const x2o = cor.svg_ox + Math.cos(a2) * rOuter;
  const y2o = cor.svg_oy + Math.sin(a2) * rOuter;
  const x2i = cor.svg_ox + Math.cos(a2) * rInner;
  const y2i = cor.svg_oy + Math.sin(a2) * rInner;

  return `M${x1i.toFixed(1)} ${y1i.toFixed(1)} L${x1o.toFixed(1)} ${y1o.toFixed(1)} L${x2o.toFixed(1)} ${y2o.toFixed(1)} L${x2i.toFixed(1)} ${y2i.toFixed(1)} Z`;
}

export const BlueprintCanvas = memo(function BlueprintCanvas({
  cad,
  brief,
  activeRule,
  showLayer1,
  showLayer2,
  highlightSector = null,
  compact = false,
  instanceKey = 'main',
}: BlueprintCanvasProps) {
  const isRefused = brief?.film_tier === 'REFUSED';
  const idSuffix = `${cad.map_name}-${compact ? 'c' : 'm'}-${instanceKey}`;
  const hatchId = `cad-hatch-${idSuffix}`;
  const arrowId = `cad-arrow-${idSuffix}`;

  return (
    <div className={`flex h-full w-full flex-col select-none ${compact ? 'bg-[var(--cad-ground)]' : 'war-table-grid'}`}>
      <div className="relative min-h-0 flex-1">
        <svg
          className="cad-svg"
          viewBox={cad.viewbox}
          data-active-rule={activeRule}
          data-hide-l1={showLayer1 ? 'false' : 'true'}
          data-hide-l2={showLayer2 ? 'false' : 'true'}
          role="img"
          aria-label={`${cad.display_name} CAD tactical blueprint`}
        >
          <defs>
            <pattern id={hatchId} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line className="cad-hatch-line" x1={0} y1={0} x2={0} y2={16} />
            </pattern>
            <marker id={arrowId} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--cad-corridor-accent)" />
            </marker>
          </defs>

          {compact && <rect x={0} y={0} width={1000} height={1000} fill="var(--cad-ground)" />}

          {/* Corner Tactical Reticles & Oversized Ghost Map Watermark (screen War-Table mode) */}
          {!compact && (
            <g aria-hidden="true">
              <path className="cad-reticle" d="M22 56V22H56 M944 22H978V56 M22 944V978H56 M944 978H978V944" />
              <text x={36} y={108} className="cad-watermark">
                {cad.display_name.toUpperCase()} // {isRefused ? 'REFUSED' : '60CM'}
              </text>
            </g>
          )}

          {/* Base Architectural CAD Floor & Pillars (valorant-api oriented, zero Riot PNGs) */}
          <g aria-label="CAD floor geometry">
            {cad.floor_paths.map((d, i) => (
              <path key={`fl-${i}`} d={d} className="cad-floor" />
            ))}
            {cad.pillar_paths.map((d, i) => (
              <path key={`pl-${i}`} d={d} className="cad-pillar" />
            ))}
            {cad.corridor_paths.map((d, i) => (
              <path key={`cr-${i}`} d={d} className="cad-corridor-obs" />
            ))}
          </g>

          {/* 45-degree Architectural Hatch Overlay on REFUSED / Sparse Maps (Summit n=3) */}
          {(isRefused || cad.observed_corridors_only) && (
            <rect x={0} y={0} width={1000} height={1000} fill={`url(#${hatchId})`} opacity={isRefused ? 0.65 : 0.28} />
          )}

          {/* Grounded Site A / B / C Hulls & Freezetime Barriers */}
          <g className="cad-layer-1" aria-label="Buy-phase sites and barrier">
            {cad.site_hulls.map((sh) => {
              const isHighlighted = highlightSector === sh.label;
              return (
                <g key={sh.id}>
                  <path
                    d={sh.d}
                    className="cad-site-hull"
                    strokeWidth={isHighlighted ? 4 : 2}
                  />
                  <text x={sh.cx} y={sh.cy + 7} className="cad-site-label">
                    {sh.label.toUpperCase()}
                  </text>
                </g>
              );
            })}
            {cad.barrier_paths.map((d, i) => (
              <path key={`br-${i}`} d={d} className="cad-barrier" />
            ))}

            {/* Card 01 Defender Buy-Phase Sentinel Anchor Clusters (side-offset halo label prevents Site overlap) */}
            {!isRefused &&
              brief?.card01_sentinel?.anchor_clusters.map((ac) => {
                const rOuter = 18 + Math.min(34, ac.round_share_pct * 0.42);
                const placeLeft = ac.svg_x > 760;
                const labelX = placeLeft ? ac.svg_x - rOuter - 8 : ac.svg_x + rOuter + 8;
                return (
                  <g key={`ac-${ac.site}`}>
                    <circle cx={ac.svg_x} cy={ac.svg_y} r={rOuter} className="cad-anchor-ring" />
                    <circle cx={ac.svg_x} cy={ac.svg_y} r={5.5} className="cad-anchor-core" />
                    <text
                      x={labelX}
                      y={ac.svg_y + 6}
                      textAnchor={placeLeft ? 'end' : 'start'}
                      className="cad-pct-label"
                    >
                      {ac.round_share_pct.toFixed(0)}%
                    </text>
                  </g>
                );
              })}
          </g>

          {/* Neutral Non-Site Sector Labels (Mid, Def Spawn, Atk Spawn) */}
          <g aria-label="Neutral geometric sectors">
            {cad.sector_labels
              .filter((s) => !s.id.startsWith('SITE_'))
              .map((sec) => (
                <text key={sec.id} x={sec.x} y={sec.y} className="cad-sector-label">
                  {sec.label}
                </text>
              ))}
          </g>

          {/* Layer 2: Opening 0-20s Calibrated Aim Corridors + Class D Hollow Origin Rings */}
          {!isRefused && brief?.card02_corridors && (
            <g className="cad-layer-2" aria-label="Calibrated opening aim corridors">
              {brief.card02_corridors.corridors.map((cor, idx) => {
                const rayLen = Math.max(44, Math.min(180, cor.p25_svg));
                const tx = cor.svg_ox + cor.svg_ux * rayLen;
                const ty = cor.svg_oy + cor.svg_uy * rayLen;
                const isStatic = cor.kinematic_tag === 'STATIONARY_LINEUP';
                return (
                  <g key={`cor-${cor.ability}-${idx}`}>
                    {cor.physics_class === 'A_BALLISTIC_CORRIDOR' && (
                      <path d={buildConePath(cor)} className="cad-corridor-cone" />
                    )}
                    <line
                      x1={cor.svg_ox}
                      y1={cor.svg_oy}
                      x2={tx}
                      y2={ty}
                      className="cad-corridor-ray"
                      markerEnd={`url(#${arrowId})`}
                    />
                    <circle
                      cx={cor.svg_ox}
                      cy={cor.svg_oy}
                      r={7.5}
                      className={isStatic ? 'cad-origin-static' : 'cad-origin-run'}
                    />
                  </g>
                );
              })}

              {/* Class D Overlay-Decoupled Casts: Hollow Cast-Origin Ring ONLY (Zero Fake Landing Dot!) */}
              {brief.card02_corridors.refused_overlays.map((ov, idx) => (
                <g key={`ov-${ov.ability}-${idx}`}>
                  <circle cx={ov.svg_ox} cy={ov.svg_oy} r={13} className="cad-refused-ring" />
                  <line x1={ov.svg_ox - 5} y1={ov.svg_oy - 5} x2={ov.svg_ox + 5} y2={ov.svg_oy + 5} stroke="var(--light-muted)" strokeWidth={2} />
                  <line x1={ov.svg_ox + 5} y1={ov.svg_oy - 5} x2={ov.svg_ox - 5} y2={ov.svg_oy + 5} stroke="var(--light-muted)" strokeWidth={2} />
                </g>
              ))}
            </g>
          )}

          {/* CAD Title Block Stamp placed strictly in empty bottom-right zone (zero Def Spawn overlap!) */}
          {cad.observed_corridors_only && (
            <g aria-label="Observed corridors stamp">
              <rect x={474} y={928} width={492} height={44} fill="#0F1923" stroke="#FF4655" strokeWidth={2} />
              <text x={492} y={956} fill="#FF4655" fontFamily="JetBrains Mono, monospace" fontSize={17} fontWeight={700}>
                OBSERVED CORRIDORS ONLY · {cad.valid_games} CORPUS GAMES
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Dedicated Non-Overlapping Footer Legend Strip (screen view only) */}
      {!compact && (
        <div className="no-print flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-[var(--border-dark)] bg-[var(--ink-navy-elev)] px-3.5 py-2 font-mono-num text-[11px] text-[var(--light-secondary)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 border border-[var(--c9-cyan)] bg-[var(--c9-cyan-soft)]" />
              Buy-phase Sentinel cluster
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[var(--signal-crimson)]" />
              0-20s aim corridor (solid=static / ring=run)
            </span>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-[var(--light-muted)]">
            valorant-api affine · 60cm CAD · Zero Riot PNGs
          </span>
        </div>
      )}
    </div>
  );
});
