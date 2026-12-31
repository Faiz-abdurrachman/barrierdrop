import { useState } from 'react';
import { AlertTriangle, Ban, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import type { LeaguePrecedentData, TeamMapBrief } from '../types/schema';
import { SvgMeterBar } from './SvgMeterBar';

interface BriefCardsProps {
  brief: TeamMapBrief;
  precedent: LeaguePrecedentData;
  activeRule: 'all' | '1' | '2' | '3';
  onSelectRule: (rule: 'all' | '1' | '2' | '3') => void;
  onJumpMap: (mapName: string) => void;
  showDeviationBadge?: boolean;
}

export function BriefCards({
  brief,
  precedent,
  activeRule,
  onSelectRule,
  onJumpMap,
  showDeviationBadge = false,
}: BriefCardsProps) {
  const [showRefusalDetail, setShowRefusalDetail] = useState(false);

  if (brief.film_tier === 'REFUSED') {
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded border border-[var(--accent-amber)]/50 bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2 text-xs font-mono-num uppercase tracking-wider text-[var(--accent-amber)]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>REFUSED · {brief.map_corpus_games} Corpus Games</span>
          </div>
          <h2 className="mt-2 text-base font-semibold text-[var(--text-primary)]">
            Brief withheld on {brief.display_name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {brief.refusal_reason}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3 font-mono-num text-xs">
            <div>
              <div className="text-[var(--text-muted)]">Map Corpus</div>
              <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {brief.map_corpus_games}g
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Team Valid</div>
              <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {brief.valid_games}g
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Def Full-Buy</div>
              <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {brief.def_fb_rounds} rds
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onJumpMap(brief.redirect_map)}
            className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded bg-[var(--accent-cyan)] px-4 text-sm font-semibold text-[#0b0e14] transition-opacity hover:opacity-90"
          >
            Switch to highest-film map ({brief.redirect_map.toUpperCase()})
          </button>
        </div>

        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
          Percentage bars, directional aim corridors, and win-rate deltas stay locked below 10 corpus map games, 2 team games, or 8 full-buy defense rounds. Raw VOD jump pointers remain unlocked below.
        </div>
      </div>
    );
  }

  const isLowFilm = brief.film_tier === 'LOW_FILM';
  const isMediumFilm = brief.film_tier === 'MEDIUM_FILM';
  const c1 = brief.card01_sentinel;
  const c2 = brief.card02_corridors;
  const c3 = brief.card03_operator;

  const avoidArm = brief.is_three_site
    ? precedent.avoid_sentinel.planted_3site
    : precedent.avoid_sentinel.planted_2site;
  const avoidAllFb = brief.is_three_site
    ? precedent.avoid_sentinel.all_fb_first_contact_3site
    : precedent.avoid_sentinel.all_fb_first_contact_2site;
  const opSwing = precedent.operator_economy.timing_swing_0_20s;
  const antiOp = precedent.operator_economy.anti_op_pre_first_kill;

  const toggleRule = (r: '1' | '2' | '3') => onSelectRule(activeRule === r ? 'all' : r);

  return (
    <div className="flex flex-col gap-3">
      {isLowFilm && (
        <div className="flex items-start gap-2.5 rounded border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]" />
          <div>
            <span className="font-mono-num font-semibold text-[var(--accent-amber)]">
              LOW FILM · {brief.valid_games}g · Verify VOD.
            </span>{' '}
            Small team sample on this map. Check raw fractions and inspect linked rounds before calling counters.
          </div>
        </div>
      )}

      {isMediumFilm && (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          <span className="font-mono-num font-semibold text-[var(--accent-amber)]">
            MEDIUM FILM · {brief.valid_games}g · Wider CI.
          </span>{' '}
          Check 95% confidence bands and confirm primary anchor on VOD.
        </div>
      )}

      {/* CARD 01 — Off-Camera Buy-Phase Sentinel Anchor */}
      {c1 && (
        <section
          onClick={() => toggleRule('1')}
          onMouseEnter={() => onSelectRule('1')}
          onMouseLeave={() => onSelectRule('all')}
          className={`cursor-pointer rounded border bg-[var(--bg-surface)] p-3.5 transition-colors ${
            activeRule === '1'
              ? 'border-[var(--accent-cyan)]'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
              01 · Buy-Phase Sentinel Anchor
            </h2>
            <div className="shrink-0 whitespace-nowrap text-right font-mono-num">
              <span className="text-lg font-bold text-[var(--text-primary)]">
                {isLowFilm
                  ? `${c1.primary_count}/${c1.anchor_rounds}`
                  : `${c1.primary_pct.toFixed(1)}%`}
              </span>
              <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">
                {isLowFilm
                  ? `(${c1.primary_pct.toFixed(1)}%)`
                  : `${c1.primary_count}/${c1.anchor_rounds} rds`}
              </span>
            </div>
          </div>

          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Stacks buy-phase Sentinel utility on{' '}
            <strong className="text-[var(--text-primary)]">{c1.primary_site_label}</strong> in{' '}
            {c1.primary_count}/{c1.anchor_rounds} defense rounds (95% CI {c1.primary_ci95[0]}%-
            {c1.primary_ci95[1]}%).
          </p>

          {c1.anchor_rounds >= 20 &&
            c1.sites
              .filter((s) => s.pct < 5.0)
              .map((s) => (
                <div
                  key={`gap-${s.site}`}
                  className="mt-1.5 inline-flex items-center rounded border border-[var(--accent-cyan)]/45 bg-[var(--accent-cyan-soft)] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--accent-cyan)]"
                >
                  Un-anchored gap: {s.label} un-anchored {(100 - s.pct).toFixed(1)}% ({s.count}/
                  {c1.anchor_rounds} def rds)
                </div>
              ))}

          {showDeviationBadge && c1.deviation_vs_league_pp !== null && (
            <div className="mt-1.5 inline-flex items-center rounded border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--accent-amber)]">
              {c1.deviation_vs_league_pp >= 0 ? '+' : ''}
              {c1.deviation_vs_league_pp.toFixed(1)} pp vs {brief.display_name} league median (
              {c1.league_median_pct}%)
            </div>
          )}

          <div className="mt-2.5 space-y-1.5">
            {c1.sites.map((s) => {
              const isDom = s.site === c1.primary_site;
              return (
                <div key={s.site} className="grid grid-cols-[54px_1fr_64px] items-center gap-2 text-xs">
                  <span className="font-mono-num text-[var(--text-secondary)]">{s.label}</span>
                  <SvgMeterBar
                    pct={s.pct}
                    tone={isDom ? 'cyan' : 'muted'}
                    lowFilm={isLowFilm}
                    label={s.label}
                  />
                  <span className="text-right font-mono-num text-[11px] text-[var(--text-muted)]">
                    {isLowFilm ? `${s.count}/${c1.anchor_rounds}` : `${s.pct.toFixed(1)}%`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Strictly Separated Layer 2: Intent-to-Treat First-Contact vs Conditional Post-Plant */}
          <div className="mt-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2.5 py-2 text-[11px]">
            <div className="font-mono-num font-semibold text-[var(--text-muted)]">
              Scope: League-Wide Full-Buy ({brief.is_three_site ? '3-Site' : '2-Site'} · Not Rival-Only)
            </div>
            <div className="mt-0.5 text-[var(--text-secondary)]">
              Intent-to-treat first-contact away from anchor is flat:{' '}
              <span className="font-mono-num text-[var(--text-primary)]">
                {avoidAllFb.delta_pp >= 0 ? '+' : ''}
                {avoidAllFb.delta_pp} pp
              </span>{' '}
              (p={avoidAllFb.p_value.toFixed(3)}, n={avoidAllFb.arm_a_n + avoidAllFb.arm_b_n}). Conditional post-plant conversion once planted &gt;20m away:{' '}
              <strong className="text-[var(--text-primary)]">{avoidArm.arm_a_wr_pct}%</strong> vs{' '}
              {avoidArm.arm_b_wr_pct}% into anchor (
              <span className="font-mono-num text-[var(--accent-cyan)]">
                {avoidArm.delta_pp >= 0 ? '+' : ''}
                {avoidArm.delta_pp} pp
              </span>
              , p={avoidArm.p_value.toFixed(4)}).
            </div>
          </div>
        </section>
      )}

      {/* CARD 02 — 0-20s Calibrated 3D Aim Corridors + Class D Refusal */}
      {c2 && (
        <section
          onClick={() => toggleRule('2')}
          onMouseEnter={() => onSelectRule('2')}
          onMouseLeave={() => onSelectRule('all')}
          className={`cursor-pointer rounded border bg-[var(--bg-surface)] p-3.5 transition-colors ${
            activeRule === '2'
              ? 'border-[var(--accent-amber)]'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[var(--accent-amber)]">
              02 · 0-20s Calibrated Aim Corridor
            </h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              {c2.corridors[0]?.cv_mae_m != null
                ? `CV ±${c2.corridors[0].cv_mae_m}m`
                : brief.telemetry_hz}
            </span>
          </div>

          {c2.corridors.length > 0 ? (
            <div className="mt-2 space-y-2">
              {c2.corridors.slice(0, 2).map((cor) => (
                <div
                  key={cor.ability}
                  className="flex items-center justify-between gap-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs"
                >
                  <div>
                    <div className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {cor.ability}{' '}
                      <span className="font-normal text-[var(--text-muted)]">
                        · {cor.origin_sector} ({cor.cast_count})
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {cor.physics_class === 'A_BALLISTIC_CORRIDOR'
                        ? `Band ${cor.p25_m}m-${cor.p75_m}m · ${cor.med_angle_deg}° cone · CV ±${cor.cv_mae_m}m`
                        : 'Directional cast ray only (no landing guess)'}
                    </div>
                  </div>
                  <span className="shrink-0 rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--accent-amber)]">
                    {cor.kinematic_tag === 'STATIONARY_LINEUP'
                      ? 'STATIC'
                      : cor.kinematic_tag === 'RUN_THROW'
                        ? 'RUN-THROW'
                        : cor.kinematic_tag === '1HZ_UNSTRATIFIED'
                          ? '1HZ'
                          : 'MOVING'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No single Class A or Class C opening cast cleared the 5-cast corridor threshold on this map.
            </p>
          )}

          {/* Explicit Class D Overlay-Decoupled Refusal Row */}
          {c2.refused_overlays.length > 0 && (
            <div className="mt-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRefusalDetail((v) => !v);
                }}
                className="flex w-full items-center justify-between gap-2 text-left text-[var(--text-secondary)]"
              >
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <Ban className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  <span>
                    Overlay-Decoupled Refused ({c2.refused_overlays.map((r) => r.ability).join(', ')})
                  </span>
                </span>
                {showRefusalDetail ? (
                  <ChevronUp className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
              </button>
              {showRefusalDetail && (
                <p className="mt-1.5 border-t border-[var(--border-hairline)] pt-1.5 text-[var(--text-muted)]">
                  Target clicks on phased/map overlays (Astra stars, Omen dark-cover, Clove ruse, Brimstone sky-smoke) decouple from the caster 3D view ray. Barrierdrop plots hollow cast-origin rings and withholds landing zones (exact measured speeds live in Audit Evidence).
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* CARD 03 — Operator Economy Trigger & 0-20s Window */}
      {c3 && (
        <section
          onClick={() => toggleRule('3')}
          onMouseEnter={() => onSelectRule('3')}
          onMouseLeave={() => onSelectRule('all')}
          className={`cursor-pointer rounded border bg-[var(--bg-surface)] p-3.5 transition-colors ${
            activeRule === '3'
              ? 'border-[var(--accent-amber)]'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[var(--accent-amber)]">
              03 · Operator Trigger &amp; 0-20s Window
            </h2>
            <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
              {(c3.networth_curve[3]?.rate_pct ?? 0).toFixed(1)}% at $35k+
            </span>
          </div>

          {c3.team_carriers.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono-num text-[11px]">
              {c3.team_carriers.slice(0, 3).map((p) => (
                <span
                  key={`${p.player}-${p.agent}`}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2 py-0.5 text-[var(--text-secondary)]"
                >
                  <strong className="text-[var(--text-primary)]">{p.player}</strong> ({p.agent}:{' '}
                  {p.operator_rounds} Op
                  {p.outlaw_rounds > 0 ? ` / ${p.outlaw_rounds} Outlaw` : ''})
                </span>
              ))}
            </div>
          )}

          {/* 4-Step Defender NetWorth Curve */}
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {c3.networth_curve.map((b) => (
              <div key={b.band} className="space-y-1">
                <div className="flex items-baseline justify-between font-mono-num text-[10px]">
                  <span className="text-[var(--text-muted)]">{b.band}</span>
                  <span className="text-[var(--text-primary)]">{b.rate_pct.toFixed(0)}%</span>
                </div>
                <SvgMeterBar pct={b.rate_pct} tone="amber" lowFilm={isLowFilm} label={b.band} />
              </div>
            ))}
          </div>

          {/* Full-Buy League 0-20s Op Outcome Swing + Pre-First-Kill Observational Association */}
          <div className="mt-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2.5 py-2 text-[11px]">
            <div className="font-mono-num text-[var(--text-secondary)]">
              0-20s Op Swing (n={opSwing.n_fb_op_rounds} FB): Early kill{' '}
              <strong className="text-[var(--accent-amber)]">{opSwing.early_kill_0_20s.def_wr_pct}%</strong> → Denied{' '}
              <strong className="text-[var(--text-primary)]">{opSwing.denied_0_20s.def_wr_pct}%</strong> → Punished 0-25s{' '}
              <strong className="text-[var(--accent-cyan)]">{opSwing.punished_0_25s.def_wr_pct}%</strong> Def WR.
            </div>
            <div className="mt-0.5 text-[var(--text-muted)]">
              {precedent.operator_economy.anti_op_survives_debiasing
                ? `Pre-first-kill >=3 anti-Op util: ${antiOp.delta_pp >= 0 ? '+' : ''}${antiOp.delta_pp} pp Atk WR (p=${antiOp.p_value.toFixed(4)}${antiOp.q_value_bh != null ? `, q=${antiOp.q_value_bh.toFixed(4)}` : ''}; observational — variable [0, min(20s, t_fk)] exposure caveat).`
                : `De-biased pre-first-kill >=3 util delta: ${antiOp.delta_pp >= 0 ? '+' : ''}${antiOp.delta_pp} pp (p=${antiOp.p_value.toFixed(3)}, logged as null in Audit Evidence).`}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
