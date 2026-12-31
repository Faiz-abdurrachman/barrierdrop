import { ArrowUpRight, Crosshair, Layers, ShieldAlert, ShieldCheck, Target } from 'lucide-react';
import type {
  AuditMetricsData,
  CadMapData,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
} from '../types/schema';
import { BlueprintCanvas } from './BlueprintCanvas';
import {
  RuleCorridorSchematic,
  RuleOperatorSchematic,
  RuleSentinelSchematic,
} from './RuleSchematics';
import { playSfx } from '../lib/sfx';

interface LandingShowcaseProps {
  manifest: ManifestData;
  precedent: LeaguePrecedentData;
  audit: AuditMetricsData | null;
  heroTeam: TeamBriefData;
  heroCad: CadMapData;
  c9GcTeam: TeamBriefData | null;
  summitCad: CadMapData | null;
  onEnterBrief: (opts?: { teamId?: string; mapName?: string; rule?: 'all' | '1' | '2' | '3' }) => void;
  onEnterSelfScout: (mapName?: string) => void;
  onEnterAudit: () => void;
}

export function LandingShowcase({
  manifest,
  precedent,
  audit,
  heroTeam,
  heroCad,
  c9GcTeam,
  summitCad,
  onEnterBrief,
  onEnterSelfScout,
  onEnterAudit,
}: LandingShowcaseProps) {
  const heroBrief = heroTeam.maps[manifest.default_hero.map_name] ?? null;
  const c9HavenBrief = c9GcTeam?.maps['haven'] ?? null;
  const c9SummitBrief = c9GcTeam?.maps['summit'] ?? null;

  const siteAGap = heroBrief?.card01_sentinel?.sites.find((s) => s.pct < 5.0);
  const unanchoredPct = siteAGap ? (100 - siteAGap.pct).toFixed(1) : null;
  const opCurve = precedent.operator_economy.networth_curve;
  const opSwing = precedent.operator_economy.timing_swing_0_20s;
  const c9HavenPrimary = c9HavenBrief?.card01_sentinel;

  return (
    <div className="w-full">
      {/* SECTION 1: ATMOSPHERIC TACTICAL NAVY HERO STAGE */}
      <section className="relative overflow-hidden bg-[var(--ink-navy)] text-[var(--light-text)]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 py-10 md:px-8 md:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:py-16">
          <div className="space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 border border-[var(--border-dark-strong)] bg-[var(--ink-navy-elev)] px-3 py-1.5 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--light-secondary)]">
              <span className="h-2 w-2 bg-[var(--signal-crimson)]" aria-hidden="true" />
              <span>Official GRID Telemetry</span>
              <span className="text-[var(--light-muted)]">·</span>
              <span className="text-[var(--c9-cyan)]">
                {manifest.corpus_summary.valid_series_processed} Valid Series
              </span>
              <span className="text-[var(--light-muted)]">·</span>
              <span>{manifest.corpus_summary.valid_rounds_parsed.toLocaleString()} Rounds</span>
            </div>

            <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.92] tracking-tight text-[var(--light-text)] sm:text-7xl lg:text-[84px]">
              See what the <span className="text-[var(--c9-cyan)]">camera</span> misses
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--light-secondary)] md:text-lg">
              Broadcast VALORANT VODs follow one of ten players, hiding buy-phase Sentinel setups before the round barrier drops. Barrierdrop compiles{' '}
              <strong className="font-semibold text-[var(--light-text)]">
                {manifest.corpus_summary.valid_finished_games.toLocaleString()} pro games
              </strong>{' '}
              into one-page, three-rule tactical briefs on original 60cm CAD maps — with strict statistical refusals whenever physics or sample size cannot back a call.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterBrief({
                    teamId: manifest.default_hero.team_id,
                    mapName: manifest.default_hero.map_name,
                    rule: 'all',
                  });
                }}
                className="chamfer-sm inline-flex min-h-[50px] items-center gap-2 bg-[var(--signal-crimson)] px-6 font-display text-xl font-bold uppercase tracking-wider text-[var(--bone-paper)] transition-colors hover:bg-[var(--signal-crimson-dark)]"
              >
                <span>Open Live Brief</span>
                <ArrowUpRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterSelfScout('haven');
                }}
                className="chamfer-sm inline-flex min-h-[50px] items-center gap-2 border-2 border-[var(--c9-cyan)] bg-[var(--ink-navy-elev)] px-6 font-display text-xl font-bold uppercase tracking-wider text-[var(--c9-cyan)] transition-colors hover:bg-[var(--c9-cyan)] hover:text-[var(--ink-navy)]"
              >
                <ShieldCheck className="h-5 w-5" />
                <span>Explore C9 Self-Scout</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-dark)] pt-4 font-mono-num text-xs text-[var(--light-secondary)]">
              <span>{manifest.corpus_summary.public_teams_exported} VCT/GC Teams</span>
              <span className="text-[var(--c9-cyan)]" aria-hidden="true">◆</span>
              <span>{manifest.corpus_summary.maps_total} Original 60cm CAD Maps</span>
              <span className="text-[var(--signal-crimson)]" aria-hidden="true">◆</span>
              <span>Zero Login · Zero Riot PNGs</span>
            </div>
          </div>

          {/* Bespoke 3D Isometric Arena Diorama + Original Tactical Strategist Plate */}
          <div className="hero-plate-frame chamfer-md">
            <img
              src="/art/hero-diorama-operative.webp"
              alt="Barrierdrop 3D isometric tactical arena diorama with electric cyan buy-phase barriers, crimson 3D trajectory arcs, and an original tactical strategist holding a briefing slate"
              className="hero-plate-img"
              width={1280}
              height={960}
            />
            <div className="flex items-center justify-between border-t border-[var(--border-dark)] bg-[var(--ink-navy-deep)] px-4 py-2 font-mono-num text-[11px] text-[var(--light-muted)]">
              <span>WAR-TABLE PROTOCOL // 5Hz 3D RAY + 1Hz NEAREST</span>
              <span className="text-[var(--c9-cyan)]">ZERO LLM GUESSWORK</span>
            </div>
          </div>
        </div>
      </section>

      {/* 51-DEGREE ARCHITECTURAL SEAM: TACTICAL NAVY -> WARM BONE PAPER */}
      <div className="seam-dark-to-bone" aria-hidden="true" />

      {/* SECTION 2: THE THREE RULES (WARM BONE PAPER — VERTICAL DOSSIER CARDS) */}
      <section className="bg-[var(--bone-paper)] py-12 text-[var(--ink-text)] md:py-16">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-bone)] pb-6 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-[var(--ink-text)] md:text-6xl">
                The Three Rules
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)] md:text-base">
                Coaches prepping overnight cannot hand players forty charts before a ten-minute huddle. Every match brief is hard-capped to three callable rules backed by deterministic telemetry.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onEnterAudit();
              }}
              className="chamfer-sm inline-flex min-h-[44px] shrink-0 items-center gap-2 border border-[var(--ink-navy)] bg-[var(--bone-card)] px-4 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-text)] hover:bg-[var(--ink-navy)] hover:text-[var(--bone-paper)]"
            >
              <Layers className="h-4 w-4" />
              <span>Inspect Audit Proofs</span>
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Rule 01 Vertical Dossier Card */}
            <article className="chamfer-md flex flex-col justify-between border-2 border-[var(--border-bone)] bg-[var(--bone-card)] transition-colors hover:border-[var(--ink-navy)]">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-bone)] px-5 py-3.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-num text-sm font-bold text-[var(--signal-crimson)]">01</span>
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--ink-text)]">
                      Sentinel Anchor
                    </h3>
                  </div>
                  <Target className="h-5 w-5 text-[var(--c9-cyan-dark)]" />
                </div>
                <div className="border-b border-[var(--border-bone)]">
                  <RuleSentinelSchematic />
                </div>
                <div className="p-5">
                  <div className="font-display text-4xl font-extrabold leading-none text-[var(--ink-text)]">
                    {unanchoredPct ? `${unanchoredPct}%` : 'BUY-PHASE'}{' '}
                    <span className="font-mono-num text-xs font-bold uppercase text-[var(--signal-crimson-dark)]">
                      {siteAGap ? `${siteAGap.label} Gap` : 'Freezetime Traps'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Extracts off-camera buy-phase Sentinel setups grounded to Site A/B/C hulls, flags sub-5% un-anchored gaps, and separates flat intent-to-treat first-contact from conditional post-plant lift (+{precedent.avoid_sentinel.planted_3site.delta_pp} pp on 3-site maps).
                  </p>
                </div>
              </div>
              <div className="border-t border-[var(--border-bone)] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    onEnterBrief({ rule: '1' });
                  }}
                  className="inline-flex min-h-[40px] w-full items-center justify-between font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-text)] hover:text-[var(--signal-crimson-dark)]"
                >
                  <span>Isolate Rule 01 on Haven</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>

            {/* Rule 02 Vertical Dossier Card */}
            <article className="chamfer-md flex flex-col justify-between border-2 border-[var(--border-bone)] bg-[var(--bone-card)] transition-colors hover:border-[var(--ink-navy)]">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-bone)] px-5 py-3.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-num text-sm font-bold text-[var(--signal-crimson)]">02</span>
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--ink-text)]">
                      3D Aim Corridor
                    </h3>
                  </div>
                  <Crosshair className="h-5 w-5 text-[var(--signal-crimson)]" />
                </div>
                <div className="border-b border-[var(--border-bone)]">
                  <RuleCorridorSchematic />
                </div>
                <div className="p-5">
                  <div className="font-display text-4xl font-extrabold leading-none text-[var(--ink-text)]">
                    {audit ? `${audit.physics.weighted_med_angle_deg}°` : '5Hz RAY'}{' '}
                    <span className="font-mono-num text-xs font-bold uppercase text-[var(--ink-muted)]">
                      {audit ? `±${audit.physics.weighted_cv_mae_m}m 5-Fold CV` : '4-Class Contract'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Plots verified ballistic corridors across{' '}
                    {audit ? audit.physics.total_verified_class_a_hits.toLocaleString() : '5Hz'} matched hits while{' '}
                    <strong className="font-semibold text-[var(--ink-text)]">explicitly refusing</strong> map-overlay landing guesses (Omen dark-cover, Astra stars, Tejo guided-salvo).
                  </p>
                </div>
              </div>
              <div className="border-t border-[var(--border-bone)] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    onEnterBrief({ rule: '2' });
                  }}
                  className="inline-flex min-h-[40px] w-full items-center justify-between font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-text)] hover:text-[var(--signal-crimson-dark)]"
                >
                  <span>Inspect Corridors &amp; Refusals</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>

            {/* Rule 03 Vertical Dossier Card */}
            <article className="chamfer-md flex flex-col justify-between border-2 border-[var(--border-bone)] bg-[var(--bone-card)] transition-colors hover:border-[var(--ink-navy)]">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-bone)] px-5 py-3.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-num text-sm font-bold text-[var(--signal-crimson)]">03</span>
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--ink-text)]">
                      Operator Trigger
                    </h3>
                  </div>
                  <ShieldAlert className="h-5 w-5 text-[var(--signal-crimson)]" />
                </div>
                <div className="border-b border-[var(--border-bone)]">
                  <RuleOperatorSchematic />
                </div>
                <div className="p-5">
                  <div className="font-display text-4xl font-extrabold leading-none text-[var(--ink-text)]">
                    {opSwing.early_kill_0_20s.def_wr_pct}% → {opSwing.punished_0_25s.def_wr_pct}%{' '}
                    <span className="font-mono-num text-xs font-bold uppercase text-[var(--c9-cyan-dark)]">
                      0-20s Swing
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Tracks Defender NetWorth sniper buy curves ({opCurve[0]?.rate_pct}% to {opCurve[3]?.rate_pct}% league-wide) and opens clickable slide-over VOD jump pointers without exposing raw GRID coordinates.
                  </p>
                </div>
              </div>
              <div className="border-t border-[var(--border-bone)] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    onEnterBrief({ rule: '3' });
                  }}
                  className="inline-flex min-h-[40px] w-full items-center justify-between font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-text)] hover:text-[var(--signal-crimson-dark)]"
                >
                  <span>Open Economy &amp; VOD Pointers</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 3: FEATURED MATCH DOSSIERS (REAL LIVE 60cm CAD PREVIEWS!) */}
      <section className="border-t border-[var(--border-bone)] bg-[var(--bone-paper)] py-12 text-[var(--ink-text)] md:py-16">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <div className="flex flex-col justify-between gap-3 pb-8 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-[var(--ink-text)] md:text-6xl">
                Featured Match Dossiers
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)] md:text-base">
                Every preview below renders live 60cm CAD vector geometry directly from our verified GRID corpus — zero static mockups, zero login.
              </p>
            </div>
            <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Click any dossier to jump directly into live telemetry
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Dossier 1: FlyQuest Red · Haven */}
            <article className="chamfer-md flex flex-col overflow-hidden border-2 border-[var(--ink-navy)] bg-[var(--bone-card)]">
              <div className="aspect-[16/10] w-full overflow-hidden border-b-2 border-[var(--ink-navy)] bg-[var(--cad-ground)]">
                <BlueprintCanvas
                  cad={heroCad}
                  brief={heroBrief}
                  activeRule="all"
                  showLayer1={true}
                  showLayer2={true}
                  compact={true}
                  instanceKey="land-fq"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between font-mono-num text-[11px] font-bold uppercase">
                    <span className="text-[var(--c9-cyan-dark)]">HERO BRIEF · 5Hz</span>
                    <span className="text-[var(--ink-muted)]">{heroBrief?.valid_games ?? 12}g HIGH FILM</span>
                  </div>
                  <h3 className="font-display mt-1 text-3xl font-extrabold uppercase text-[var(--ink-text)]">
                    {heroTeam.team_name} · Haven
                  </h3>
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    {siteAGap
                      ? `${siteAGap.label} left un-anchored ${unanchoredPct}% (${siteAGap.count}/${heroBrief?.card01_sentinel?.anchor_rounds} defense rounds), while ${heroBrief?.card03_operator?.team_carriers[0]?.player ?? 'their AWPer'} drives a ${(heroBrief?.card03_operator?.networth_curve[3]?.rate_pct ?? 0).toFixed(1)}% Op buy rate at $35k+.`
                      : 'Full 3-rule match brief with buy-phase anchors, aim corridors, and VOD jump pointers.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: 'all' });
                  }}
                  className="chamfer-sm mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[var(--ink-navy)] px-4 font-display text-lg font-bold uppercase tracking-wider text-[var(--bone-paper)] hover:bg-[var(--signal-crimson)]"
                >
                  <span>Inspect Haven Brief</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>

            {/* Dossier 2: Cloud9 GC · Haven Self-Scout */}
            <article className="chamfer-md flex flex-col overflow-hidden border-2 border-[var(--ink-navy)] bg-[var(--bone-card)]">
              <div className="aspect-[16/10] w-full overflow-hidden border-b-2 border-[var(--ink-navy)] bg-[var(--cad-ground)]">
                <BlueprintCanvas
                  cad={heroCad}
                  brief={c9HavenBrief}
                  activeRule="1"
                  showLayer1={true}
                  showLayer2={true}
                  compact={true}
                  instanceKey="land-c9"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between font-mono-num text-[11px] font-bold uppercase">
                    <span className="text-[var(--c9-cyan-dark)]">C9 SELF-SCOUT · 5Hz</span>
                    <span className="text-[var(--ink-muted)]">{c9HavenBrief?.valid_games ?? 4}g MEDIUM FILM</span>
                  </div>
                  <h3 className="font-display mt-1 text-3xl font-extrabold uppercase text-[var(--ink-text)]">
                    Cloud9 GC · Haven
                  </h3>
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    {c9HavenPrimary
                      ? `Stacks ${c9HavenPrimary.primary_pct.toFixed(1)}% (${c9HavenPrimary.primary_count}/${c9HavenPrimary.anchor_rounds}) of buy-phase anchors on ${c9HavenPrimary.primary_site_label} (+${c9HavenPrimary.deviation_vs_league_pp?.toFixed(1)} pp vs league median) with dual-AWP economy.`
                      : 'Benchmarks Cloud9 Game Changers and Cloud9 VCT defensive tendencies against league medians.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterSelfScout('haven');
                  }}
                  className="chamfer-sm mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[var(--ink-navy)] px-4 font-display text-lg font-bold uppercase tracking-wider text-[var(--bone-paper)] hover:bg-[var(--c9-cyan-dark)]"
                >
                  <span>Open C9 Self-Scout</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>

            {/* Dossier 3: Cloud9 GC · Summit Hard Refusal */}
            <article className="chamfer-md flex flex-col overflow-hidden border-2 border-[var(--signal-crimson)] bg-[var(--bone-card)]">
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b-2 border-[var(--signal-crimson)] bg-[var(--cad-ground)]">
                {summitCad ? (
                  <BlueprintCanvas
                    cad={summitCad}
                    brief={c9SummitBrief}
                    activeRule="all"
                    showLayer1={true}
                    showLayer2={true}
                    compact={true}
                    instanceKey="land-summit"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-mono-num text-xs text-[var(--light-muted)]">
                    Loading Summit CAD...
                  </div>
                )}
                <div className="absolute right-3 top-3 border border-[var(--bone-paper)]/30 bg-[var(--signal-crimson)] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--bone-paper)] shadow-md">
                  REFUSED · {c9SummitBrief?.map_corpus_games ?? 3}G &lt; 10
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between font-mono-num text-[11px] font-bold uppercase">
                    <span className="text-[var(--signal-crimson-dark)]">HONESTY GATE</span>
                    <span className="text-[var(--ink-muted)]">OBSERVED CORRIDORS ONLY</span>
                  </div>
                  <h3 className="font-display mt-1 text-3xl font-extrabold uppercase text-[var(--ink-text)]">
                    Cloud9 GC · Summit
                  </h3>
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    With only {c9SummitBrief?.map_corpus_games ?? 3} corpus games below our 10-game statistical floor, Barrierdrop hard-refuses every percentage call instead of hallucinating small-sample trends.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('refused');
                    onEnterSelfScout('summit');
                  }}
                  className="chamfer-sm mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[var(--signal-crimson)] px-4 font-display text-lg font-bold uppercase tracking-wider text-[var(--bone-paper)] hover:bg-[var(--signal-crimson-dark)]"
                >
                  <span>Test Hard-Refusal Gate</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 51-DEGREE ARCHITECTURAL SEAM: WARM BONE PAPER -> DEEP TACTICAL NAVY */}
      <div className="seam-bone-to-dark" aria-hidden="true" />

      {/* SECTION 4: VERIFICATION LEDGER & CLOSING CTA */}
      <section className="bg-[var(--ink-navy)] py-12 text-[var(--light-text)] md:py-16">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-5">
              <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--c9-cyan)]">
                Zero-Leakage Validation
              </div>
              <div className="font-display mt-2 text-5xl font-extrabold leading-none text-[var(--light-text)]">
                {audit ? audit.walkforward.expanding_folds : 717} FOLDS
              </div>
              <p className="mt-2 text-xs text-[var(--light-secondary)]">
                Expanding chronological walk-forward + 2026-02-28 future holdout with auto-gated ECE calibration.
              </p>
            </div>

            <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-5">
              <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--signal-crimson)]">
                Falsification Ledger
              </div>
              <div className="font-display mt-2 text-5xl font-extrabold leading-none text-[var(--light-text)]">
                {audit ? audit.killed_hypotheses.length : 5} KILLED
              </div>
              <p className="mt-2 text-xs text-[var(--light-secondary)]">
                Every disproven telemetry assumption stays documented in Audit Lab before a single rule ships.
              </p>
            </div>

            <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-5">
              <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--c9-cyan)]">
                JetBrains Verification
              </div>
              <div className="font-display mt-2 text-5xl font-extrabold leading-none text-[var(--light-text)]">
                10→0 / 12
              </div>
              <p className="mt-2 text-xs text-[var(--light-secondary)]">
                WebStorm 2026.3.2 headless inspection fixed 10 findings to 0; JetBrains ijhttp passes 12/12 edge assertions.
              </p>
            </div>

            <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-5">
              <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--light-muted)]">
                License &amp; CSP Guard
              </div>
              <div className="font-display mt-2 text-5xl font-extrabold leading-none text-[var(--light-text)]">
                0 RAW
              </div>
              <p className="mt-2 text-xs text-[var(--light-secondary)]">
                Zero raw GRID files shipped, zero Riot minimap PNGs, strict Trusted Types CSP, 1-page A4/Letter print card.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-6 border-t border-[var(--border-dark)] pt-8 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-4xl font-extrabold uppercase text-[var(--light-text)]">
                Honest geometry. Explicit refusals.
              </h2>
              <p className="mt-1 text-sm text-[var(--light-secondary)]">
                Open the live 3-Rule War-Table or audit the complete methodology and AI workflow story.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterBrief({ rule: 'all' });
                }}
                className="chamfer-sm inline-flex min-h-[46px] items-center gap-2 bg-[var(--signal-crimson)] px-6 font-display text-lg font-bold uppercase tracking-wider text-[var(--bone-paper)] hover:bg-[var(--signal-crimson-dark)]"
              >
                <span>Launch 3-Rule Brief</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <a
                href="https://github.com/Faiz-abdurrachman/barrierdrop"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[46px] items-center border border-[var(--border-dark-strong)] px-4 font-mono-num text-xs font-semibold uppercase tracking-wider text-[var(--light-secondary)] hover:border-[var(--c9-cyan)] hover:text-[var(--light-text)]"
              >
                GitHub (MIT) ↗
              </a>
              <a
                href="https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[46px] items-center border border-[var(--border-dark-strong)] px-4 font-mono-num text-xs font-semibold uppercase tracking-wider text-[var(--light-secondary)] hover:border-[var(--signal-crimson)] hover:text-[var(--light-text)]"
              >
                AI_SHOWCASE.md ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
