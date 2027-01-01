import { useState } from 'react';
import { AlertTriangle, ArrowRight, Ban, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import type { LeaguePrecedentData, TeamMapBrief } from '../types/schema';
import { formatAbility, formatAgentName, formatCredBand } from '../lib/valorant';
import { SniperRifleIcon, SpikeBeaconIcon, ValorantRoleIcon } from './ValorantIcons';
import { SvgMeterBar } from './SvgMeterBar';
import { playSfx } from '../lib/sfx';

interface BriefCardsProps {
  brief: TeamMapBrief;
  precedent: LeaguePrecedentData;
  activeRule: 'all' | '1' | '2' | '3';
  onSelectRule: (rule: 'all' | '1' | '2' | '3') => void;
  onJumpMap?: (mapName: string) => void;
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
  const [showRule1Stats, setShowRule1Stats] = useState(false);
  const [showRule3Stats, setShowRule3Stats] = useState(false);

  const toggleRule = (r: '1' | '2' | '3') => {
    playSfx('click');
    onSelectRule(activeRule === r ? 'all' : r);
  };

  // HARD REFUSAL STATE (e.g. Summit 3g < 10 corpus minimum)
  if (brief.film_tier === 'REFUSED') {
    return (
      <div className="space-y-4">
        <section className="dossier-card-refused rounded-2xl p-5 text-[var(--light-text)] sm:p-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--signal-crimson)]/60 bg-[var(--signal-crimson)]/15 px-3.5 py-1 font-mono-num text-xs font-bold text-[#ff9ca1]">
            <ShieldAlert className="h-4 w-4 text-[var(--signal-crimson)]" aria-hidden="true" />
            <span>REFUSED · {brief.map_corpus_games} Corpus Games</span>
          </div>

          <h2 className="font-display mt-4 text-2xl font-extrabold leading-tight text-[var(--light-text)]">
            Brief withheld on {brief.display_name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--light-secondary)]">
            {brief.refusal_reason}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/85 p-3.5 font-mono-num text-xs">
            <div>
              <div className="text-[10px] font-medium text-[var(--light-muted)]">Map Corpus</div>
              <div className="mt-0.5 text-base font-bold text-[var(--light-text)]">{brief.map_corpus_games}g</div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--light-muted)]">Team Valid</div>
              <div className="mt-0.5 text-base font-bold text-[var(--light-text)]">{brief.valid_games}g</div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--light-muted)]">Def Full-Buy</div>
              <div className="mt-0.5 text-base font-bold text-[var(--light-text)]">{brief.def_fb_rounds} rds</div>
            </div>
          </div>

          {brief.redirect_map && onJumpMap && (
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onJumpMap(brief.redirect_map!);
              }}
              className="brush-ribbon-crimson mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-6 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
            >
              <span>Switch to highest-film map ({brief.redirect_map.toUpperCase()})</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </section>

        <div className="rounded-2xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/75 p-4 text-xs leading-relaxed text-[var(--light-secondary)]">
          Percentages, aim corridors, and win-rate deltas stay locked below 10 corpus map games, 2 team games, or 8 full-buy defense rounds. Raw VOD jump slots remain accessible below.
        </div>
      </div>
    );
  }

  const c1 = brief.card01_sentinel;
  const c2 = brief.card02_corridors;
  const c3 = brief.card03_operator;
  const isLowFilm = brief.film_tier === 'LOW_FILM';
  const avoidArm = brief.is_three_site
    ? precedent.avoid_sentinel.planted_3site
    : precedent.avoid_sentinel.planted_2site;
  const avoidAllFb = brief.is_three_site
    ? precedent.avoid_sentinel.all_fb_first_contact_3site
    : precedent.avoid_sentinel.all_fb_first_contact_2site;
  const opSwing = precedent.operator_economy.timing_swing_0_20s;
  const antiOp = precedent.operator_economy.anti_op_pre_first_kill;

  return (
    <div className="space-y-4">
      {/* Sample-size honesty banner on LOW_FILM or MEDIUM_FILM */}
      {(brief.film_tier === 'LOW_FILM' || brief.film_tier === 'MEDIUM_FILM') && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
            isLowFilm
              ? 'border-[var(--signal-crimson)]/45 bg-[var(--signal-crimson)]/12 text-[#ffb2b6]'
              : 'border-[var(--mint-brush)]/25 bg-[var(--obsidian-deep)]/85 text-[var(--light-secondary)]'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--signal-crimson)]" aria-hidden="true" />
          <span>
            <strong className="font-mono-num text-[var(--light-text)]">
              {brief.film_tier.replace('_', ' ')} ({brief.valid_games}g):
            </strong>{' '}
            {isLowFilm
              ? 'Raw counts lead percentages. Confirm key VOD rounds before match-calling.'
              : 'Moderate sample size. Confirm primary anchor on VOD before locking strat.'}
          </span>
        </div>
      )}

      {/* CARD 01: Buy-Phase Sentinel Anchor */}
      {c1 && (
        <section
          onClick={() => toggleRule('1')}
          onMouseEnter={() => onSelectRule('1')}
          onMouseLeave={() => onSelectRule('all')}
          className={`dossier-card-emerald cursor-pointer rounded-2xl p-5 text-[var(--light-text)] ${
            activeRule === '1' ? 'ring-2 ring-[var(--mint-brush)]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--mint-brush)]">
                <ValorantRoleIcon role="Sentinel" className="h-3.5 w-3.5 shrink-0" />
                <span>01 · Buy-Phase Sentinel Anchor</span>
              </h2>
              <div className="mt-1 font-mono-num text-[10px] font-medium uppercase tracking-wider text-[var(--light-muted)]">
                Buy Phase 0:30 · Alarmbot / Trapwire / Turret
              </div>
            </div>
            <div className="shrink-0 whitespace-nowrap text-right">
              <span className="font-display text-2xl font-extrabold leading-none text-[var(--light-text)]">
                {isLowFilm ? `${c1.primary_count}/${c1.anchor_rounds}` : `${c1.primary_pct.toFixed(1)}%`}
              </span>
              <span className="ml-1.5 font-mono-num text-[11px] font-medium text-[var(--light-muted)]">
                {isLowFilm ? `(${c1.primary_pct.toFixed(1)}%)` : `${c1.primary_count}/${c1.anchor_rounds} rds`}
              </span>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[var(--light-secondary)]">
            Stacks buy-phase traps on{' '}
            <strong className="font-bold text-[var(--light-text)]">{c1.primary_site_label}</strong> in{' '}
            {c1.primary_count} of {c1.anchor_rounds} defense rounds.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {c1.anchor_rounds >= 20 &&
              c1.sites
                .filter((s) => s.pct < 5.0)
                .map((s) => (
                  <div
                    key={`gap-${s.site}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--signal-crimson)]/45 bg-[var(--signal-crimson)]/14 px-3 py-1 font-mono-num text-[11px] font-semibold text-[#ff9ca1]"
                  >
                    <SpikeBeaconIcon className="h-3 w-3 shrink-0 text-[var(--signal-crimson)]" />
                    <span>
                      Un-anchored gap: {s.label} un-anchored {(100 - s.pct).toFixed(1)}% ({s.count}/
                      {c1.anchor_rounds} def rds)
                    </span>
                  </div>
                ))}

            {showDeviationBadge && c1.deviation_vs_league_pp !== null && (
              <div className="inline-flex items-center rounded-full border border-[var(--mint-brush)]/40 bg-[var(--mint-brush)]/12 px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--mint-brush)]">
                {c1.deviation_vs_league_pp >= 0 ? '+' : ''}
                {c1.deviation_vs_league_pp.toFixed(1)} pp vs league median ({c1.league_median_pct}%)
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2.5">
            {c1.sites.map((s) => {
              const isDom = s.site === c1.primary_site;
              return (
                <div key={s.site} className="grid grid-cols-[54px_1fr_56px] items-center gap-3 text-xs">
                  <span className={`font-semibold ${isDom ? 'text-[var(--mint-brush)]' : 'text-[var(--light-secondary)]'}`}>
                    {s.label}
                  </span>
                  <SvgMeterBar
                    pct={s.pct}
                    tone={isDom ? 'cyan' : 'navy'}
                    lowFilm={isLowFilm}
                    label={s.label}
                  />
                  <span className="text-right font-mono-num text-[11px] font-semibold text-[var(--light-text)]">
                    {isLowFilm ? `${s.count}/${c1.anchor_rounds}` : `${s.pct.toFixed(1)}%`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[var(--border-dark)] pt-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSfx('click');
                setShowRule1Stats((v) => !v);
              }}
              className="flex w-full items-center justify-between text-left text-[11px] font-semibold text-[var(--light-muted)] transition-colors hover:text-[var(--light-text)]"
            >
              <span>
                League post-plant lift: +{avoidArm.delta_pp} pp away from anchor (95% CI {c1.primary_ci95[0]}%-
                {c1.primary_ci95[1]}%)
              </span>
              {showRule1Stats ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
            {showRule1Stats && (
              <p className="mt-2.5 rounded-xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/90 p-3 text-[11px] leading-relaxed text-[var(--light-secondary)]">
                League-wide full-buy ({brief.is_three_site ? '3-site' : '2-site'}): intent-to-treat first-contact away from anchor is flat ({avoidAllFb.delta_pp >= 0 ? '+' : ''}
                {avoidAllFb.delta_pp} pp, p={avoidAllFb.p_value.toFixed(3)}, n=
                {avoidAllFb.arm_a_n + avoidAllFb.arm_b_n}). Once planted &gt;20m away from anchor, post-plant conversion rises to{' '}
                <strong className="text-[var(--light-text)]">{avoidArm.arm_a_wr_pct}%</strong> vs {avoidArm.arm_b_wr_pct}% into anchor (p=
                {avoidArm.p_value.toFixed(4)}).
              </p>
            )}
          </div>
        </section>
      )}

      {/* CARD 02: 0-20s Calibrated Aim Corridor */}
      {c2 && (
        <section
          onClick={() => toggleRule('2')}
          onMouseEnter={() => onSelectRule('2')}
          onMouseLeave={() => onSelectRule('all')}
          className={`dossier-card-crimson cursor-pointer rounded-2xl p-5 text-[var(--light-text)] ${
            activeRule === '2' ? 'ring-2 ring-[var(--signal-crimson)]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff8f96]">
                <ValorantRoleIcon role="Initiator" className="h-3.5 w-3.5 shrink-0 text-[var(--signal-crimson)]" />
                <span>02 · 0-20s Calibrated Aim Corridor</span>
              </h2>
              <div className="mt-1 font-mono-num text-[10px] font-medium uppercase tracking-wider text-[var(--light-muted)]">
                Round Clock 1:40 - 1:20 · Opening Utility Rays
              </div>
            </div>
            <span className="rounded-full border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/85 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--light-secondary)]">
              {c2.corridors[0]?.cv_mae_m != null ? `CV ±${c2.corridors[0].cv_mae_m}m` : brief.telemetry_hz}
            </span>
          </div>

          {c2.corridors.length > 0 ? (
            <div className="mt-3.5 space-y-2.5">
              {c2.corridors.slice(0, 2).map((cor) => {
                const meta = formatAbility(cor.ability);
                return (
                  <div
                    key={cor.ability}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/80 px-3.5 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-[var(--light-text)]">
                        <ValorantRoleIcon role={meta.role} className="h-3.5 w-3.5 shrink-0 text-[#ff8f96]" />
                        <span>{meta.name}</span>
                        <span className="font-mono-num text-[11px] font-medium text-[var(--light-muted)]">
                          · {meta.agent} · {cor.origin_sector} ({cor.cast_count})
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--light-secondary)]">
                        {cor.physics_class === 'A_BALLISTIC_CORRIDOR'
                          ? `Band ${cor.p25_m}m-${cor.p75_m}m · ${cor.med_angle_deg}° ballistic cone`
                          : 'Directional cast ray only (no landing guess)'}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)] px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--light-secondary)]">
                      {cor.kinematic_tag === 'STATIONARY_LINEUP'
                        ? 'STATIC'
                        : cor.kinematic_tag === 'RUN_THROW'
                          ? 'RUN-THROW'
                          : cor.kinematic_tag === '1HZ_UNSTRATIFIED'
                            ? '1HZ'
                            : 'MOVING'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs text-[var(--light-muted)]">
              No opening utility cast reached the 5-cast threshold on this map.
            </p>
          )}

          {/* Explicit Class D Overlay-Decoupled Refusal Note */}
          {c2.refused_overlays.length > 0 && (
            <div className="mt-3.5 rounded-xl border border-[var(--signal-crimson)]/30 bg-[var(--signal-crimson)]/10 px-3.5 py-2.5 text-[11px]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSfx('click');
                  setShowRefusalDetail((v) => !v);
                }}
                className="flex w-full items-center justify-between gap-2 text-left font-semibold text-[#ff9ca1]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Ban className="h-3.5 w-3.5 shrink-0 text-[var(--signal-crimson)]" aria-hidden="true" />
                  <span>
                    Overlay-Decoupled Refused (
                    {c2.refused_overlays.map((r) => formatAbility(r.ability).name).join(', ')})
                  </span>
                </span>
                {showRefusalDetail ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
              {showRefusalDetail && (
                <p className="mt-2 rounded-lg border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/90 p-2.5 leading-relaxed text-[var(--light-secondary)]">
                  Map-overlay abilities (Astra Stars, Omen Dark Cover, Clove Ruse, Brimstone Sky Smoke, Tejo Guided Salvo) decouple from the player 3D view ray. Barrierdrop plots hollow cast-origin rings and withholds landing guesses.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* CARD 03: Operator Trigger & 0-20s Window */}
      {c3 && (
        <section
          onClick={() => toggleRule('3')}
          onMouseEnter={() => onSelectRule('3')}
          onMouseLeave={() => onSelectRule('all')}
          className={`dossier-card-crimson cursor-pointer rounded-2xl p-5 text-[var(--light-text)] ${
            activeRule === '3' ? 'ring-2 ring-[var(--signal-crimson)]' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff8f96]">
                <SniperRifleIcon className="h-3.5 w-6 shrink-0 text-[var(--signal-crimson)]" />
                <span>03 · Operator Trigger &amp; 0-20s Window</span>
              </h2>
              <div className="mt-1 font-mono-num text-[10px] font-medium uppercase tracking-wider text-[var(--light-muted)]">
                Operator 4,700¤ · Outlaw 2,400¤ · Team Economy Curve
              </div>
            </div>
            <span className="shrink-0 whitespace-nowrap font-display text-2xl font-extrabold leading-none text-[var(--light-text)]">
              {(c3.networth_curve[3]?.rate_pct ?? 0).toFixed(1)}%{' '}
              <span className="font-mono-num text-[11px] font-medium text-[var(--light-muted)]">at 35k+¤</span>
            </span>
          </div>

          {c3.team_carriers.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-2 text-[11px]">
              {c3.team_carriers.slice(0, 3).map((p) => (
                <span
                  key={`${p.player}-${p.agent}`}
                  className="rounded-full border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/85 px-3 py-1 font-mono-num text-[var(--light-secondary)]"
                >
                  <strong className="font-bold text-[var(--light-text)]">{p.player}</strong> ({formatAgentName(p.agent)}:{' '}
                  {p.operator_rounds} Op
                  {p.outlaw_rounds > 0 ? ` / ${p.outlaw_rounds} Outlaw` : ''})
                </span>
              ))}
            </div>
          )}

          {/* 4-Step Defender VALORANT Credit Curve */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {c3.networth_curve.map((b, idx) => {
              const cred = formatCredBand(b.band);
              return (
                <div
                  key={b.band}
                  className="space-y-1.5 rounded-xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/70 p-2.5"
                >
                  <div className="flex items-baseline justify-between gap-1 font-mono-num text-[11px]">
                    <span className="truncate font-bold text-[var(--light-secondary)]">{cred.tierLabel}</span>
                    <span className="shrink-0 font-bold text-[var(--light-text)]">{b.rate_pct.toFixed(0)}%</span>
                  </div>
                  <div className="font-mono-num text-[9.5px] leading-none text-[var(--light-muted)]">
                    {cred.shortCred}
                  </div>
                  <SvgMeterBar
                    pct={b.rate_pct}
                    tone={idx >= 2 ? 'crimson' : 'navy'}
                    lowFilm={isLowFilm}
                    label={`${cred.tierLabel} ${cred.shortCred}`}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[var(--border-dark)] pt-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSfx('click');
                setShowRule3Stats((v) => !v);
              }}
              className="flex w-full items-center justify-between gap-2 text-left text-[11px] font-semibold text-[var(--light-secondary)] transition-colors hover:text-[var(--light-text)]"
            >
              <span>
                0-20s Op swing:{' '}
                <strong className="text-[#ff8f96]">{opSwing.early_kill_0_20s.def_wr_pct}%</strong>{' '}
                early kill → <strong className="text-[var(--light-text)]">{opSwing.denied_0_20s.def_wr_pct}%</strong> denied →{' '}
                <strong className="text-[var(--mint-brush)]">{opSwing.punished_0_25s.def_wr_pct}%</strong> punished
              </span>
              {showRule3Stats ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
            {showRule3Stats && (
              <p className="mt-2.5 rounded-xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/90 p-3 text-[11px] leading-relaxed text-[var(--light-secondary)]">
                Observational association (not causal proof): pre-first-kill anti-Op util (&gt;=3 casts while 5v5 alive) is associated with{' '}
                <strong className="text-[var(--light-text)]">
                  {antiOp.delta_pp >= 0 ? '+' : ''}
                  {antiOp.delta_pp} pp
                </strong>{' '}
                attack WR ({antiOp.arm_a_wr_pct}% vs {antiOp.arm_b_wr_pct}%, p={antiOp.p_value.toFixed(4)}
                {antiOp.q_value_bh != null ? `, BH q=${antiOp.q_value_bh.toFixed(4)}` : ''}).
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
