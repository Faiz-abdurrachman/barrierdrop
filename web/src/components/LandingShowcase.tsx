import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  EyeOff,
  FileDown,
  Map as MapIcon,
  ShieldAlert,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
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

gsap.registerPlugin(ScrollTrigger);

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

type StoryId = 'problem' | 'urgency' | 'solution';
type OperativeId = 'warden' | 'vector' | 'vanguard' | 'cipher' | 'breaker' | 'arbiter';

interface StoryAct {
  id: StoryId;
  num: string;
  tag: string;
  chapterTitle: string;
  subtitle: string;
  heroMetric: string;
  heroMetricLabel: string;
  accentTone: 'mint' | 'crimson';
  narrative: string;
  bars: Array<{ label: string; valueLabel: string; pct: number; tone: 'mint' | 'crimson' | 'muted' }>;
  actionLabel: string;
  icon: typeof EyeOff;
  onAction: () => void;
}

interface OperativeProfile {
  id: OperativeId;
  index: string;
  name: string;
  role: string;
  portrait: string;
  portraitAlt: string;
  headlineMetric: string;
  headlineLabel: string;
  problemSolved: string;
  howToUse: string;
  liveProof: string;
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
  const rootRef = useRef<HTMLDivElement>(null);
  const storyStageRef = useRef<HTMLDivElement>(null);
  const dossierRef = useRef<HTMLDivElement>(null);
  const [quickTeamId, setQuickTeamId] = useState<string>(manifest.default_hero.team_id);
  const [quickMapName, setQuickMapName] = useState<string>(manifest.default_hero.map_name);
  const [activeStory, setActiveStory] = useState<StoryId>('problem');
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
  const opSwing = precedent.operator_economy.timing_swing_0_20s;
  const c9HavenPrimary = c9HavenBrief?.card01_sentinel;
  const heroOpPeak = heroBrief?.card03_operator?.networth_curve[3]?.rate_pct;

  // GSAP entrance timeline, Kamui-style desktop scroll parallax, and ScrollTrigger reveals
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: '(min-width: 1024px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        const reduceMotion = ctx.conditions?.reduceMotion ?? false;
        const isDesktop = ctx.conditions?.desktop ?? false;
        if (reduceMotion) return;

        // 1. Crisp 3-wing Hero entrance choreography
        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        void heroTl
          .from('.gsap-hero-wing', {
            y: 22,
            opacity: 0,
            duration: 0.65,
            stagger: 0.1,
            clearProps: 'transform,opacity',
          })
          .from(
            '.gsap-hero-center',
            {
              y: 28,
              scale: 0.97,
              opacity: 0,
              duration: 0.78,
              clearProps: 'transform,opacity',
            },
            '-=0.45',
          );

        // 2. Smooth desktop scroll parallax on Hero background and towering Strategist
        if (isDesktop) {
          void gsap.to('.hero-bg-img', {
            yPercent: 12,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-stage',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });

          void gsap.to('.hero-cutout-img', {
            yPercent: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-stage',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        // 3. Staggered ScrollTrigger reveals across Story Acts, Ritual Steps, 6 Portraits, and Battlegrounds
        const revealGroups = [
          '.gsap-story-act',
          '.gsap-ritual-step',
          '.gsap-op-card',
          '.gsap-battleground',
        ];
        for (const selector of revealGroups) {
          const targets = root.querySelectorAll(selector);
          if (targets.length === 0) continue;
          void gsap.from(targets, {
            y: 26,
            opacity: 0,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: targets[0],
              start: 'top 86%',
              once: true,
            },
          });
        }
      },
      root,
    );

    return () => {
      mm.revert();
    };
  }, []);

  // Brisk GSAP transition when switching Act 01 / 02 / 03 in the Editorial Story Stage
  useEffect(() => {
    const el = storyStageRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      void gsap.fromTo(
        el,
        { opacity: 0.84, y: 8 },
        { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    });
    return () => mm.revert();
  }, [activeStory]);

  // Brisk GSAP micro-transition whenever the user clicks a different Tactical Guide portrait
  useEffect(() => {
    const el = dossierRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      void gsap.fromTo(
        el,
        { opacity: 0.84, y: 8 },
        { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    });
    return () => mm.revert();
  }, [selectedOp]);

  const havenSites = heroBrief?.card01_sentinel?.sites ?? [];
  const opSwingDelta = (opSwing.early_kill_0_20s.def_wr_pct - opSwing.punished_0_25s.def_wr_pct).toFixed(1);

