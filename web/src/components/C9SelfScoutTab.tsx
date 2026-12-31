import { AlertTriangle } from 'lucide-react';
import type {
  CadMapData,
  KeyVodRound,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
  TeamMapBrief,
} from '../types/schema';
import { BlueprintCanvas } from './BlueprintCanvas';
import { BriefCards } from './BriefCards';
import { playSfx } from '../lib/sfx';

interface C9SelfScoutTabProps {
  roster: 'c9_gc' | 'c9_vct';
  onSwitchRoster: (r: 'c9_gc' | 'c9_vct') => void;
  team: TeamBriefData;
  brief: TeamMapBrief | null;
  cad: CadMapData | null;
  precedent: LeaguePrecedentData;
  manifest: ManifestData;
  selectedMap: string;
  onSelectMap: (mapName: string) => void;
  activeRule: 'all' | '1' | '2' | '3';
  onSelectRule: (rule: 'all' | '1' | '2' | '3') => void;
  onOpenVod: (vod: KeyVodRound) => void;
}

export function C9SelfScoutTab({
  roster,
  onSwitchRoster,
  team,
  brief,
  cad,
  precedent,
  selectedMap,
  onSelectMap,
  activeRule,
  onSelectRule,
  onOpenVod,
}: C9SelfScoutTabProps) {
  const availableMaps = Object.values(team.maps).sort((a, b) => b.valid_games - a.valid_games);
  const c1 = brief?.card01_sentinel;
  const topCarriers = team.sniper_carriers_all_maps.slice(0, 3);

  const selfTellSummary = (() => {
    if (brief?.film_tier === 'REFUSED') {
      return `${team.team_name} on ${brief.display_name} (${brief.valid_games}g) triggers the corpus hard-refusal gate (<10 map games). Switch to Haven for full self-scout metrics.`;
    }
    if (roster === 'c9_gc' && c1) {
      const carriersStr = topCarriers
        .slice(0, 2)
        .map((c) => `${c.player} (${c.agent} ${c.operator_rounds} Op/${c.outlaw_rounds} Outlaw)`)
        .join(' and ');
      return `C9 GC Self-Tell (${brief?.display_name}): ${c1.primary_pct.toFixed(1)}% (${c1.primary_count}/${c1.anchor_rounds}) buy-phase Sentinel anchors stack on ${c1.primary_site_label}; sniper economy splits across ${carriersStr}.`;
    }
    if (c1) {
      const top = topCarriers[0];
      const carrierNote = top
        ? `${top.player} carries ${top.operator_share_pct?.toFixed(1) ?? '0'}% of Operator rounds on ${top.agent}`
        : 'single-AWPer concentration tracked';
      return `C9 VCT Self-Tell (${brief?.display_name} · ${brief?.telemetry_hz}): ${c1.primary_pct.toFixed(1)}% (${c1.primary_count}/${c1.anchor_rounds}) Sentinel concentration on ${c1.primary_site_label}; ${carrierNote}.`;
    }
    return `Inspect ${team.team_name} defensive structure and sniper economy splits across verified GRID matches.`;
  })();

  return (
    <div className="space-y-4">
      {/* VCT-Style Roster Switcher & Map Strip (Tactical Navy) */}
      <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border border-[var(--border-dark-strong)] bg-[var(--ink-navy-deep)] p-1">
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onSwitchRoster('c9_gc');
              }}
              className={`min-h-[40px] px-4 font-display text-lg font-bold uppercase tracking-wider ${
                roster === 'c9_gc'
                  ? 'bg-[var(--c9-cyan)] text-[var(--ink-navy)]'
                  : 'text-[var(--light-secondary)] hover:text-[var(--light-text)]'
              }`}
            >
              Cloud9 GC · 5Hz
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onSwitchRoster('c9_vct');
              }}
              className={`min-h-[40px] px-4 font-display text-lg font-bold uppercase tracking-wider ${
                roster === 'c9_vct'
                  ? 'bg-[var(--signal-crimson)] text-[var(--bone-paper)]'
                  : 'text-[var(--light-secondary)] hover:text-[var(--light-text)]'
              }`}
            >
              Cloud9 VCT · 1Hz
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {availableMaps.map((m) => {
              const active = m.map_name === selectedMap;
              const refused = m.film_tier === 'REFUSED';
              return (
                <button
                  key={m.map_name}
                  type="button"
                  onClick={() => {
                    playSfx(refused ? 'refused' : 'click');
                    onSelectMap(m.map_name);
                  }}
                  className={`min-h-[40px] border px-3 font-mono-num text-xs font-semibold ${
                    active && refused
                      ? 'border-[var(--signal-crimson)] bg-[var(--signal-crimson)] text-[var(--bone-paper)]'
                      : active
                        ? 'border-[var(--c9-cyan)] bg-[var(--c9-cyan-soft)] text-[var(--c9-cyan)]'
                        : refused
                          ? 'border-[var(--signal-crimson)]/40 bg-[var(--ink-navy)] text-[var(--light-secondary)] hover:border-[var(--signal-crimson)]'
                          : 'border-[var(--border-dark)] bg-[var(--ink-navy)] text-[var(--light-secondary)] hover:border-[var(--border-dark-strong)]'
                  }`}
                >
                  {m.display_name} ({m.valid_games}g{refused ? ' · REFUSED' : ''})
                </button>
              );
            })}
          </div>
        </div>

        {/* High-Contrast Self-Tell Alert Strip */}
        <div
          className={`mt-3 flex items-start gap-2.5 border px-3.5 py-2.5 text-xs ${
            brief?.film_tier === 'REFUSED'
              ? 'border-[var(--signal-crimson)] bg-[var(--signal-crimson-soft)] text-[var(--light-text)]'
              : 'border-[var(--c9-cyan)]/45 bg-[var(--c9-cyan-soft)] text-[var(--light-text)]'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              brief?.film_tier === 'REFUSED' ? 'text-[var(--signal-crimson)]' : 'text-[var(--c9-cyan)]'
            }`}
          />
          <p className="leading-relaxed">{selfTellSummary}</p>
        </div>
      </div>

      {/* Dual-Material War-Table (Left Navy CAD) x Tactical Dossier (Right Warm Bone Paper) */}
      {cad && brief ? (
        <>
          <div className="grid grid-cols-1 overflow-hidden border border-[var(--border-dark-strong)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="aspect-square max-h-[560px] overflow-hidden bg-[var(--cad-ground)] lg:aspect-auto lg:h-[580px]">
              <BlueprintCanvas
                cad={cad}
                brief={brief}
                activeRule={activeRule}
                showLayer1={true}
                showLayer2={true}
                instanceKey="self-scout"
              />
            </div>

            <div className="border-t-2 border-[var(--signal-crimson)] bg-[var(--bone-paper)] p-4 text-[var(--ink-text)] md:p-5 lg:border-l-2 lg:border-t-0">
              <div className="mb-3 flex items-baseline justify-between border-b border-[var(--border-bone)] pb-2.5">
                <h2 className="font-display text-3xl font-extrabold uppercase leading-none text-[var(--ink-text)]">
                  Self-Scout Dossier
                </h2>
                <span className="font-mono-num text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                  {team.team_name} · {brief.display_name}
                </span>
              </div>
              <BriefCards
                brief={brief}
                precedent={precedent}
                activeRule={activeRule}
                onSelectRule={onSelectRule}
                onJumpMap={onSelectMap}
                showDeviationBadge={true}
              />
            </div>
          </div>

          {brief.key_vod_rounds.length > 0 && (
            <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] px-4 py-3">
              <div className="mb-2 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--light-muted)]">
                Self-Scout Key VOD Rounds (Click to inspect summary jump pointer)
              </div>
              <div className="flex flex-wrap gap-2">
                {brief.key_vod_rounds.map((v) => (
                  <button
                    key={v.slot}
                    type="button"
                    onClick={() => {
                      playSfx('lock');
                      onOpenVod(v);
                    }}
                    className="min-h-[44px] border border-[var(--border-dark-strong)] bg-[var(--ink-navy)] px-3 py-1.5 text-left font-mono-num text-xs text-[var(--light-secondary)] hover:border-[var(--c9-cyan)] hover:text-[var(--light-text)]"
                  >
                    <span className="font-bold text-[var(--c9-cyan)]">
                      G{v.game_number} · R{v.round_number}
                    </span>{' '}
                    · {v.trigger_tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-8 text-center font-mono-num text-xs text-[var(--light-muted)]">
          Loading {team.team_name} telemetry...
        </div>
      )}
    </div>
  );
}
