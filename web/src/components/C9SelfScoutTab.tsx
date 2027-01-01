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
import { formatAgentName } from '../lib/valorant';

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
        .map((c) => `${c.player} (${formatAgentName(c.agent)} ${c.operator_rounds} Op/${c.outlaw_rounds} Outlaw)`)
        .join(' and ');
      return `C9 GC Self-Tell (${brief?.display_name}): ${c1.primary_pct.toFixed(1)}% (${c1.primary_count}/${c1.anchor_rounds}) buy-phase Sentinel anchors stack on ${c1.primary_site_label}; sniper economy splits across ${carriersStr}.`;
    }
    if (c1) {
      const top = topCarriers[0];
      const carrierNote = top
        ? `${top.player} carries ${top.operator_share_pct?.toFixed(1) ?? '0'}% of Operator rounds on ${formatAgentName(top.agent)}`
        : 'single-AWPer concentration tracked';
      return `C9 VCT Self-Tell (${brief?.display_name} · ${brief?.telemetry_hz}): ${c1.primary_pct.toFixed(1)}% (${c1.primary_count}/${c1.anchor_rounds}) Sentinel concentration on ${c1.primary_site_label}; ${carrierNote}.`;
    }
    return `Inspect ${team.team_name} defensive habits and sniper economy across verified GRID matches.`;
  })();

  return (
    <div className="space-y-5">
      {/* Cohesive Obsidian-Mist Roster Switcher & Map Selector */}
      <div className="obsidian-mist-band rounded-3xl border border-[var(--border-dark-strong)] p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)] p-1">
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onSwitchRoster('c9_gc');
              }}
              className={`min-h-[38px] rounded-full px-4 text-xs font-bold transition-colors ${
                roster === 'c9_gc'
                  ? 'bg-[var(--mint-brush)] text-[var(--mint-ink)]'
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
              className={`min-h-[38px] rounded-full px-4 text-xs font-bold transition-colors ${
                roster === 'c9_vct'
                  ? 'bg-[var(--signal-crimson)] text-[var(--paper-card)]'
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
                  aria-pressed={active}
                  onClick={() => {
                    playSfx(refused ? 'refused' : 'click');
                    onSelectMap(m.map_name);
                  }}
                  className={`min-h-[38px] rounded-full border px-3.5 font-mono-num text-xs font-semibold transition-colors duration-75 ${
                    active && refused
                      ? 'border-[var(--signal-crimson)] bg-[var(--signal-crimson)] text-[var(--paper-card)]'
                      : active
                        ? 'border-[var(--mint-brush)] bg-[var(--mint-brush)]/15 text-[var(--mint-brush)]'
                        : refused
                          ? 'border-[var(--signal-crimson)]/40 bg-[var(--obsidian-deep)] text-[var(--light-secondary)] hover:border-[var(--signal-crimson)]'
                          : 'border-[var(--border-dark)] bg-[var(--obsidian-deep)] text-[var(--light-secondary)] hover:border-[var(--border-dark-strong)]'
                  }`}
                >
                  {m.display_name} ({m.valid_games}g{refused ? ' · REFUSED' : ''})
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean High-Contrast Self-Tell Alert Strip */}
        <div
          className={`mt-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
            brief?.film_tier === 'REFUSED'
              ? 'border-[var(--signal-crimson)]/40 bg-[var(--signal-crimson)]/15 text-[var(--light-text)]'
              : 'border-[var(--mint-brush)]/25 bg-[var(--obsidian-deep)]/75 text-[var(--light-text)]'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              brief?.film_tier === 'REFUSED' ? 'text-[var(--signal-crimson)]' : 'text-[var(--mint-brush)]'
            }`}
            aria-hidden="true"
          />
          <p className="leading-relaxed">{selfTellSummary}</p>
        </div>
      </div>

      {/* Split War-Table Map + Weathered Parchment Self-Scout Brief */}
      {cad && brief ? (
        <>
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <div className="aspect-square min-h-[340px] overflow-hidden rounded-3xl border border-[var(--border-dark-strong)] bg-[var(--cad-ground)] shadow-xl lg:aspect-auto lg:h-[620px]">
              <BlueprintCanvas
                cad={cad}
                brief={brief}
                activeRule={activeRule}
                showLayer1={true}
                showLayer2={true}
                instanceKey="self-scout"
              />
            </div>

            <div className="dossier-shell rounded-3xl p-5 text-[var(--light-text)] md:p-6">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-dark)] pb-3.5">
                <div>
                  <h2 className="font-epic text-xl font-extrabold uppercase tracking-[0.05em] text-[var(--light-text)] sm:text-2xl">
                    Self-Scout Brief
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--light-muted)]">
                    Tap any rule to isolate it on the map.
                  </p>
                </div>
                <span className="rounded-full border border-[var(--mint-brush)]/30 bg-[var(--obsidian-deep)] px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--mint-brush)]">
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
            <section className="dossier-shell rounded-3xl p-5">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-epic text-base font-extrabold uppercase tracking-[0.06em] text-[var(--light-text)]">
                    Self-Scout Key VOD Rounds
                  </h2>
                  <p className="text-xs text-[var(--light-muted)]">
                    Tap any round to open match context and copyable VOD reference.
                  </p>
                </div>
                <span className="rounded-full border border-[var(--mint-brush)]/30 bg-[var(--obsidian-deep)] px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--mint-brush)]">
                  {brief.key_vod_rounds.length} rounds curated
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {brief.key_vod_rounds.map((v) => (
                  <button
                    key={v.slot}
                    type="button"
                    onClick={() => {
                      playSfx('lock');
                      onOpenVod(v);
                    }}
                    className="dossier-card-slate flex min-h-[72px] flex-col justify-between rounded-2xl p-3.5 text-left transition-colors hover:border-[var(--mint-brush)]"
                  >
                    <div className="font-mono-num text-xs font-bold text-[var(--mint-brush)]">
                      G{v.game_number} · R{v.round_number}
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs leading-snug text-[var(--light-secondary)]">
                      {v.trigger_tag}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="dark-panel rounded-2xl p-8 text-center text-xs text-[var(--light-muted)]">
          Loading {team.team_name} telemetry...
        </div>
      )}
    </div>
  );
}