  const storyItems: [StoryAct, ...StoryAct[]] = [
    {
      id: 'problem',
      num: '01',
      tag: 'The Problem',
      chapterTitle: 'The Broadcast Blind Spot',
      subtitle: 'Stream cameras follow 1 of 10 players and miss buy-phase traps.',
      heroMetric: `${unanchoredPct ?? '98.6'}%`,
      heroMetricLabel: `${siteAGap?.label ?? 'Site A'} Left Un-Anchored · ${heroTeam.team_name} on Haven`,
      accentTone: 'mint',
      narrative:
        'Broadcast VODs cut away from buy phase, hiding where opponents stack Sentinel utility before barriers drop. Barrierdrop reconstructs every defense anchor directly from official GRID telemetry onto 60cm site boundaries.',
      bars:
        havenSites.length > 0
          ? havenSites.map((s) => ({
              label: `${s.label} Buy-Phase Traps`,
              valueLabel: `${s.pct.toFixed(1)}% (${s.count} rds)`,
              pct: Math.max(2, Math.min(100, s.pct)),
              tone: s.pct < 5 ? 'crimson' : s.pct > 45 ? 'mint' : 'muted',
            }))
          : [
              { label: 'Site A Buy-Phase Traps', valueLabel: '1.4%', pct: 3, tone: 'crimson' },
              { label: 'Site B Buy-Phase Traps', valueLabel: '58.6%', pct: 59, tone: 'mint' },
              { label: 'Site C Buy-Phase Traps', valueLabel: '40.0%', pct: 40, tone: 'muted' },
            ],
      actionLabel: 'See Haven Sentinel Brief',
      icon: EyeOff,
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '1' });
      },
    },
    {
      id: 'urgency',
      num: '02',
      tag: 'Why It Matters',
      chapterTitle: 'The 10-Minute Stage Clock',
      subtitle: 'Early opening duels swing halves by 36 points before round two settles.',
      heroMetric: `-${opSwingDelta} pp`,
      heroMetricLabel: `Defense Win-Rate Collapse When 0-20s Operator Is Punished`,
      accentTone: 'crimson',
      narrative:
        'Coaches prepping overnight have ten minutes in the huddle, never enough time for forty dashboards. Knowing when an opponent buys an Operator and how 0-20s utility shuts it down decides halves before pistol eco settles.',
      bars: [
        {
          label: 'Operator Lands 0-20s Opening Kill',
          valueLabel: `${opSwing.early_kill_0_20s.def_wr_pct}% Def WR`,
          pct: opSwing.early_kill_0_20s.def_wr_pct,
          tone: 'crimson',
        },
        {
          label: 'Operator Denied 0-20s First Pick',
          valueLabel: `${opSwing.denied_0_20s.def_wr_pct}% Def WR`,
          pct: opSwing.denied_0_20s.def_wr_pct,
          tone: 'muted',
        },
        {
          label: 'Operator Punished Within 0-25s',
          valueLabel: `${opSwing.punished_0_25s.def_wr_pct}% Def WR`,
          pct: opSwing.punished_0_25s.def_wr_pct,
          tone: 'mint',
        },
      ],
      actionLabel: 'Inspect Operator Window',
      icon: Clock,
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '3' });
      },
    },
    {
      id: 'solution',
      num: '03',
      tag: 'The Solution',
      chapterTitle: 'One Honest Page. Zero Bluffing.',
      subtitle: 'Three callable rules backed by 717 chronological folds and hard refusal gates.',
      heroMetric: `${audit ? audit.walkforward.expanding_folds : 717} FOLDS`,
      heroMetricLabel: `${manifest.corpus_summary.valid_finished_games.toLocaleString()} Pro Games · Zero Future Leakage`,
      accentTone: 'mint',
      narrative:
        'Barrierdrop distills the entire match into 3 rules you can call live: Buy-Phase Sentinel Anchors, 0-20s Calibrated Aim Corridors, and Operator Economy Triggers. Anything under 10 games or without physical flight is locked automatically.',
      bars: [
        {
          label: 'Verified Pro Series Processed',
          valueLabel: `${manifest.corpus_summary.valid_series_processed} / ${audit ? audit.corpus.raw_val_series : 857} series`,
          pct: 95,
          tone: 'mint',
        },
        {
          label: '5Hz Class-A Corridor Containment',
          valueLabel: `${audit ? audit.walkforward.expanding_717.task_c_corridor_5hz.p25_p75_containment_pct : 53.1}% vs 50% nominal`,
          pct: 78,
          tone: 'mint',
        },
        {
          label: 'Fake Overlay Landings Plotted',
          valueLabel: '0% (Hard Refused)',
          pct: 4,
          tone: 'crimson',
        },
      ],
      actionLabel: 'View Verification Proof',
      icon: CheckCircle2,
      onAction: () => {
        playSfx('tab');
        onEnterAudit();
      },
    },
  ];

  const selectedStory = storyItems.find((s) => s.id === activeStory) ?? storyItems[0];

  const operatives: [OperativeProfile, ...OperativeProfile[]] = [
    {
      id: 'warden',
      index: '01 +',
      name: 'Warden',
      role: 'Rule 01 · Trap Anchors',
      portrait: '/art/op-01-warden.webp',
      portraitAlt: 'Warden original Barrierdrop tactical guide holding a glowing cyan barrier emitter',
      headlineMetric: unanchoredPct ? `${unanchoredPct}%` : 'BUY-PHASE',
      headlineLabel: siteAGap ? `${siteAGap.label} Left Un-Anchored` : 'Off-Camera Freezetime Setup',
      problemSolved: 'Broadcast cameras miss buy-phase Sentinel setups.',
      howToUse: 'Click Card 01 to highlight open sites before calling defaults.',
      liveProof: `+${precedent.avoid_sentinel.planted_3site.delta_pp} pp 3-site post-plant lift`,
      summary:
        'Maps every buy-phase Sentinel trap onto original 60cm site boundaries and flags any site left open below 5% of defense rounds.',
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
      role: 'Rule 02 · Opening Utility',
      portrait: '/art/op-02-vector.webp',
      portraitAlt: 'Vector original Barrierdrop tactical guide wearing an optical rangefinder visor',
      headlineMetric: audit ? `${audit.physics.weighted_med_angle_deg}°` : '5Hz RAY',
      headlineLabel: audit ? `±${audit.physics.weighted_cv_mae_m}m Aim Precision` : 'Calibrated Aim Corridors',
      problemSolved: 'Raw casts never tell you where opening utility flies.',
      howToUse: 'Toggle Layer 02 to plan anti-flash timings and safe lanes.',
      liveProof: audit
        ? `${audit.physics.total_verified_class_a_hits.toLocaleString()} verified 5Hz casts`
        : '5Hz Physics Verified',
      summary:
        'Plots verified 0-20s ballistic aim corridors from 5Hz 3D look vectors while explicitly refusing fake landing guesses for map-overlay smokes.',
      ctaLabel: 'Inspect Opening Corridors',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '2' });
      },
    },
    {
      id: 'vanguard',
      index: '03 +',
      name: 'Vanguard',
      role: 'Rule 03 · Sniper Economy',
      portrait: '/art/op-03-vanguard.webp',
      portraitAlt: 'Vanguard original Barrierdrop tactical guide carrying an experimental tactical rifle',
      headlineMetric: heroOpPeak ? `${heroOpPeak.toFixed(1)}%` : 'OP TRIGGER',
      headlineLabel: `Peak Op Buy at $35k+ (${heroTeam.team_name})`,
      problemSolved: 'Dry-peeking an unexpected Operator throws away full-buy rounds.',
      howToUse: 'Read the $28k/$35k bank triggers to prep early anti-Op utility.',
      liveProof: `${opSwing.early_kill_0_20s.def_wr_pct}% -> ${opSwing.punished_0_25s.def_wr_pct}% round swing`,
      summary:
        "Tracks each team's primary AWPer and exact team net-worth thresholds so players know before buy phase ends when the Operator is live.",
      ctaLabel: 'Inspect Sniper Triggers',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '3' });
      },
    },
    {
      id: 'cipher',
      index: '04 +',
      name: 'Cipher',
      role: 'Cloud9 Self-Scout',
      portrait: '/art/op-04-cipher.webp',
      portraitAlt: 'Cipher original Barrierdrop analyst reviewing a glowing holographic map',
      headlineMetric: c9HavenPrimary ? `${c9HavenPrimary.primary_pct}%` : 'SELF-TELL',
      headlineLabel: c9HavenPrimary
        ? `C9 GC Stacks ${c9HavenPrimary.primary_site} on Haven`
        : 'Spot Your Own Habits First',
      problemSolved: 'Rivals anti-strat your predictable setups before you notice.',
      howToUse: 'Switch between Cloud9 GC (5Hz) and Cloud9 VCT (1Hz) tabs.',
      liveProof: 'Auto-flags habits vs league median',
      summary:
        'Turns the exact same scouting engine inward on Cloud9 rosters to uncover over-stacked sites and predictable sniper economy tells.',
      ctaLabel: 'Open Cloud9 Self-Scout',
      onAction: () => {
        playSfx('tab');
        onEnterSelfScout('haven');
      },
    },
    {
      id: 'breaker',
      index: '05 +',
      name: 'Breaker',
      role: 'Low-Sample Guard',
      portrait: '/art/op-05-breaker.webp',
      portraitAlt: 'Breaker original Barrierdrop guardian holding a crimson-edged tactical barrier',
      headlineMetric: `${c9SummitBrief?.map_corpus_games ?? 3} < 10`,
      headlineLabel: 'Hard Refusal Below 10 Games',
      problemSolved: 'Analytics tools often bluff fake percentages on tiny samples.',
      howToUse: 'Open Summit to see how Barrierdrop locks unreliable numbers.',
      liveProof: 'Zero hallucinated percentages',
      summary:
        'Whenever a map has fewer than 10 corpus games, Breaker locks every percentage call and switches the canvas to Observed Corridors Only.',
      ctaLabel: 'Test Summit Refusal Gate',
      onAction: () => {
        playSfx('refused');
        onEnterSelfScout('summit');
      },
    },
    {
      id: 'arbiter',
      index: '06 +',
      name: 'Arbiter',
      role: '717-Fold Proof',
      portrait: '/art/op-06-arbiter.webp',
      portraitAlt: 'Arbiter original Barrierdrop auditor holding a glowing tactical verification seal',
      headlineMetric: `${audit ? audit.walkforward.expanding_folds : 717}`,
      headlineLabel: 'Chronological Walk-Forward Folds',
      problemSolved: 'Coaches need proof that scouting numbers actually hold up.',
      howToUse: 'Inspect all 4 audit tabs, killed hypotheses, and license rules.',
      liveProof: `${audit ? audit.killed_hypotheses.length : 5} weak hypotheses killed early`,
      summary:
        'Publishes every accuracy fold, calibration kill-switch, and disproven hypothesis openly so coaches can trust every single stat.',
      ctaLabel: 'Open Audit Evidence',
      onAction: () => {
        playSfx('tab');
        onEnterAudit();
      },
    },
  ];

  const activeOp = operatives.find((o) => o.id === selectedOp) ?? operatives[0];

  const toggleRegionCad = (key: 'haven' | 'self-scout' | 'summit') => {
    playSfx('click');
    setCadRegionView((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div ref={rootRef} className="w-full overflow-x-clip">
      {/* =====================================================================
          SECTION 1: RESTORED RUINED KING x KAMUI 3-COLUMN HERO STAGE
          Towering Center Strategist + Clear Value Prop + Painted Mint Brush CTA
          ===================================================================== */}
      <section className="hero-stage relative overflow-hidden pt-8 text-[var(--light-text)] sm:pt-12 lg:pt-14">
        <img
          src="/art/hero-world-bg.webp"
          alt=""
          width={1280}
          height={720}
          fetchPriority="high"
          className="hero-bg-img"
        />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-[1380px] px-4 md:px-8">
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(290px,0.9fr)_minmax(0,0.98fr)] lg:gap-4">
            {/* LEFT WING: Cinematic Prologue Hook + Signature Painted Brush CTA */}
            <div className="gsap-hero-wing order-1 flex flex-col items-center pb-4 text-center lg:items-start lg:pb-16 lg:text-left">
              <div className="flex items-center gap-2.5">
                <BarrierdropCrest className="h-7 w-7 shrink-0" />
                <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--mint-brush)]">
                  Prologue · Official GRID Telemetry
                </span>
              </div>

              <h1 className="font-epic wordmark-engraved mt-3 text-4xl font-extrabold uppercase tracking-[0.06em] text-[var(--light-text)] sm:text-5xl xl:text-[58px]">
                BARRIERDROP
              </h1>

              <p className="font-display mt-3 max-w-[390px] text-lg font-semibold leading-snug text-[var(--light-text)] sm:text-xl">
                The broadcast camera watches 1 player. The other 9 place traps before round one.
              </p>

              <p className="mt-2.5 max-w-[370px] text-sm leading-relaxed text-[var(--light-secondary)]">
                One-page VALORANT match briefs distilled from{' '}
                <strong className="font-semibold text-[var(--light-text)]">
                  {manifest.corpus_summary.valid_finished_games.toLocaleString()} official pro games
                </strong>
                .
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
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
                  className="brush-cta-mint inline-flex min-h-[56px] min-w-[236px] items-center justify-center gap-2 px-8 font-epic text-sm font-extrabold uppercase tracking-[0.12em]"
                >
                  <span>Open Live Brief</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href="#story-arc"
                  onClick={() => playSfx('click')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/65 px-4 text-xs font-semibold text-[var(--light-secondary)] transition-colors hover:border-[var(--mint-brush)] hover:text-[var(--light-text)]"
                >
                  <span>Read the 3-Act Story</span>
                  <ArrowDown className="h-3.5 w-3.5 text-[var(--mint-brush)]" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* CENTER STAGE: Towering Original Barrierdrop Chief Strategist Cutout */}
            <div className="gsap-hero-center order-2 relative mx-auto flex w-full max-w-[270px] flex-col items-center justify-end sm:max-w-[360px] lg:max-w-none">
              <img
                src="/art/hero-strategist-cutout.webp"
                alt="Original Barrierdrop tactical analyst holding a glowing emerald barrier prism"
                width={731}
                height={1080}
                fetchPriority="high"
                className="hero-plate-img hero-cutout-img relative z-10 -mb-4 sm:-mb-8 lg:-mb-12"
              />
            </div>

            {/* RIGHT WING: Live Editorial Field Signal + Haven Snapshot Card */}
            <div className="gsap-hero-wing order-3 flex flex-col items-center pb-10 text-center lg:items-end lg:pb-16 lg:text-right">
              <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--light-muted)]">
                Live Field Transmission
              </span>

              <div className="font-display wordmark-engraved mt-1 text-5xl font-extrabold leading-none text-[var(--mint-brush)] sm:text-6xl">
                {unanchoredPct ? `${unanchoredPct}%` : '3 RULES'}
              </div>

              <div className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--light-text)]">
                {siteAGap
                  ? `${siteAGap.label} Left Un-Anchored · ${heroTeam.team_name}`
                  : `${heroTeam.team_name} · Haven Brief`}
              </div>

              <div className="mt-3 h-1 w-12 rounded-full bg-[var(--signal-crimson)]" aria-hidden="true" />

              {/* Compact Interactive Haven Snapshot Card Anchored to Live Telemetry */}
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
                className="group relative mt-5 w-full max-w-[330px] overflow-hidden rounded-2xl border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)]/90 text-left shadow-2xl transition-colors hover:border-[var(--mint-brush)]"
              >
                <div className="relative aspect-[16/8.5] w-full overflow-hidden">
                  <img
                    src="/art/region-haven.webp"
                    alt="Haven tactical arena preview showing FlyQuest Red Site A defense gap"
                    width={1280}
                    height={720}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--obsidian-deep)] via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-[var(--obsidian-deep)]/90 px-2.5 py-1 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--mint-brush)]">
                    HAVEN · 5Hz · {heroBrief?.valid_games ?? 12}G
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--light-text)] group-hover:text-[var(--mint-brush)]">
                      Inspect Interactive 60cm War-Table
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--light-muted)]">
                      {manifest.corpus_summary.public_teams_exported} Teams · {manifest.corpus_summary.maps_total} Maps · Zero Login
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--mint-brush)]" aria-hidden="true" />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Iconic Hero-to-Dark Seam with Diamond-Framed Barrierdrop Crest Medallion */}
        <div className="relative z-20 mt-1">
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
            <div className="flex h-12 w-12 rotate-45 items-center justify-center rounded-lg border-2 border-[var(--mint-brush)]/70 bg-[var(--obsidian-deep)] shadow-2xl">
              <div className="-rotate-45">
                <BarrierdropCrest className="h-7 w-7" />
              </div>
            </div>
          </div>
          <TornBandSeam fillClass="fill-[var(--obsidian-deep)]" variant="a" />
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: EDITORIAL STORYTELLING CHAPTERS (Cohesive with Sections 3-6)
          Chapter 01: 3-Act Interactive Story Stage + Visual Evidence Bars
          Chapter 02: Connected 60-Second Coach Ritual Rail -> Deploy Console
          ===================================================================== */}
      <section id="story-arc" className="obsidian-mist-band relative z-10 text-[var(--light-text)]">
        <div className="mx-auto max-w-[1320px] px-4 py-14 md:px-8 md:py-20">
          {/* CHAPTER 01 HEADER */}
          <div className="flex flex-col items-start justify-between gap-4 border-b border-[var(--border-dark)] pb-6 md:flex-row md:items-end">
            <div>
              <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--mint-brush)]">
                Chapter 01 · From Blind Spot to Stage Brief
              </span>
              <h2 className="font-epic mt-1.5 text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--light-text)] sm:text-4xl">
                Why Coaches Use Barrierdrop
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--light-secondary)] sm:text-sm md:text-right">
              Follow the three acts below to see the exact problem broadcast VODs miss, why early rounds decide halves, and how Barrierdrop solves it cleanly.
            </p>
          </div>

          {/* ASYMMETRIC 2-COLUMN EDITORIAL STORY STAGE (Echoing Section 3's Crimson/Paper Contrast) */}
          <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-8">
            {/* LEFT COLUMN: 3-Act Vertical Narrative Spine */}
            <div className="flex flex-col justify-between gap-3" role="group" aria-label="Barrierdrop 3-act product story">
              {storyItems.map((act) => {
                const Icon = act.icon;
                const isSelected = act.id === selectedStory.id;
                const isCrimson = act.accentTone === 'crimson';
                return (
                  <button
                    key={act.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      playSfx('click');
                      setActiveStory(act.id);
                    }}
                    className={`gsap-story-act group relative flex items-start gap-4 rounded-2xl border p-5 text-left transition-all ${
                      isSelected
                        ? isCrimson
                          ? 'border-[var(--signal-crimson)] bg-[var(--obsidian-elev)] shadow-xl'
                          : 'border-[var(--mint-brush)] bg-[var(--obsidian-elev)] shadow-xl'
                        : 'border-[var(--border-dark)] bg-[var(--obsidian-deep)]/55 hover:border-[var(--border-dark-strong)] hover:bg-[var(--obsidian-elev)]/50'
                    }`}
                  >
                    <div
                      className={`font-display shrink-0 text-4xl font-extrabold leading-none ${
                        isSelected
                          ? isCrimson
                            ? 'text-[var(--signal-crimson)]'
                            : 'text-[var(--mint-brush)]'
                          : 'text-[var(--light-muted)]/60 group-hover:text-[var(--light-secondary)]'
                      }`}
                    >
                      {act.num}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isSelected
                              ? isCrimson
                                ? 'text-[var(--signal-crimson)]'
                                : 'text-[var(--mint-brush)]'
                              : 'text-[var(--light-muted)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--light-muted)]">
                          Act {act.num} · {act.tag}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-lg font-bold text-[var(--light-text)]">
                        {act.chapterTitle}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--light-secondary)]">
                        {act.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* RIGHT COLUMN: Living Visual Evidence Dossier (Warm Paper + Crimson/Emerald Header) */}
            <div
              ref={storyStageRef}
              className="flex flex-col overflow-hidden rounded-3xl bg-[var(--alabaster)] text-[var(--ink-text)] shadow-2xl"
            >
              {/* Dramatic Top Metric Band (Crimson for Urgency, Deep Emerald-Obsidian for Problem/Solution) */}
              <div
                className={`p-6 text-[var(--light-text)] sm:p-7 ${
                  selectedStory.accentTone === 'crimson'
                    ? 'bg-[var(--signal-crimson)]'
                    : 'bg-[var(--obsidian)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-black/25 px-3 py-1 font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--light-text)]">
                    Act {selectedStory.num} · {selectedStory.tag}
                  </span>
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--light-text)]/80">
                    LIVE DATASET EVIDENCE
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
                  <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)] sm:text-5xl">
                    {selectedStory.heroMetric}
                  </div>
                  <div className="text-xs font-semibold text-[var(--light-text)]/90">
                    {selectedStory.heroMetricLabel}
                  </div>
                </div>
              </div>

              {/* Warm Paper Body: Narrative + Pure-SVG Proportional Evidence Bars + CTA */}
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {selectedStory.narrative}
                  </p>

                  {/* Live Pure-SVG Visual Comparison Bars (100% CSP-Safe, Zero Inline Styles) */}
                  <div className="mt-5 space-y-3.5 rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                    {selectedStory.bars.map((bar) => (
                      <div key={bar.label}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[var(--ink-text)]">{bar.label}</span>
                          <span
                            className={`font-mono-num font-bold ${
                              bar.tone === 'crimson'
                                ? 'text-[var(--signal-crimson-dark)]'
                                : bar.tone === 'mint'
                                  ? 'text-[var(--c9-cyan-dark)]'
                                  : 'text-[var(--ink-muted)]'
                            }`}
                          >
                            {bar.valueLabel}
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 100 7"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
                        >
                          <rect x="0" y="0" width="100" height="7" rx="3.5" className="meter-track" />
                          <rect
                            x="0"
                            y="0"
                            width={Math.max(4, Math.min(100, bar.pct))}
                            height="7"
                            rx="3.5"
                            data-tone={bar.tone === 'mint' ? 'cyan' : bar.tone === 'crimson' ? 'crimson' : 'muted'}
                            className="meter-fill"
                          />
                        </svg>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-bone)] pt-4">
                  <button
                    type="button"
                    onClick={selectedStory.onAction}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--obsidian)] px-6 text-xs font-bold text-[var(--paper-card)] transition-colors hover:bg-[var(--signal-crimson)]"
                  >
                    <span>{selectedStory.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
                    Act {selectedStory.num} / 03
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* CHAPTER 02: THE 60-SECOND COACH RITUAL (Connected Horizontal Timeline Rail -> Deploy Console) */}
          <div id="how-it-works" className="mt-16 border-t border-[var(--border-dark)] pt-14">
            <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
              <div>
                <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--mint-brush)]">
                  Chapter 02 · How To Use Barrierdrop
                </span>
                <h2 className="font-epic mt-1.5 text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--light-text)] sm:text-4xl">
                  How to Prep a Match in 3 Steps
                </h2>
              </div>
              <span className="font-mono-num text-xs text-[var(--light-muted)]">
                Under 60 seconds · Zero setup required
              </span>
            </div>

            {/* Connected Horizontal Editorial Rail (Zero Boxy SaaS Cards!) */}
            <div className="relative mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
              {/* Desktop horizontal connector hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-8 right-8 top-5 hidden h-px bg-gradient-to-r from-[var(--mint-brush)]/60 via-[var(--border-dark-strong)] to-[var(--signal-crimson)]/60 md:block"
              />
              {[
                {
                  num: '01',
                  title: 'Pick opponent & map',
                  desc: 'Select any of the 38 pro teams and 13 VALORANT arenas below. Low-sample maps lock automatically.',
                  icon: SlidersHorizontal,
                },
                {
                  num: '02',
                  title: 'Click any rule & VOD slot',
                  desc: 'Isolate traps, opening utility, or sniper triggers on the 60cm map and tap any VOD round for instant context.',
                  icon: Target,
                },
                {
                  num: '03',
                  title: 'Walk into the stage huddle',
                  desc: 'Copy a formatted Discord summary for your players or print a clean single-page landscape coach sheet.',
                  icon: FileDown,
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="gsap-ritual-step relative">
                    <div className="flex items-center gap-3">
                      <span className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--mint-brush)]/60 bg-[var(--obsidian-deep)] text-[var(--mint-brush)] shadow-lg">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-display text-3xl font-extrabold leading-none text-[var(--light-text)]/25">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="font-display mt-4 text-lg font-bold text-[var(--light-text)]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--light-secondary)]">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Integrated Tactical Deploy Command Console */}
            <div className="mt-10 rounded-3xl border border-[var(--mint-brush)]/25 bg-[var(--obsidian-elev)]/85 p-5 shadow-2xl md:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-dark)] pb-3">
                <span className="font-mono-num text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mint-brush)]">
                  Step 01 Live Console · Try It Right Now
                </span>
                <span className="font-mono-num text-[11px] text-[var(--light-muted)]">
                  {manifest.corpus_summary.valid_series_processed} pro series indexed
                </span>
              </div>

              <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[var(--light-secondary)]">
                    Target Squad ({manifest.teams.length} Teams)
                  </span>
                  <select
                    aria-label="Quick launch target squad"
                    value={quickTeamId}
                    onChange={(e) => {
                      playSfx('click');
                      setQuickTeamId(e.target.value);
                    }}
                    className="min-h-[48px] w-full rounded-xl border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)] px-3.5 text-sm font-medium text-[var(--light-text)] transition-colors hover:border-[var(--mint-brush)]"
                  >
                    {manifest.teams.map((t) => (
                      <option key={t.team_id} value={t.team_id}>
                        {t.team_name} ({t.valid_games_total}g · {t.primary_hz})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[var(--light-secondary)]">
                    Battleground Map ({manifest.maps.length} CAD Arenas)
                  </span>
                  <select
                    aria-label="Quick launch battleground map"
                    value={quickMapName}
                    onChange={(e) => {
                      playSfx('click');
                      setQuickMapName(e.target.value);
                    }}
                    className="min-h-[48px] w-full rounded-xl border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)] px-3.5 text-sm font-medium text-[var(--light-text)] transition-colors hover:border-[var(--mint-brush)]"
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
                  className="brush-cta-mint inline-flex min-h-[50px] items-center justify-center gap-1.5 px-8 font-epic text-sm font-extrabold uppercase tracking-[0.12em]"
                >
                  <span>Launch Brief</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Torn edge transitioning downward into Weathered Parchment */}
        <TornBandSeam fillClass="fill-[var(--parchment)]" variant="b" />
      </section>

      {/* =====================================================================
          SECTION 3: THE 6 TACTICAL GUIDES (Restored 6-Card Vertical Showcase Strip
          + Dota 2 VP Gaming Sumi-Ink Crimson/White Editorial Dossier — Made 100% Meaningful!)
          ===================================================================== */}
      <section className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
        <div className="mx-auto max-w-[1360px] px-4 md:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl md:text-5xl">
              The 6 Tactical Guides
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              Original Barrierdrop personas representing the six modules of your scouting workflow. Click any portrait to see the exact problem it solves, how coaches use it, and jump straight into live data.
            </p>
          </div>

          {/* Iconic 6-Column Tall Vertical Portrait Showcase Strip (Soft Rounded Corners) */}
          <div
            className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3"
            role="group"
            aria-label="Barrierdrop tactical guide modules"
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
                  className="gsap-op-card champion-card group flex aspect-[3/4] w-full flex-col justify-end text-left lg:aspect-[2/4.2]"
                >
                  <img
                    src={op.portrait}
                    alt={op.portraitAlt}
                    width={560}
                    height={960}
                    loading="lazy"
                    className="champion-portrait-img absolute inset-0"
                  />
                  {/* Soft Pill Index Badge Top-Left */}
                  <span className="relative z-10 mb-auto ml-2.5 mt-2.5 inline-block self-start rounded-full bg-[var(--obsidian-deep)]/85 px-2.5 py-0.5 font-mono-num text-[10px] font-bold tracking-wider text-[var(--light-text)]">
                    {op.index}
                  </span>

                  {/* Dark Gradient Bottom Nameplate */}
                  <div className="champion-nameplate relative z-10 w-full px-3 pb-3.5 pt-10 text-center">
                    <div
                      className={`font-epic text-sm font-extrabold uppercase tracking-[0.12em] ${
                        isSelected ? 'text-[var(--light-text)]' : 'text-[var(--mint-brush)]'
                      }`}
                    >
                      {op.name}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[var(--light-secondary)]">
                      {op.role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* ICONIC SUMI-INK SPLASH + SOFT-ROUNDED CRIMSON & WHITE EDITORIAL DOSSIER */}
          <div className="relative mt-10">
            <div className="ink-spine-band px-6 py-14 text-[var(--light-text)] sm:px-10 sm:py-16 md:px-14 md:py-20">
              <div
                ref={dossierRef}
                className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,0.95fr)_minmax(0,1.13fr)] lg:gap-4"
              >
                {/* Left Ink Spine Header: Index + Module Title + Live Metric */}
                <div className="flex flex-col justify-between pr-0 lg:pr-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-5xl font-extrabold leading-none text-[var(--light-text)] sm:text-6xl">
                        {activeOp.index}
                      </span>
                      <span className="rounded-full bg-[var(--mint-brush)]/15 px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--mint-brush)]">
                        {activeOp.role}
                      </span>
                    </div>
                    <h3 className="font-epic mt-3 text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--light-text)]">
                      {activeOp.name}
                    </h3>
                    <div className="mt-3 h-1 w-12 rounded-full bg-[var(--signal-crimson)]" aria-hidden="true" />
                  </div>

                  <div className="mt-6">
                    <div className="font-display text-4xl font-extrabold leading-none text-[var(--mint-brush)] sm:text-5xl">
                      {activeOp.headlineMetric}
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                      {activeOp.headlineLabel}
                    </div>
                  </div>
                </div>

                {/* Middle Crimson Tactical Card (Soft Rounded, Clear Problem + Usage) */}
                <div className="flex flex-col justify-between rounded-2xl bg-[var(--signal-crimson)] p-6 text-[var(--paper-card)] shadow-2xl">
                  <div>
                    <div className="border-b border-[var(--paper-card)]/25 pb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--paper-card)]/90">
                      What {activeOp.name} Solves
                    </div>
                    <dl className="mt-4 space-y-3.5 text-xs">
                      <div>
                        <dt className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--paper-card)]/75">
                          Problem Solved
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold leading-snug text-[var(--paper-card)]">
                          {activeOp.problemSolved}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--paper-card)]/75">
                          How to Use
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold leading-snug text-[var(--paper-card)]">
                          {activeOp.howToUse}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--paper-card)]/75">
                          Verified Signal
                        </dt>
                        <dd className="mt-0.5 font-mono-num text-xs font-bold text-[var(--paper-card)]">
                          {activeOp.liveProof}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Right Crisp White Editorial Dossier Block (Soft Rounded + Direct Launch CTA) */}
                <div className="flex flex-col justify-between rounded-2xl bg-[var(--paper-card)] p-6 text-[var(--ink-text)] shadow-2xl sm:p-7">
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--border-bone)] pb-3">
                      <span className="font-epic text-sm font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)]">
                        Module Brief · {activeOp.name}
                      </span>
                      <span className="rounded-full bg-[var(--signal-crimson-soft)] px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[var(--signal-crimson-dark)]">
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
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--obsidian)] px-6 text-xs font-bold text-[var(--paper-card)] transition-colors hover:bg-[var(--signal-crimson)]"
                    >
                      <span>{activeOp.ctaLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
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
          SECTION 4: TORN-EDGE DARK MANIFESTO STRIP (The Three Rules)
          ===================================================================== */}
      <section className="obsidian-mist-band relative text-[var(--light-text)]">
        <TornBandSeam fillClass="fill-[var(--parchment)]" flip={true} variant="a" />

        <div className="mx-auto max-w-3xl px-4 py-14 text-center md:px-8 md:py-20">
          <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.1em] text-[var(--light-text)] sm:text-4xl">
            One Page. Three Rules. Zero Bluffing.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[var(--light-secondary)] sm:text-base">
            Every opponent brief is capped to three clear coaching rules validated across{' '}
            <strong className="font-semibold text-[var(--light-text)]">
              {audit ? audit.walkforward.expanding_folds : 717} zero-leakage chronological folds
            </strong>
            . If a map has fewer than 10 games or an ability has no physical trajectory, Barrierdrop locks the call instead of guessing.
          </p>
        </div>

        <TornBandSeam fillClass="fill-[var(--parchment)]" variant="a" />
      </section>

      {/* =====================================================================
          SECTION 5: THE BATTLEGROUNDS (Restored Ruined King Alternating Arenas
          + 1st./2nd./3rd. Editorial Index + Brush-Masked Art + Live 60cm CAD Flip)
          ===================================================================== */}
      <section className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
        <div className="mx-auto max-w-[1320px] px-4 md:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl md:text-5xl">
              The Battlegrounds
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              Three real match scenarios from our dataset. Flip any painted arena into its live 60cm tactical map right here, or jump into the full brief.
            </p>
          </div>

          <div className="mt-14 space-y-16 md:space-y-24">
            {/* ROW 1 (1st.): FLYQUEST RED · HAVEN */}
            <article className="gsap-battleground grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.35fr)] lg:gap-12">
              <div className="flex flex-col items-center text-center">
                <span className="font-display text-2xl font-extrabold tracking-wide text-[var(--signal-crimson)]">
                  1st.
                </span>
                <RegionEmblem kind="haven" className="mt-2 h-24 w-24 sm:h-28 sm:w-28" />
                <h3 className="font-epic mt-4 text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl">
                  Haven
                </h3>
                <div className="mt-1 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--c9-cyan-dark)]">
                  {heroTeam.team_name} · {heroBrief?.valid_games ?? 12}g HIGH FILM · 5Hz
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {siteAGap
                    ? `${siteAGap.label} is left open ${unanchoredPct}% of defense rounds, while ${heroBrief?.card03_operator?.team_carriers[0]?.player ?? 'their AWPer'} buys Operator ${(heroOpPeak ?? 71.1).toFixed(1)}% on full buys.`
                    : 'Full three-rule tactical brief with off-camera Sentinel setups, opening corridors, and VOD jump slots.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: 'all' });
                  }}
                  className="brush-ribbon-btn mt-6 inline-flex min-h-[48px] min-w-[220px] items-center justify-center px-8 font-epic text-xs font-extrabold uppercase tracking-[0.12em]"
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
                      alt="Painted Haven three-site courtyard arena in golden dusk light"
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
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--border-bone-strong)] bg-[var(--paper-card)] px-4 font-mono-num text-xs font-bold text-[var(--ink-text)] shadow-sm transition-colors hover:bg-[var(--obsidian)] hover:text-[var(--paper-card)]"
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cadRegionView.haven ? 'Show Painted Art' : 'Preview Live 60cm Map'}</span>
                  </button>
                </div>
              </div>
            </article>

            {/* ROW 2 (2nd.): CLOUD9 SELF-SCOUT — Art Left / Crest Right */}
            <article className="gsap-battleground grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.82fr)] lg:gap-12">
              <div className="region-art-shadow order-2 relative lg:order-1">
                <div className="region-art-mask relative aspect-[16/9] w-full overflow-hidden bg-[var(--cad-ground)]">
                  {cadRegionView['self-scout'] ? (
                    <BlueprintCanvas
                      cad={heroCad}
                      brief={c9HavenBrief}
                      activeRule="all"
                      showLayer1={true}
                      showLayer2={true}
                      compact={true}
                      instanceKey="land-c9"
                    />
                  ) : (
                    <img
                      src="/art/region-selfscout.webp"
                      alt="Painted atmospheric moonlit tactical sanctuary with emerald mist"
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
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--border-bone-strong)] bg-[var(--paper-card)] px-4 font-mono-num text-xs font-bold text-[var(--ink-text)] shadow-sm transition-colors hover:bg-[var(--obsidian)] hover:text-[var(--paper-card)]"
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cadRegionView['self-scout'] ? 'Show Painted Art' : 'Preview Live 60cm Map'}</span>
                  </button>
                </div>
              </div>

              <div className="order-1 flex flex-col items-center text-center lg:order-2">
                <span className="font-display text-2xl font-extrabold tracking-wide text-[var(--signal-crimson)]">
                  2nd.
                </span>
                <RegionEmblem kind="self-scout" className="mt-2 h-24 w-24 sm:h-28 sm:w-28" />
                <h3 className="font-epic mt-4 text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl">
                  Cloud9 Self-Scout
                </h3>
                <div className="mt-1 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--c9-cyan-dark)]">
                  C9 GC (5Hz) &amp; C9 VCT (1Hz)
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {c9HavenPrimary
                    ? `Spot Cloud9's own predictable tells before opponents do, such as stacking ${c9HavenPrimary.primary_pct}% of Haven buy-phase traps on ${c9HavenPrimary.primary_site}.`
                    : 'Audit Cloud9 Game Changers and Cloud9 VCT defense habits directly against league benchmarks.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterSelfScout('haven');
                  }}
                  className="brush-ribbon-btn mt-6 inline-flex min-h-[48px] min-w-[220px] items-center justify-center px-8 font-epic text-xs font-extrabold uppercase tracking-[0.12em]"
                >
                  Open C9 Self-Scout
                </button>
              </div>
            </article>

            {/* ROW 3 (3rd.): SUMMIT HARD REFUSAL */}
            <article className="gsap-battleground grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.35fr)] lg:gap-12">
              <div className="flex flex-col items-center text-center">
                <span className="font-display text-2xl font-extrabold tracking-wide text-[var(--signal-crimson)]">
                  3rd.
                </span>
                <RegionEmblem kind="summit" className="mt-2 h-24 w-24 sm:h-28 sm:w-28" />
                <h3 className="font-epic mt-4 text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl">
                  Summit
                </h3>
                <div className="mt-1 inline-flex items-center gap-1.5 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--signal-crimson-dark)]">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>REFUSED · {c9SummitBrief?.map_corpus_games ?? 3} GAMES &lt; 10</span>
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                  With only {c9SummitBrief?.map_corpus_games ?? 3} games below our 10-game floor, Barrierdrop hard-refuses percentage calls instead of bluffing small-sample trends.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('refused');
                    onEnterSelfScout('summit');
                  }}
                  className="brush-ribbon-crimson mt-6 inline-flex min-h-[48px] min-w-[220px] items-center justify-center px-8 font-epic text-xs font-extrabold uppercase tracking-[0.12em]"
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
                      alt="Painted snowbound mountain fortress under storm clouds with crimson beacons"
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
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--signal-crimson)]/40 bg-[var(--paper-card)] px-4 font-mono-num text-xs font-bold text-[var(--signal-crimson-dark)] shadow-sm transition-colors hover:bg-[var(--signal-crimson)] hover:text-[var(--paper-card)]"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cadRegionView.summit ? 'Show Painted Art' : 'Preview Refused Map'}</span>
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
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                Zero-Leakage Folds
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--signal-crimson)]">
                {audit ? audit.killed_hypotheses.length : 5} KILLED
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                Falsified Hypotheses
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)]">
                0 / 12
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                WebStorm Findings / ijhttp
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)]">
                0 RAW
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                Strict CSP &amp; License
              </div>
            </div>
          </div>

          {/* Centered Emblem + Real Navigation Destinations + Legal Attribution */}
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="flex items-center gap-3">
              <BarrierdropCrest className="h-8 w-8" />
              <span className="font-epic text-xl font-extrabold uppercase tracking-[0.14em] text-[var(--light-text)]">
                Barrierdrop
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-[var(--light-secondary)]">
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
