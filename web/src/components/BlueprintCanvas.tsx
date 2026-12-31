import { memo, useEffect, useState } from 'react';
import type { BallisticOrRayCorridor, CadMapData, TeamMapBrief } from '../types/schema';
import { formatAbility } from '../lib/valorant';
import { playSfx } from '../lib/sfx';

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

interface MapReadout {
  id: string;
  phase: string;
  title: string;
  detail: string;
  tone: 'mint' | 'crimson' | 'muted';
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
  const [selectedReadout, setSelectedReadout] = useState<MapReadout | null>(null);

  useEffect(() => {
    setSelectedReadout(null);
  }, [cad.map_name, brief?.display_name, brief?.valid_games]);

  const isRefused = brief?.film_tier === 'REFUSED';
  const idSuffix = `${cad.map_name}-${compact ? 'c' : 'm'}-${instanceKey}`;
  const hatchId = `cad-hatch-${idSuffix}`;
  const siteHatchId = `cad-site-hatch-${idSuffix}`;
  const arrowId = `cad-arrow-${idSuffix}`;

  const selectPin = (item: MapReadout) => {
    if (compact) return;
    playSfx('click');
    setSelectedReadout((prev) => (prev?.id === item.id ? null : item));
  };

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
          aria-label={`${cad.display_name} VALORANT 60cm tactical map`}
        >
          <defs>
            <pattern id={hatchId} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line className="cad-hatch-line" x1={0} y1={0} x2={0} y2={16} />
            </pattern>
            <pattern id={siteHatchId} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line className="cad-site-hatch-line" x1={0} y1={0} x2={0} y2={12} />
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
              <text x={36} y={102} className="cad-watermark">
                {cad.display_name.toUpperCase()} // {isRefused ? 'REFUSED' : '60CM'}
              </text>
            </g>
          )}

          {/* Base Architectural CAD Floor Depth Shadow, Floor Hulls & Cover Pillars (Zero Riot PNGs) */}
          <g aria-label="Tactical arena geometry">
            {!compact &&
              cad.floor_paths.map((d, i) => <path key={`fl-sh-${i}`} d={d} className="cad-floor-shadow" />)}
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

          {/* Layer 1: Spike Plant Zones (Site A/B/C), Glowing Buy-Phase Barriers & Sentinel Clusters */}
          <g className="cad-layer-1" aria-label="Buy-phase spike sites and barrier wall">
            {cad.site_hulls.map((sh) => {
              const isHighlighted = highlightSector === sh.label;
              return (
                <g key={sh.id}>
                  <path d={sh.d} fill={`url(#${siteHatchId})`} />
                  <path d={sh.d} className="cad-site-hull" strokeWidth={isHighlighted ? 4 : 2.2} />
                  <text x={sh.cx} y={sh.cy + 7} className="cad-site-label">
                    {sh.label.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* Glowing VALORANT Buy-Phase Energy Barrier Walls */}
            {cad.barrier_paths.map((d, i) => (
              <g key={`br-${i}`}>
                <path d={d} className="cad-barrier-glow" />
                <path d={d} className="cad-barrier" />
              </g>
            ))}

            {/* Card 01 Defender Buy-Phase Sentinel Anchor Clusters (Tap/Click Interactive!) */}
            {!isRefused &&
              brief?.card01_sentinel?.anchor_clusters.map((ac) => {
                const rOuter = 18 + Math.min(34, ac.round_share_pct * 0.42);
                const placeLeft = ac.svg_x > 760;
                const labelX = placeLeft ? ac.svg_x - rOuter - 8 : ac.svg_x + rOuter + 8;
                const siteStat = brief.card01_sentinel?.sites.find((s) => s.site === ac.site);
                const readoutId = `anchor-${ac.site}`;
                const isSelected = selectedReadout?.id === readoutId;
                return (
                  <g
                    key={`ac-${ac.site}`}
                    className={compact ? undefined : 'cad-hit-target'}
                    data-selected={isSelected ? 'true' : 'false'}
                    onClick={() =>
                      selectPin({
                        id: readoutId,
                        phase: 'BUY PHASE (0:30)',
                        title: `${ac.label} Sentinel Anchor · ${ac.round_share_pct.toFixed(1)}%`,
                        detail: siteStat
                          ? `${siteStat.count} of ${brief.card01_sentinel?.anchor_rounds ?? 0} defense rounds anchored here before barrier drop.`
                          : `Primary buy-phase Sentinel utility cluster on ${ac.label}.`,
                        tone: ac.round_share_pct < 5 ? 'crimson' : 'mint',
                      })
                    }
                  >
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

          {/* Defender Spawn / Attacker Spawn / Mid Tactical Callouts */}
          <g aria-label="Spawn and lane callouts">
            {cad.sector_labels
              .filter((s) => !s.id.startsWith('SITE_'))
              .map((sec) => {
                const lower = sec.label.toLowerCase();
                const isDef = lower.includes('def');
                const isAtk = lower.includes('atk');
                return (
                  <text
                    key={sec.id}
                    x={sec.x}
                    y={sec.y}
                    className={`cad-sector-label ${isDef ? 'cad-spawn-def' : isAtk ? 'cad-spawn-atk' : ''}`}
                  >
                    {isDef ? 'DEF SPAWN' : isAtk ? 'ATK SPAWN' : sec.label.toUpperCase()}
                  </text>
                );
              })}
          </g>

          {/* Layer 2: Opening 0-20s Calibrated Aim Corridors + Class D Hollow Origin Rings (Tap Interactive!) */}
          {!isRefused && brief?.card02_corridors && (
            <g className="cad-layer-2" aria-label="Opening 0-20s calibrated aim corridors">
              {brief.card02_corridors.corridors.map((cor, idx) => {
                const rayLen = Math.max(44, Math.min(180, cor.p25_svg));
                const tx = cor.svg_ox + cor.svg_ux * rayLen;
                const ty = cor.svg_oy + cor.svg_uy * rayLen;
                const isStatic = cor.kinematic_tag === 'STATIONARY_LINEUP';
                const meta = formatAbility(cor.ability);
                const readoutId = `cor-${cor.ability}-${idx}`;
                const isSelected = selectedReadout?.id === readoutId;
                return (
                  <g
                    key={readoutId}
                    className={compact ? undefined : 'cad-hit-target'}
                    data-selected={isSelected ? 'true' : 'false'}
                    onClick={() =>
                      selectPin({
                        id: readoutId,
                        phase: '0-20s OPENING (1:40-1:20)',
                        title: `${meta.name} (${meta.agent} · ${meta.role})`,
                        detail: `${cor.cast_count} casts from ${cor.origin_sector} · ${
                          cor.physics_class === 'A_BALLISTIC_CORRIDOR'
                            ? `${cor.p25_m}-${cor.p75_m}m ballistic band (${cor.med_angle_deg}° cone)`
                            : 'directional aim ray (landing point withheld)'
                        }.`,
                        tone: 'crimson',
                      })
                    }
                  >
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
                      r={8}
                      className={isStatic ? 'cad-origin-static' : 'cad-origin-run'}
                    />
                  </g>
                );
              })}

              {/* Class D Overlay-Decoupled Casts: Hollow Cast-Origin Ring ONLY (Zero Fake Landing Dot!) */}
              {brief.card02_corridors.refused_overlays.map((ov, idx) => {
                const meta = formatAbility(ov.ability);
                const readoutId = `ov-${ov.ability}-${idx}`;
                const isSelected = selectedReadout?.id === readoutId;
                return (
                  <g
                    key={readoutId}
                    className={compact ? undefined : 'cad-hit-target'}
                    data-selected={isSelected ? 'true' : 'false'}
                    onClick={() =>
                      selectPin({
                        id: readoutId,
                        phase: 'OVERLAY REFUSED',
                        title: `${meta.name} (${meta.agent} · ${meta.role})`,
                        detail: `Map-overlay cast origin (${ov.cast_count} casts). Landing zone withheld by physics contract.`,
                        tone: 'muted',
                      })
                    }
                  >
                    <circle cx={ov.svg_ox} cy={ov.svg_oy} r={13} className="cad-refused-ring" />
                    <line x1={ov.svg_ox - 5} y1={ov.svg_oy - 5} x2={ov.svg_ox + 5} y2={ov.svg_oy + 5} stroke="var(--light-muted)" strokeWidth={2} />
                    <line x1={ov.svg_ox + 5} y1={ov.svg_oy - 5} x2={ov.svg_ox - 5} y2={ov.svg_oy + 5} stroke="var(--light-muted)" strokeWidth={2} />
                  </g>
                );
              })}
            </g>
          )}

          {/* CAD Title Block Stamp placed strictly in empty bottom-right zone (zero Def Spawn overlap!) */}
          {cad.observed_corridors_only && (
            <g aria-label="Observed corridors stamp">
              <rect x={474} y={928} width={492} height={44} rx={8} fill="#071618" stroke="#C92A32" strokeWidth={2} />
              <text x={492} y={956} fill="#ff868d" fontFamily="JetBrains Mono, monospace" fontSize={17} fontWeight={700}>
                OBSERVED CORRIDORS ONLY · {cad.valid_games} CORPUS GAMES
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Interactive Mobile + Desktop Readout Bar & Map Legend (Screen Only) */}
      {!compact && (
        <div className="no-print border-t border-[var(--border-dark)] bg-[var(--obsidian-elev)]/95">
          {selectedReadout ? (
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-dark)] bg-[var(--obsidian-deep)]/90 px-4 py-2.5 text-xs">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono-num text-[10px] font-bold uppercase tracking-wider ${
                      selectedReadout.tone === 'crimson'
                        ? 'text-[#ff868d]'
                        : selectedReadout.tone === 'mint'
                          ? 'text-[var(--mint-brush)]'
                          : 'text-[var(--light-muted)]'
                    }`}
                  >
                    {selectedReadout.phase}
                  </span>
                  <span className="font-bold text-[var(--light-text)]">{selectedReadout.title}</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--light-secondary)]">
                  {selectedReadout.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReadout(null)}
                className="shrink-0 rounded-full border border-[var(--border-dark-strong)] px-2.5 py-1 font-mono-num text-[10px] font-semibold text-[var(--light-secondary)] hover:border-[var(--mint-brush)] hover:text-[var(--light-text)]"
              >
                Clear
              </button>
            </div>
          ) : (
            !isRefused && (
              <div className="border-b border-[var(--border-dark)] bg-[var(--obsidian-deep)]/60 px-4 py-2 font-mono-num text-[11px] text-[var(--light-muted)]">
                Tap any site circle or red utility arrow on the map to inspect exact VALORANT cast telemetry.
              </div>
            )
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2 font-mono-num text-[11px] text-[var(--light-secondary)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--c9-cyan)] bg-[var(--c9-cyan-soft)]" />
                Buy-phase Sentinel
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-[var(--mint-brush)]" />
                Barrier wall
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--signal-crimson)]" />
                0-20s utility ray
              </span>
            </div>
            <span className="text-[10px] uppercase tracking-wider text-[var(--light-muted)]">
              60cm original CAD · Zero Riot PNGs
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
