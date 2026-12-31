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
      {/* Roster Toggle & Map Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5">
        <div className="inline-flex rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-1">
          <button
            type="button"
            onClick={() => onSwitchRoster('c9_gc')}
            className={`min-h-[40px] rounded px-3.5 text-xs font-semibold transition-colors ${
              roster === 'c9_gc'
                ? 'bg-[var(--accent-cyan)] text-[#0b0e14]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Cloud9 GC · 5Hz
          </button>
          <button
            type="button"
            onClick={() => onSwitchRoster('c9_vct')}
            className={`min-h-[40px] rounded px-3.5 text-xs font-semibold transition-colors ${
              roster === 'c9_vct'
                ? 'bg-[var(--accent-amber)] text-[#0b0e14]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Cloud9 VCT · 1Hz
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {availableMaps.map((m) => {
            const active = m.map_name === selectedMap;
            return (
              <button
                key={m.map_name}
                type="button"
                onClick={() => onSelectMap(m.map_name)}
                className={`min-h-[40px] rounded border px-2.5 font-mono-num text-xs ${
                  active
                    ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {m.display_name} ({m.valid_games}g{m.film_tier === 'REFUSED' ? ' · REFUSED' : ''})
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Self-Tell Alert Bar */}
      <div className="flex items-start gap-2.5 rounded border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" />
        <p className="leading-relaxed">{selfTellSummary}</p>
      </div>

      {/* Identical 60/40 CAD + 3-Card Grammar (with League Deviation Delta pills active) */}
      {cad && brief ? (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="aspect-square max-h-[680px] overflow-hidden rounded border border-[var(--border-hairline)] bg-[var(--cad-ground)] lg:aspect-auto lg:min-h-[560px]">
              <BlueprintCanvas
                cad={cad}
                brief={brief}
                activeRule={activeRule}
                showLayer1={true}
                showLayer2={true}
              />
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

          {brief.key_vod_rounds.length > 0 && (
            <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5">
              <div className="mb-2 font-mono-num text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Self-Scout Key VOD Rounds (Click to inspect summary jump pointer)
              </div>
              <div className="flex flex-wrap gap-2">
                {brief.key_vod_rounds.map((v) => (
                  <button
                    key={v.slot}
                    type="button"
                    onClick={() => onOpenVod(v)}
                    className="min-h-[44px] rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3 py-1.5 text-left font-mono-num text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)]"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">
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
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
          Select a map with recorded matches to inspect Cloud9 self-scout telemetry.
        </div>
      )}
    </div>
  );
}
