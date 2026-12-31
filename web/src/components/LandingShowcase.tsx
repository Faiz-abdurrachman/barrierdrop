import { useState } from 'react';
import { ArrowUpRight, Compass, Crosshair, Layers, Map as MapIcon, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  AuditMetricsData,
  CadMapData,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
} from '../types/schema';
import { BarrierdropCrest } from './BarrierdropCrest';
import { BlueprintCanvas } from './BlueprintCanvas';
import { InkMountainRidge, RegionEmblem, TornBandSeam } from './TornEdges';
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

type OperativeId = 'warden' | 'vector' | 'vanguard' | 'cipher' | 'breaker' | 'arbiter';

interface OperativeProfile {
  id: OperativeId;
  index: string;
  name: string;
  role: string;
  portrait: string;
  portraitAlt: string;
  headlineMetric: string;
  headlineLabel: string;
  attributes: Array<{ label: string; value: string }>;
  summary: string;
  ctaLabel: string;
  onAction: () => void;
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
  const [quickTeamId, setQuickTeamId] = useState<string>(manifest.default_hero.team_id);
  const [quickMapName, setQuickMapName] = useState<string>(manifest.default_hero.map_name);
  const [selectedOp, setSelectedOp] = useState<OperativeId>('warden');
  const [cadRegionView, setCadRegionView] = useState<Record<'haven' | 'self-scout' | 'summit', boolean>>({
    haven: false,
    'self-scout': false,
    summit: false,
  });

  const heroBrief = heroTeam.maps[manifest.default_hero.map_name] ?? null;
  const c9HavenBrief = c9GcTeam?.maps['haven'] ?? null;
  const c9SummitBrief = c9GcTeam?.maps['summit'] ?? null;

  const siteAGap = heroBrief?.card01_sentinel?.sites.find((s) => s.pct < 5.0);
  const unanchoredPct = siteAGap ? (100 - siteAGap.pct).toFixed(1) : null;
  const opCurve = precedent.operator_economy.networth_curve;
  const opSwing = precedent.operator_economy.timing_swing_0_20s;
  const c9HavenPrimary = c9HavenBrief?.card01_sentinel;
  const heroOpPeak = heroBrief?.card03_operator?.networth_curve[3]?.rate_pct;

  const operatives: [OperativeProfile, ...OperativeProfile[]] = [
    {
      id: 'warden',
      index: '01 +',
      name: 'Warden',
      role: 'Sentinel Anchor',
      portrait: '/art/op-01-warden.webp',
      portraitAlt: 'Warden original tactical Sentinel operative holding a glowing cyan hexagonal prism emitter',
      headlineMetric: unanchoredPct ? `${unanchoredPct}%` : 'BUY-PHASE',
      headlineLabel: siteAGap ? `${siteAGap.label} Left Un-Anchored` : 'Off-Camera Freezetime Setup',
      attributes: [
        { label: 'RULE SCOPE', value: 'Rule 01 · Buy-Phase Utility' },
        { label: '3-SITE POST-PLANT', value: `+${precedent.avoid_sentinel.planted_3site.delta_pp} pp Away Lift` },
        { label: 'GAP DETECTOR', value: '<5.0% Defense Floor' },
      ],
      summary:
        'Broadcast feeds follow one of ten players and miss freezetime Sentinel utility. Warden grounds buy-phase setups to original 60cm site hulls and flags sub-5% un-anchored gaps before round start.',
      ctaLabel: 'Isolate Rule 01 on Haven',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '1' });
      },
    },
    {
      id: 'vector',
      index: '02 +',
      name: 'Vector',
      role: '3D Aim Corridor',
      portrait: '/art/op-02-vector.webp',
      portraitAlt: 'Vector original tactical Recon operative with crimson optical rangefinder visor',
      headlineMetric: audit ? `${audit.physics.weighted_med_angle_deg}°` : '5Hz RAY',
      headlineLabel: audit ? `±${audit.physics.weighted_cv_mae_m}m 5-Fold CV MAE` : '4-Class Physics Contract',
      attributes: [
        { label: 'CLASS-A HITS', value: audit ? audit.physics.total_verified_class_a_hits.toLocaleString() : '5Hz Verified' },
        { label: 'CLASS-D GATE', value: 'Overlay Landing Refused' },
        { label: 'SAMPLING GUARD', value: '500ms / 1200ms Ceiling' },
      ],
      summary:
        'Plots verified ballistic cast corridors across 5Hz 3D aim vectors while explicitly refusing map-overlay landing guesses such as dark-cover, star placements, and guided salvos.',
      ctaLabel: 'Inspect Corridors & Refusals',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '2' });
      },
    },
    {
      id: 'vanguard',
      index: '03 +',
      name: 'Vanguard',
      role: 'Operator Trigger',
      portrait: '/art/op-03-vanguard.webp',
      portraitAlt: 'Vanguard original elite sniper marksman resting a crimson and obsidian rail rifle across shoulders',
      headlineMetric: `${opSwing.early_kill_0_20s.def_wr_pct}% → ${opSwing.punished_0_25s.def_wr_pct}%`,
      headlineLabel: '0-20s Early-Pick Defense Win Swing',
      attributes: [
        { label: 'LEAGUE BUY CURVE', value: `${opCurve[0]?.rate_pct ?? 12}% to ${opCurve[3]?.rate_pct ?? 58}%` },
        { label: 'HERO PEAK ($35K+)', value: heroOpPeak ? `${heroOpPeak.toFixed(1)}% Op Rate` : 'NetWorth Stratified' },
        { label: 'VOD EVIDENCE', value: '5 Clickable Jump Slots' },
      ],
      summary:
        'Tracks Defender NetWorth sniper buy curves and identifies primary Operator carriers with clickable slide-over VOD jump pointers, zero raw GRID coordinates redistributed.',
      ctaLabel: 'Open Economy & VOD Pointers',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '3' });
      },
    },
    {
      id: 'cipher',
      index: '04 +',
      name: 'Cipher',
      role: 'C9 Self-Scout',
      portrait: '/art/op-04-cipher.webp',
      portraitAlt: 'Cipher original intelligence strategist projecting a cyan holographic floorplan wireframe',
      headlineMetric: c9HavenPrimary ? `${c9HavenPrimary.primary_pct.toFixed(1)}%` : '5Hz + 1Hz',
      headlineLabel: c9HavenPrimary
        ? `C9 GC ${c9HavenPrimary.primary_site_label} Stack (+${c9HavenPrimary.deviation_vs_league_pp?.toFixed(1)} pp)`
        : 'Twin-Roster Self-Scout',
      attributes: [
        { label: 'ROSTERS TRACKED', value: 'Cloud9 GC (5Hz) · VCT (1Hz)' },
        { label: 'BENCHMARK', value: 'Deviation vs League Median' },
        { label: 'SNIPER SPLIT', value: 'Dual-AWP Carrier Audit' },
      ],
      summary:
        'Benchmarks Cloud9 Game Changers and Cloud9 VCT defensive habits directly against league medians so coaches spot self-tells before opponents punish them on stage.',
      ctaLabel: 'Open C9 Self-Scout',
      onAction: () => {
        playSfx('tab');
        onEnterSelfScout('haven');
      },
    },
    {
      id: 'breaker',
      index: '05 +',
      name: 'Breaker',
      role: 'Walk-Forward Audit',
      portrait: '/art/op-05-breaker.webp',
      portraitAlt: 'Breaker original kinetic vanguard operative with amber-charged dark metal gauntlets',
      headlineMetric: `${audit ? audit.walkforward.expanding_folds : 717} FOLDS`,
      headlineLabel: 'Zero-Leakage Chronological Validation',
      attributes: [
        { label: 'HOLDOUT CUTOFF', value: '2026-02-28 Future Split' },
        { label: 'KILLED HYPOTHESES', value: `${audit ? audit.killed_hypotheses.length : 5} Disproven Claims` },
        { label: 'CORPUS PARSED', value: `${manifest.corpus_summary.valid_rounds_parsed.toLocaleString()} Rounds` },
      ],
      summary:
        'Stress-tests every persistence claim on expanding chronological folds and logs every disproven telemetry assumption publicly inside the Verification Ledger.',
      ctaLabel: 'Open Audit Evidence',
      onAction: () => {
        playSfx('tab');
        onEnterAudit();
      },
    },
    {
      id: 'arbiter',
      index: '06 +',
      name: 'Arbiter',
      role: 'Hard-Refusal Gate',
      portrait: '/art/op-06-arbiter.webp',
      portraitAlt: 'Arbiter original masked tactical judge holding a fractured crimson hexagonal seal prism',
      headlineMetric: `REFUSED`,
      headlineLabel: `Summit (${c9SummitBrief?.map_corpus_games ?? 3}g < 10-Game Floor)`,
      attributes: [
        { label: 'MINIMUM FLOOR', value: '10 Map Games · 8 Def FB' },
        { label: 'ZERO HALLUCINATION', value: 'Locks Small-Sample %' },
        { label: 'CSP & LICENSE', value: '0 Raw Files · 0 Riot PNGs' },
      ],
      summary:
        'Whenever sample size falls below 10 corpus map games or physics cannot back an overlay landing, Arbiter hard-refuses percentage claims instead of inventing trends.',
      ctaLabel: 'Test Summit Refusal Gate',
      onAction: () => {
        playSfx('refused');
        onEnterSelfScout('summit');
      },
    },
  ];

  const activeOp = operatives.find((o) => o.id === selectedOp) ?? operatives[0];

  const toggleRegionCad = (key: 'haven' | 'self-scout' | 'summit') => {
    playSfx('click');
    setCadRegionView((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="w-full overflow-x-clip">
      {/* =====================================================================
          SECTION 1: FULL-BLEED ATMOSPHERIC GAME HERO (Ruined King x Kamui)
          ===================================================================== */}
      <section className="hero-stage relative min-h-[700px] pt-20 text-[var(--light-text)] lg:min-h-[780px] lg:pt-24">
        {/* Full-bleed atmospheric fortress world background (Kamui x Ruined King) */}
        <img
          src="/art/hero-world-bg.webp"
          alt=""
          width={1280}
          height={720}
          fetchPriority="high"
          className="hero-bg-img"
        />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-2 md:px-8 lg:pt-6">
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(310px,430px)_minmax(0,1fr)] lg:gap-4">
            {/* LEFT WING: Monumental Wordmark + Live War-Table Preview Thumbnail */}
            <div className="order-1 flex flex-col items-center pb-0 text-center lg:items-start lg:pb-16 lg:text-left">
              <div className="font-epic wordmark-engraved text-4xl font-black uppercase leading-[0.95] tracking-[0.09em] text-[var(--light-text)] sm:text-5xl xl:text-[56px]">
                BARRIER
                <span className="block text-[var(--mint-brush)]">DROP</span>
              </div>

              <h1 className="font-display mt-2.5 text-2xl font-extrabold uppercase leading-tight tracking-wide text-[var(--light-text)] sm:text-3xl">
                See what the camera misses
              </h1>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--light-secondary)]">
                One-page, three-rule VALORANT match briefs compiled from{' '}
                <strong className="font-semibold text-[var(--light-text)]">
                  {manifest.corpus_summary.valid_finished_games.toLocaleString()} pro games
                </strong>{' '}
                on original 60cm CAD geometry.
              </p>

              {/* Clickable Live CAD War-Table Preview Card (visible on desktop left wing, moved lower on phones so hero character shows above fold) */}
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterBrief({
                    teamId: heroTeam.team_id,
                    mapName: manifest.default_hero.map_name,
                    rule: 'all',
                  });
                }}
                className="group relative mt-5 hidden w-full max-w-[330px] overflow-hidden border border-[var(--mint-brush)]/40 bg-[var(--obsidian-deep)] text-left shadow-2xl transition-colors hover:border-[var(--mint-brush)] lg:block"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--cad-ground)]">
                  <BlueprintCanvas
                    cad={heroCad}
                    brief={heroBrief}
                    activeRule="all"
                    showLayer1={true}
                    showLayer2={true}
                    compact={true}
                    instanceKey="hero-thumb"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border-dark)] bg-[var(--obsidian-deep)]/95 px-3.5 py-2.5">
                  <span className="font-epic text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--light-text)] group-hover:text-[var(--mint-brush)]">
                    Inspect Live War-Table
                  </span>
                  <span className="font-mono-num text-[10px] font-bold uppercase text-[var(--mint-brush)]">
                    HAVEN · 5Hz
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterSelfScout('haven');
                }}
                className="mt-3 hidden min-h-[44px] items-center gap-2 font-epic text-xs font-bold uppercase tracking-[0.16em] text-[var(--light-secondary)] transition-colors hover:text-[var(--mint-brush)] lg:inline-flex"
              >
                <ShieldCheck className="h-4 w-4 text-[var(--mint-brush)]" aria-hidden="true" />
                <span>Explore Cloud9 Self-Scout</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* CENTER STAGE: Towering Original Barrierdrop Chief Strategist Cutout */}
            <div className="order-2 relative mx-auto flex w-full max-w-[270px] flex-col items-center justify-end sm:max-w-[360px] lg:max-w-none">
              <img
                src="/art/hero-strategist-cutout.webp"
                alt="Original Barrierdrop Chief Strategist commander holding a glowing cyan crystalline monolith beacon"
                width={731}
                height={1080}
                fetchPriority="high"
                className="hero-plate-img hero-cutout-img relative z-10 -mb-4 sm:-mb-8 lg:-mb-12"
              />
            </div>

            {/* RIGHT WING: Corpus Telemetry Status + Capability Badges + Painted Mint Brush CTA */}
            <div className="order-3 flex flex-col items-center pb-10 text-center lg:items-end lg:pb-16 lg:text-right">
              <div className="font-epic wordmark-engraved text-2xl font-bold uppercase tracking-[0.14em] text-[var(--light-text)] sm:text-3xl">
                LIVE TELEMETRY
              </div>

              <div className="mt-2 font-mono-num text-xs font-semibold uppercase tracking-wider text-[var(--mint-brush)]">
                {manifest.corpus_summary.valid_series_processed} Valid Series ·{' '}
                {manifest.corpus_summary.valid_rounds_parsed.toLocaleString()} Rounds
              </div>

              {/* 4 Crisp Engine Proof Badges (Ruined King Platform Crest Grid Slot) */}
              <div className="mt-5 grid w-full max-w-[320px] grid-cols-2 gap-2.5 font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--light-text)]">
                <div className="flex items-center justify-center gap-1.5 border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/75 px-3 py-2.5">
                  <Crosshair className="h-3.5 w-3.5 text-[var(--mint-brush)]" aria-hidden="true" />
                  <span>5Hz 3D Ray</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/75 px-3 py-2.5">
                  <MapIcon className="h-3.5 w-3.5 text-[var(--mint-brush)]" aria-hidden="true" />
                  <span>{manifest.corpus_summary.maps_total} CAD Maps</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/75 px-3 py-2.5">
                  <Compass className="h-3.5 w-3.5 text-[var(--signal-crimson)]" aria-hidden="true" />
                  <span>{manifest.corpus_summary.public_teams_exported} Teams</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/75 px-3 py-2.5">
                  <Layers className="h-3.5 w-3.5 text-[var(--signal-crimson)]" aria-hidden="true" />
                  <span>Zero Login</span>
                </div>
              </div>

              {/* Signature Ruined King Painted Mint-Jade Brush CTA */}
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
                className="brush-cta-mint mt-6 inline-flex min-h-[58px] min-w-[260px] items-center justify-center gap-2 px-10 font-epic text-base font-black uppercase tracking-[0.16em]"
              >
                <span>Open Live Brief</span>
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <p className="mt-4 max-w-[300px] text-[11px] leading-relaxed text-[var(--light-secondary)]">
                Derived aggregates from official GRID Esports feeds. Zero Riot minimap PNGs, strict Trusted Types CSP, and deterministic refusal gates below 10 games.
              </p>
            </div>
          </div>
        </div>

        {/* Hero-to-Dark Seam with Diamond-Framed Barrierdrop Crest Medallion */}
        <div className="relative z-20 mt-1">
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
            <div className="flex h-12 w-12 rotate-45 items-center justify-center border-2 border-[var(--mint-brush)]/70 bg-[var(--obsidian-deep)] shadow-2xl">
              <div className="-rotate-45">
                <BarrierdropCrest className="h-7 w-7" />
              </div>
            </div>
          </div>
          <TornBandSeam fillClass="fill-[var(--obsidian-deep)]" variant="a" />
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: TORN-EDGE DARK MIST QUICK-DEPLOY BAR (Ruined King Band 2)
          ===================================================================== */}
      <section className="obsidian-mist-band relative z-10 text-[var(--light-text)]">
        <div className="mx-auto max-w-[960px] px-4 py-12 text-center md:px-8 md:py-14">
          <h2 className="font-epic text-2xl font-bold uppercase tracking-[0.16em] text-[var(--light-text)] sm:text-3xl">
            Deploy Match Brief
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[var(--light-secondary)] sm:text-sm">
            Pick any VCT or Game Changers squad and arena map to jump straight into its verified 3-Rule War-Table.
          </p>

          <div className="mt-7 grid grid-cols-1 items-end gap-4 text-left sm:grid-cols-[1fr_1fr_auto]">
            <label className="block">
              <span className="font-epic mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--light-secondary)]">
                Target Squad ({manifest.teams.length} Teams)
              </span>
              <select
                aria-label="Quick launch target squad"
                value={quickTeamId}
                onChange={(e) => {
                  playSfx('click');
                  setQuickTeamId(e.target.value);
                }}
                className="min-h-[48px] w-full border border-[var(--mint-brush)]/40 bg-[var(--obsidian-deep)]/90 px-3.5 text-sm font-medium text-[var(--light-text)] transition-colors hover:border-[var(--mint-brush)]"
              >
                {manifest.teams.map((t) => (
                  <option key={t.team_id} value={t.team_id}>
                    {t.team_name} ({t.valid_games_total}g · {t.primary_hz})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="font-epic mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--light-secondary)]">
                Battleground Map ({manifest.maps.length} CAD Arenas)
              </span>
              <select
                aria-label="Quick launch battleground map"
                value={quickMapName}
                onChange={(e) => {
                  playSfx('click');
                  setQuickMapName(e.target.value);
                }}
                className="min-h-[48px] w-full border border-[var(--mint-brush)]/40 bg-[var(--obsidian-deep)]/90 px-3.5 text-sm font-medium text-[var(--light-text)] transition-colors hover:border-[var(--mint-brush)]"
              >
                {manifest.maps.map((m) => (
                  <option key={m.map_name} value={m.map_name}>
                    {m.display_name} ({m.hard_refused_map ? `REFUSED · ${m.valid_games}g` : `${m.valid_games}g`})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onEnterBrief({ teamId: quickTeamId, mapName: quickMapName, rule: 'all' });
              }}
              className="brush-cta-mint inline-flex min-h-[50px] items-center justify-center px-8 font-epic text-sm font-black uppercase tracking-[0.16em]"
            >
              Launch Brief
            </button>
          </div>
        </div>

        {/* Torn edge transitioning downward into Weathered Parchment */}
        <TornBandSeam fillClass="fill-[var(--parchment)]" variant="b" />
      </section>

      {/* =====================================================================
          SECTION 3: THE OPERATIVES (Ruined King 6-Card Vertical Strip
          + Dota 2 VP Gaming Ink-Splash Crimson/White Editorial Dossier)
          ===================================================================== */}
      <section className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
        <div className="mx-auto max-w-[1360px] px-4 md:px-8">
          <div className="text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.14em] text-[var(--ink-text)] sm:text-4xl md:text-5xl">
              The Operatives
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              Six original tactical disciplines governing our telemetry engine. Select any operative to inspect the live rule, calibration proof, and instant War-Table filter.
            </p>
          </div>

          {/* Ruined King 6-Column Tall Vertical Portrait Showcase Strip */}
          <div
            className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-2.5"
            role="group"
            aria-label="Barrierdrop tactical operatives"
          >
            {operatives.map((op) => {
              const isSelected = op.id === activeOp.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    playSfx('click');
                    setSelectedOp(op.id);
                  }}
                  className="champion-card group flex aspect-[3/4] w-full flex-col justify-end text-left lg:aspect-[2/4.4]"
                >
                  <img
                    src={op.portrait}
                    alt={op.portraitAlt}
                    width={560}
                    height={960}
                    loading="lazy"
                    className="champion-portrait-img absolute inset-0"
                  />
                  {/* Editorial index mark top-left (Dota 2 VP Gaming nod) */}
                  <span className="relative z-10 mb-auto ml-2.5 mt-2.5 inline-block self-start bg-[var(--obsidian-deep)]/85 px-2 py-0.5 font-mono-num text-[10px] font-bold tracking-wider text-[var(--light-text)]">
                    {op.index}
                  </span>

                  {/* Ruined King Dark Bottom Nameplate */}
                  <div className="champion-nameplate relative z-10 w-full px-3 pb-3.5 pt-10 text-center">
                    <div
                      className={`font-epic text-sm font-extrabold uppercase tracking-[0.16em] ${
                        isSelected ? 'text-[var(--light-text)]' : 'text-[var(--mint-brush)]'
                      }`}
                    >
                      {op.name}
                    </div>
                    <div className="mt-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[var(--light-secondary)]">
                      {op.role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* DOTA 2 VP GAMING INSPIRED SUMI-INK SPLASH + OVERLAPPING CRIMSON & WHITE EDITORIAL DOSSIER */}
          <div className="relative mt-10">
            <div className="ink-spine-band px-6 py-14 text-[var(--light-text)] sm:px-10 sm:py-16 md:px-14 md:py-20">
              <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,0.85fr)_minmax(0,1.2fr)] lg:gap-0">
                {/* Left Ink Spine Header: Oversized Editorial Number + Live Headline Metric */}
                <div className="flex flex-col justify-between pr-0 lg:pr-8">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-5xl font-extrabold leading-none text-[var(--light-text)] sm:text-6xl">
                        {activeOp.index}
                      </span>
                      <span className="font-mono-num text-xs font-bold uppercase tracking-[0.2em] text-[var(--mint-brush)]">
                        {activeOp.role}
                      </span>
                    </div>
                    <h3 className="font-epic mt-3 text-3xl font-extrabold uppercase tracking-[0.12em] text-[var(--light-text)]">
                      {activeOp.name}
                    </h3>
                    <div className="mt-4 h-0.5 w-12 bg-[var(--signal-crimson)]" aria-hidden="true" />
                  </div>

                  <div className="mt-6">
                    <div className="font-display text-4xl font-extrabold leading-none text-[var(--mint-brush)] sm:text-5xl">
                      {activeOp.headlineMetric}
                    </div>
                    <div className="mt-1.5 font-mono-num text-xs font-semibold uppercase tracking-wider text-[var(--light-secondary)]">
                      {activeOp.headlineLabel}
                    </div>
                  </div>
                </div>

                {/* Middle Overlapping Sharp Crimson Editorial Block (Dota 2 GRADE / ATTRIBUTES card) */}
                <div className="flex flex-col justify-between bg-[var(--signal-crimson)] p-6 text-[var(--paper-card)] shadow-2xl">
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--paper-card)]/30 pb-3">
                      <span className="font-epic text-sm font-bold uppercase tracking-[0.16em]">
                        Attributes
                      </span>
                      <span className="font-mono-num text-xs font-bold" aria-hidden="true">
                        +
                      </span>
                    </div>
                    <dl className="mt-4 space-y-3.5">
                      {activeOp.attributes.map((attr) => (
                        <div key={attr.label}>
                          <dt className="font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--paper-card)]/75">
                            {attr.label}
                          </dt>
                          <dd className="mt-0.5 font-display text-xl font-bold uppercase tracking-wide text-[var(--paper-card)]">
                            {attr.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="mt-6 border-t border-[var(--paper-card)]/25 pt-3 font-mono-num text-[10px] uppercase tracking-widest text-[var(--paper-card)]/85">
                    DETERMINISTIC · ZERO LLM GUESS
                  </div>
                </div>

                {/* Right Crisp White Editorial Dossier Block (Dota 2 Hero Introduction card) */}
                <div className="flex flex-col justify-between bg-[var(--paper-card)] p-6 text-[var(--ink-text)] shadow-2xl sm:p-7">
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--border-bone)] pb-3">
                      <span className="font-epic text-sm font-extrabold uppercase tracking-[0.14em] text-[var(--ink-text)]">
                        Field Dossier · {activeOp.name}
                      </span>
                      <span className="font-mono-num text-xs font-bold text-[var(--signal-crimson)]">
                        LIVE DATA
                      </span>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-[15px]">
                      {activeOp.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-bone)] pt-4">
                    <button
                      type="button"
                      onClick={activeOp.onAction}
                      className="chamfer-sm inline-flex min-h-[46px] items-center gap-2 bg-[var(--obsidian)] px-5 font-epic text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--paper-card)] transition-colors hover:bg-[var(--signal-crimson)]"
                    >
                      <span>{activeOp.ctaLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono-num text-[11px] font-semibold text-[var(--ink-muted)]">
                      {operatives.findIndex((o) => o.id === activeOp.id) + 1} / {operatives.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: TORN-EDGE DARK MANIFESTO STRIP (Ruined King RISE AGAINST RUIN)
          ===================================================================== */}
      <section className="obsidian-mist-band relative text-[var(--light-text)]">
        <TornBandSeam fillClass="fill-[var(--parchment)]" flip={true} variant="a" />

        <div className="mx-auto max-w-3xl px-4 py-14 text-center md:px-8 md:py-20">
          <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.14em] text-[var(--light-text)] sm:text-4xl">
            The Three Rules
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[var(--light-secondary)] sm:text-base">
            Coaches prepping overnight cannot hand players forty charts before a ten-minute huddle. Barrierdrop hard-caps every opponent brief to three callable rules backed by{' '}
            <strong className="font-semibold text-[var(--light-text)]">
              {audit ? audit.walkforward.expanding_folds : 717} zero-leakage folds
            </strong>
            , and locks any percentage unsupported by physics or sample size.
          </p>
        </div>

        <TornBandSeam fillClass="fill-[var(--parchment)]" variant="a" />
      </section>

      {/* =====================================================================
          SECTION 5: THE BATTLEGROUNDS (Ruined King Alternating Regions
          + Dota 2 1st./2nd./3rd. Editorial Index + Live 60cm CAD Flip Toggle)
          ===================================================================== */}
      <section className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
        <div className="mx-auto max-w-[1320px] px-4 md:px-8">
          <div className="text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.14em] text-[var(--ink-text)] sm:text-4xl md:text-5xl">
              The Battlegrounds
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              Three verified dossier battlegrounds from our GRID corpus. Flip any painted arena into live 60cm vector CAD geometry or launch straight into its interactive War-Table.
            </p>
          </div>

          <div className="mt-14 space-y-16 md:space-y-24">
            {/* ROW 1 (1st.): FLYQUEST RED · HAVEN — Emblem Left / Brush-Masked Art Right */}
            <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.35fr)] lg:gap-12">
              <div className="flex flex-col items-center text-center">
                <span className="font-display text-2xl font-extrabold tracking-wide text-[var(--signal-crimson)]">
                  1st.
                </span>
                <RegionEmblem kind="haven" className="mt-2 h-24 w-24 sm:h-28 sm:w-28" />
                <h3 className="font-epic mt-4 text-3xl font-extrabold uppercase tracking-[0.12em] text-[var(--ink-text)] sm:text-4xl">
                  Haven
                </h3>
                <div className="mt-1 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--c9-cyan-dark)]">
                  {heroTeam.team_name} · {heroBrief?.valid_games ?? 12}g HIGH FILM · 5Hz
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {siteAGap
                    ? `${siteAGap.label} left un-anchored ${unanchoredPct}% (${siteAGap.count}/${heroBrief?.card01_sentinel?.anchor_rounds} defense rounds), while ${heroBrief?.card03_operator?.team_carriers[0]?.player ?? 'their primary AWPer'} drives a ${(heroOpPeak ?? 71.1).toFixed(1)}% Op buy rate at $35k+.`
                    : 'Full three-rule tactical dossier with off-camera Sentinel setups, ballistic corridors, and VOD jump slots.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: 'all' });
                  }}
                  className="brush-ribbon-btn mt-6 inline-flex min-h-[48px] min-w-[220px] items-center justify-center px-8 font-epic text-xs font-extrabold uppercase tracking-[0.16em]"
                >
                  Inspect Haven Brief
                </button>
              </div>

              <div className="region-art-shadow relative">
                <div className="region-art-mask relative aspect-[16/9] w-full overflow-hidden bg-[var(--cad-ground)]">
                  {cadRegionView.haven ? (
                    <BlueprintCanvas
                      cad={heroCad}
                      brief={heroBrief}
                      activeRule="all"
                      showLayer1={true}
                      showLayer2={true}
                      compact={true}
                      instanceKey="land-fq"
                    />
                  ) : (
                    <img
                      src="/art/region-haven.webp"
                      alt="Painted stylized three-courtyard mountain monastery tactical fortress with glowing cyan barrier seams"
                      width={1280}
                      height={720}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="mt-3 flex justify-center lg:justify-end">
                  <button
                    type="button"
                    onClick={() => toggleRegionCad('haven')}
                    className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-bone-strong)] bg-[var(--paper-card)] px-4 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-text)] transition-colors hover:bg-[var(--obsidian)] hover:text-[var(--paper-card)]"
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cadRegionView.haven ? 'Show Painted Arena' : 'Overlay Live 60cm CAD'}</span>
                  </button>
                </div>
              </div>
            </article>

            {/* ROW 2 (2nd.): CLOUD9 SELF-SCOUT — Brush-Masked Art Left / Emblem Right */}
            <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.82fr)] lg:gap-12">
              <div className="region-art-shadow order-2 relative lg:order-1">
                <div className="region-art-mask relative aspect-[16/9] w-full overflow-hidden bg-[var(--cad-ground)]">
                  {cadRegionView['self-scout'] ? (
                    <BlueprintCanvas
                      cad={heroCad}
                      brief={c9HavenBrief}
                      activeRule="1"
                      showLayer1={true}
                      showLayer2={true}
                      compact={true}
                      instanceKey="land-c9"
                    />
                  ) : (
                    <img
                      src="/art/region-selfscout.webp"
                      alt="Painted cliffside obsidian tactical observatory pavilion overlooking emerald sea mist with holographic map table"
                      width={1280}
                      height={720}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="mt-3 flex justify-center lg:justify-start">
                  <button
                    type="button"
                    onClick={() => toggleRegionCad('self-scout')}
                    className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-bone-strong)] bg-[var(--paper-card)] px-4 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--ink-text)] transition-colors hover:bg-[var(--obsidian)] hover:text-[var(--paper-card)]"
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cadRegionView['self-scout'] ? 'Show Painted Observatory' : 'Overlay Live C9 CAD'}</span>
                  </button>
                </div>
              </div>

              <div className="order-1 flex flex-col items-center text-center lg:order-2">
                <span className="font-display text-2xl font-extrabold tracking-wide text-[var(--c9-cyan-dark)]">
                  2nd.
                </span>
                <RegionEmblem kind="self-scout" className="mt-2 h-24 w-24 sm:h-28 sm:w-28" />
                <h3 className="font-epic mt-4 text-3xl font-extrabold uppercase tracking-[0.12em] text-[var(--ink-text)] sm:text-4xl">
                  Cloud9 Self-Scout
                </h3>
                <div className="mt-1 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--c9-cyan-dark)]">
                  CLOUD9 GC (5Hz) · CLOUD9 VCT (1Hz)
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {c9HavenPrimary
                    ? `Stacks ${c9HavenPrimary.primary_pct.toFixed(1)}% (${c9HavenPrimary.primary_count}/${c9HavenPrimary.anchor_rounds}) of buy-phase anchors on ${c9HavenPrimary.primary_site_label} (+${c9HavenPrimary.deviation_vs_league_pp?.toFixed(1)} pp vs league median) with dual-AWP economy.`
                    : 'Benchmarks Cloud9 Game Changers and Cloud9 VCT defensive tendencies against league medians.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterSelfScout('haven');
                  }}
                  className="brush-ribbon-btn mt-6 inline-flex min-h-[48px] min-w-[220px] items-center justify-center px-8 font-epic text-xs font-extrabold uppercase tracking-[0.16em]"
                >
                  Open C9 Self-Scout
                </button>
              </div>
            </article>

            {/* ROW 3 (3rd.): SUMMIT HARD REFUSAL — Emblem Left / Brush-Masked Art Right */}
            <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.35fr)] lg:gap-12">
              <div className="flex flex-col items-center text-center">
                <span className="font-display text-2xl font-extrabold tracking-wide text-[var(--signal-crimson)]">
                  3rd.
                </span>
                <RegionEmblem kind="summit" className="mt-2 h-24 w-24 sm:h-28 sm:w-28" />
                <h3 className="font-epic mt-4 text-3xl font-extrabold uppercase tracking-[0.12em] text-[var(--ink-text)] sm:text-4xl">
                  Summit
                </h3>
                <div className="mt-1.5 inline-flex items-center gap-1.5 bg-[var(--signal-crimson)] px-3 py-1 font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--paper-card)]">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>REFUSED · {c9SummitBrief?.map_corpus_games ?? 3} CORPUS GAMES &lt; 10</span>
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                  With only {c9SummitBrief?.map_corpus_games ?? 3} games below our 10-game statistical floor, Barrierdrop hard-refuses every percentage call instead of hallucinating small-sample trends.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('refused');
                    onEnterSelfScout('summit');
                  }}
                  className="brush-ribbon-crimson mt-6 inline-flex min-h-[48px] min-w-[220px] items-center justify-center px-8 font-epic text-xs font-extrabold uppercase tracking-[0.16em]"
                >
                  Test Refusal Gate
                </button>
              </div>

              <div className="region-art-shadow relative">
                <div className="region-art-mask relative aspect-[16/9] w-full overflow-hidden bg-[var(--cad-ground)]">
                  {cadRegionView.summit && summitCad ? (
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
                    <img
                      src="/art/region-summit.webp"
                      alt="Painted snowbound black-basalt mountain fortress under storm clouds with faint crimson warning beacons"
                      width={1280}
                      height={720}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="mt-3 flex justify-center lg:justify-end">
                  <button
                    type="button"
                    onClick={() => toggleRegionCad('summit')}
                    className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--signal-crimson)] bg-[var(--paper-card)] px-4 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--signal-crimson-dark)] transition-colors hover:bg-[var(--signal-crimson)] hover:text-[var(--paper-card)]"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cadRegionView.summit ? 'Show Painted Summit' : 'Overlay Refused CAD'}</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: RAGGED INK MOUNTAIN SILHOUETTE FOOTER (Dota 2 x Ruined King)
          ===================================================================== */}
      <div className="parchment-surface">
        <InkMountainRidge />
      </div>

      <footer className="bg-[var(--obsidian-deep)] pb-10 pt-4 text-[var(--light-text)] md:pb-14">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          {/* Compact Verification Proof Ledger Strip */}
          <div className="grid grid-cols-2 gap-6 border-b border-[var(--border-dark)] pb-10 text-center md:grid-cols-4">
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--mint-brush)]">
                {audit ? audit.walkforward.expanding_folds : 717}
              </div>
              <div className="mt-1.5 font-epic text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--light-text)]">
                Zero-Leakage Folds
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--signal-crimson)]">
                {audit ? audit.killed_hypotheses.length : 5} KILLED
              </div>
              <div className="mt-1.5 font-epic text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--light-text)]">
                Falsified Hypotheses
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)]">
                10→0 / 12
              </div>
              <div className="mt-1.5 font-epic text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--light-text)]">
                WebStorm &amp; ijhttp
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)]">
                0 RAW
              </div>
              <div className="mt-1.5 font-epic text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--light-text)]">
                Strict CSP &amp; License
              </div>
            </div>
          </div>

          {/* Centered Emblem + Real Navigation Destinations + Legal Attribution */}
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="flex items-center gap-3">
              <BarrierdropCrest className="h-8 w-8" />
              <span className="font-epic text-xl font-black uppercase tracking-[0.18em] text-[var(--light-text)]">
                Barrierdrop
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-epic text-xs font-bold uppercase tracking-[0.14em] text-[var(--light-secondary)]">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterBrief({ rule: 'all' });
                }}
                className="min-h-[44px] px-1 hover:text-[var(--mint-brush)]"
              >
                3-Rule Brief
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterSelfScout('haven');
                }}
                className="min-h-[44px] px-1 hover:text-[var(--mint-brush)]"
              >
                C9 Self-Scout
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterAudit();
                }}
                className="min-h-[44px] px-1 hover:text-[var(--mint-brush)]"
              >
                Audit Evidence
              </button>
              <a
                href="https://github.com/Faiz-abdurrachman/barrierdrop"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--mint-brush)]"
              >
                GitHub (MIT)
              </a>
              <a
                href="https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--mint-brush)]"
              >
                AI Showcase
              </a>
            </div>

            <p className="mt-6 max-w-3xl text-[11px] leading-relaxed text-[var(--light-muted)]">
              Built with WebStorm 2026.3.2 &amp; JetBrains HTTP Client for the Cloud9 × JetBrains Sky&apos;s The Limit Hackathon 2026. Derived aggregates from official GRID Esports VDP hackathon starter feeds (zero raw feeds redistributed; hackathon demonstration only). Not endorsed by Riot Games, Cloud9 Esports, JetBrains, or GRID Esports.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
