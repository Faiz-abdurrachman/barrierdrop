import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowUpRight,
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

interface StoryPillar {
  id: StoryId;
  index: string;
  tabLabel: string;
  phaseBadge: string;
  title: string;
  heroMetric: string;
  heroMetricLabel: string;
  crimsonHeader: string;
  crimsonPoints: Array<{ label: string; value: string }>;
  narrative: string;
  bars: Array<{ label: string; valueLabel: string; pct: number; tone: 'mint' | 'crimson' | 'muted' }>;
  ctaLabel: string;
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
  const storyDossierRef = useRef<HTMLDivElement>(null);
  const opDossierRef = useRef<HTMLDivElement>(null);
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
  const havenSites = heroBrief?.card01_sentinel?.sites ?? [];
  const opSwingDelta = (opSwing.early_kill_0_20s.def_wr_pct - opSwing.punished_0_25s.def_wr_pct).toFixed(1);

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

        // 3. Staggered ScrollTrigger reveals across How-To Steps, 6 Guides, and Battlegrounds
        const revealGroups = ['.gsap-step-col', '.gsap-op-card', '.gsap-battleground'];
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

  // Brisk GSAP micro-transition when switching The Blind Spot pillars
  useEffect(() => {
    const el = storyDossierRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      void gsap.fromTo(
        el,
        { opacity: 0.85, y: 8 },
        { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    });
    return () => mm.revert();
  }, [activeStory]);

  // Brisk GSAP micro-transition when switching The 6 Tactical Guides
  useEffect(() => {
    const el = opDossierRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      void gsap.fromTo(
        el,
        { opacity: 0.85, y: 8 },
        { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    });
    return () => mm.revert();
  }, [selectedOp]);

  const storyPillars: [StoryPillar, ...StoryPillar[]] = [
    {
      id: 'problem',
      index: '01 +',
      tabLabel: '01 · Buy Phase Blind Spot',
      phaseBadge: 'BUY PHASE · 0:30',
      title: 'Off-Camera Traps',
      heroMetric: `${unanchoredPct ?? '98.6'}%`,
      heroMetricLabel: `${siteAGap?.label ?? 'Site A'} Open · ${heroTeam.team_name} on Haven`,
      crimsonHeader: 'Why Broadcast VODs Fail',
      crimsonPoints: [
        { label: 'Observer POV Limit', value: 'Follows 1 of 10 players at a time' },
        { label: 'Hidden VALORANT Traps', value: 'Alarmbot, Trapwire, Turret, Razorvine' },
        { label: 'Real Haven Discovery', value: `${heroTeam.team_name} stacks Site B, leaves Site A open` },
      ],
      narrative:
        'Broadcast cameras stay on duelists during buy phase, hiding where Sentinels drop traps before the barrier falls. Barrierdrop reads official GRID coordinates directly onto 60cm site boundaries so you see every un-anchored lane before round one.',
      bars:
        havenSites.length > 0
          ? havenSites.map((s) => ({
              label: `${s.label} Buy-Phase Anchors`,
              valueLabel: `${s.pct.toFixed(1)}% (${s.count} rds)`,
              pct: Math.max(2, Math.min(100, s.pct)),
              tone: s.pct < 5 ? 'crimson' : s.pct > 45 ? 'mint' : 'muted',
            }))
          : [
              { label: 'Site A Buy-Phase Anchors', valueLabel: '1.4%', pct: 3, tone: 'crimson' },
              { label: 'Site B Buy-Phase Anchors', valueLabel: '58.6%', pct: 59, tone: 'mint' },
              { label: 'Site C Buy-Phase Anchors', valueLabel: '40.0%', pct: 40, tone: 'muted' },
            ],
      ctaLabel: 'See Haven Sentinel Brief',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '1' });
      },
    },
    {
      id: 'urgency',
      index: '02 +',
      tabLabel: '02 · First 20s Swing',
      phaseBadge: 'OPENING · 1:40 - 1:20',
      title: '10-Minute Huddle Clock',
      heroMetric: `-${opSwingDelta} pp`,
      heroMetricLabel: 'Defense Win-Rate Drop When 0-20s Operator Is Punished',
      crimsonHeader: 'Why Opening Rounds Decide Halves',
      crimsonPoints: [
        { label: 'Stage Prep Constraint', value: 'Coaches get 10 minutes, not 40 charts' },
        { label: 'Operator 4,700¤ Impact', value: `${opSwing.early_kill_0_20s.def_wr_pct}% Def WR on early pick` },
        { label: 'Counter-Strat Payoff', value: `Drops to ${opSwing.punished_0_25s.def_wr_pct}% when punished in 0-25s` },
      ],
      narrative:
        'Teams prepping overnight between tournament matches cannot memorize spreadsheets. Knowing which full-buy bank triggers an Operator (35k+¤) and where early Recon Bolts or Flashes fly lets your IGL call clean anti-Op utility right off barrier drop.',
      bars: [
        {
          label: 'Operator Lands 0-20s Kill',
          valueLabel: `${opSwing.early_kill_0_20s.def_wr_pct}% Def WR`,
          pct: opSwing.early_kill_0_20s.def_wr_pct,
          tone: 'crimson',
        },
        {
          label: 'Operator Denied Early Pick',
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
      ctaLabel: 'Inspect Operator Window',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '3' });
      },
    },
    {
      id: 'solution',
      index: '03 +',
      tabLabel: '03 · Honest 3-Rule Brief',
      phaseBadge: '717 ZERO-LEAKAGE FOLDS',
      title: 'Three Rules. Zero Bluffing.',
      heroMetric: `${manifest.corpus_summary.valid_finished_games.toLocaleString()}`,
      heroMetricLabel: `Official Pro Games · ${manifest.corpus_summary.valid_rounds_parsed.toLocaleString()} Rounds Verified`,
      crimsonHeader: 'What Barrierdrop Guarantees',
      crimsonPoints: [
        { label: 'Hard 3-Rule Cap', value: 'Traps, 0-20s Utility Rays, Sniper Bank' },
        { label: 'Low-Sample Lock', value: 'Refuses percentages below 10 games' },
        { label: 'Physics Honesty', value: 'Zero fake landings for Omen / Astra smokes' },
      ],
      narrative:
        'Every match brief fits on a single printable coach page and links directly to five curated VOD jump rounds. Every rule is backtested across 717 chronological folds with zero future leakage and zero AI hallucination.',
      bars: [
        {
          label: 'Valid Pro Series Audited',
          valueLabel: `${manifest.corpus_summary.valid_series_processed} / ${audit ? audit.corpus.raw_val_series : 857} series`,
          pct: 95,
          tone: 'mint',
        },
        {
          label: '5Hz Ballistic Cone Containment',
          valueLabel: `${audit ? audit.walkforward.expanding_717.task_c_corridor_5hz.p25_p75_containment_pct : 53.1}% vs 50% nominal`,
          pct: 78,
          tone: 'mint',
        },
        {
          label: 'Bluffed Overlay Smoke Landings',
          valueLabel: '0% (Hard Refused)',
          pct: 4,
          tone: 'crimson',
        },
      ],
      ctaLabel: 'View Verification Proof',
      onAction: () => {
        playSfx('tab');
        onEnterAudit();
      },
    },
  ];

  const activePillar = storyPillars.find((s) => s.id === activeStory) ?? storyPillars[0];

  const operatives: [OperativeProfile, ...OperativeProfile[]] = [
    {
      id: 'warden',
      index: '01 +',
      name: 'Warden',
      role: 'Sentinel · Trap Anchors',
      portrait: '/art/op-01-warden.webp',
      portraitAlt: 'Warden original Barrierdrop tactical guide holding a glowing emerald barrier emitter',
      headlineMetric: unanchoredPct ? `${unanchoredPct}%` : 'BUY-PHASE',
      headlineLabel: siteAGap ? `${siteAGap.label} Left Un-Anchored` : 'Off-Camera Freezetime Setup',
      problemSolved: 'Broadcast cameras miss buy-phase Alarmbot, Trapwire, and Turret setups.',
      howToUse: 'Click Rule 01 in the War-Table to highlight open sites before calling defaults.',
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
      role: 'Initiator · Utility Rays',
      portrait: '/art/op-02-vector.webp',
      portraitAlt: 'Vector original Barrierdrop tactical guide wearing an optical rangefinder visor',
      headlineMetric: audit ? `${audit.physics.weighted_med_angle_deg}°` : '5Hz RAY',
      headlineLabel: audit ? `±${audit.physics.weighted_cv_mae_m}m Aim Precision` : 'Calibrated Aim Corridors',
      problemSolved: 'Raw match logs never show where opening Recon Bolts or Fault Lines fly.',
      howToUse: 'Toggle Layer 02 or tap red arrows on the map to plan safe anti-flash lanes.',
      liveProof: audit
        ? `${audit.physics.total_verified_class_a_hits.toLocaleString()} verified 5Hz casts`
        : '5Hz Physics Verified',
      summary:
        'Plots verified 0-20s ballistic aim corridors from 5Hz 3D look vectors while explicitly refusing fake landing guesses for Omen or Astra overlay smokes.',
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
      role: 'Duelist · Operator Bank',
      portrait: '/art/op-03-vanguard.webp',
      portraitAlt: 'Vanguard original Barrierdrop tactical guide carrying an experimental tactical rifle',
      headlineMetric: heroOpPeak ? `${heroOpPeak.toFixed(1)}%` : 'OP TRIGGER',
      headlineLabel: `Peak Op Buy at 35k+¤ (${heroTeam.team_name})`,
      problemSolved: 'Dry-peeking an unexpected 4,700¤ Operator throws away full-buy rounds.',
      howToUse: 'Read the 28k¤ and 35k+¤ economy triggers to prep early anti-Op utility.',
      liveProof: `${opSwing.early_kill_0_20s.def_wr_pct}% -> ${opSwing.punished_0_25s.def_wr_pct}% round swing`,
      summary:
        "Tracks each team's primary Operator and Outlaw carriers across economy thresholds so players know before buy phase ends when the sniper is live.",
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
      role: 'Cloud9 · Self-Scout',
      portrait: '/art/op-04-cipher.webp',
      portraitAlt: 'Cipher original Barrierdrop analyst reviewing a glowing holographic map',
      headlineMetric: c9HavenPrimary ? `${c9HavenPrimary.primary_pct}%` : 'SELF-TELL',
      headlineLabel: c9HavenPrimary
        ? `C9 GC Stacks ${c9HavenPrimary.primary_site} on Haven`
        : 'Spot Your Own Habits First',
      problemSolved: 'Rivals anti-strat your predictable setups before you notice them.',
      howToUse: 'Switch between Cloud9 GC (5Hz) and Cloud9 VCT (1Hz) inside Self-Scout.',
      liveProof: 'Auto-flags habits vs league median',
      summary:
        'Turns the exact same scouting engine inward on Cloud9 rosters to uncover over-stacked sites and predictable Operator economy tells.',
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
      role: 'Refusal · <10g Guard',
      portrait: '/art/op-05-breaker.webp',
      portraitAlt: 'Breaker original Barrierdrop guardian holding a crimson-edged tactical barrier',
      headlineMetric: `${c9SummitBrief?.map_corpus_games ?? 3} < 10`,
      headlineLabel: 'Hard Refusal Below 10 Games',
      problemSolved: 'Analytics tools often bluff fake percentages on tiny map samples.',
      howToUse: 'Open Summit to see how Barrierdrop locks unreliable numbers cleanly.',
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
      role: 'Audit · 717-Fold Proof',
      portrait: '/art/op-06-arbiter.webp',
      portraitAlt: 'Arbiter original Barrierdrop auditor holding a glowing tactical verification seal',
      headlineMetric: `${audit ? audit.walkforward.expanding_folds : 717}`,
      headlineLabel: 'Chronological Walk-Forward Folds',
      problemSolved: 'Coaches need hard proof that scouting numbers actually hold up.',
      howToUse: 'Inspect all 4 audit tabs, killed hypotheses, and GRID license rules.',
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
          SECTION 1: CINEMATIC HERO STAGE (3-Second Clarity, Zero AI Badges)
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
            {/* LEFT WING: Brand Mark + Sharp VALORANT Hook + Primary Brush CTA */}
            <div className="gsap-hero-wing order-1 flex flex-col items-center pb-4 text-center lg:items-start lg:pb-16 lg:text-left">
              <div className="flex items-center gap-2.5">
                <BarrierdropCrest className="h-8 w-8 shrink-0" />
                <span className="font-mono-num text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--mint-brush)]">
                  VALORANT Match Briefs
                </span>
              </div>

              <h1 className="font-epic wordmark-engraved mt-3 text-4xl font-extrabold uppercase tracking-[0.06em] text-[var(--light-text)] sm:text-5xl xl:text-[58px]">
                BARRIERDROP
              </h1>

              <p className="font-display mt-3 max-w-[390px] text-lg font-semibold leading-snug text-[var(--light-text)] sm:text-xl">
                The broadcast watches 1 player. The other 9 place traps before the barrier drops.
              </p>

              <p className="mt-2.5 max-w-[370px] text-sm leading-relaxed text-[var(--light-secondary)]">
                One-page scouting briefs distilled from{' '}
                <strong className="font-semibold text-[var(--light-text)]">
                  {manifest.corpus_summary.valid_finished_games.toLocaleString()} official pro games
                </strong>
                , across {manifest.corpus_summary.public_teams_exported} VCT &amp; GC teams and{' '}
                {manifest.corpus_summary.maps_total} original 60cm maps.
              </p>

              <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row lg:items-center">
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
                  className="brush-cta-mint inline-flex min-h-[58px] min-w-[250px] items-center justify-center gap-2 px-9 font-epic text-sm font-extrabold uppercase tracking-[0.12em]"
                >
                  <span>Launch War-Table</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href="#blind-spot"
                  onClick={() => playSfx('click')}
                  className="nav-brush-link text-xs font-bold uppercase tracking-[0.1em] text-[var(--light-secondary)] hover:text-[var(--light-text)]"
                >
                  <span>See Why It Matters</span>
                  <ArrowDown className="ml-1.5 h-3.5 w-3.5 text-[var(--mint-brush)]" aria-hidden="true" />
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

            {/* RIGHT WING: Live Haven Field Signal + Direct Map Preview Card */}
            <div className="gsap-hero-wing order-3 flex flex-col items-center pb-10 text-center lg:items-end lg:pb-16 lg:text-right">
              <span className="font-mono-num text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--light-muted)]">
                Live Haven Signal
              </span>

              <div className="font-display wordmark-engraved mt-1 text-5xl font-extrabold leading-none text-[var(--mint-brush)] sm:text-6xl">
                {unanchoredPct ? `${unanchoredPct}%` : '3 RULES'}
              </div>

              <div className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--light-text)]">
                {siteAGap
                  ? `${siteAGap.label} Left Open · ${heroTeam.team_name}`
                  : `${heroTeam.team_name} · Haven Brief`}
              </div>

              <div className="mt-3 h-1 w-12 rounded-full bg-[var(--signal-crimson)]" aria-hidden="true" />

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
                      Inspect Haven 60cm Map
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--light-muted)]">
                      Freezetime Traps · 0-20s Rays · Op Bank
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--mint-brush)]" aria-hidden="true" />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Hero-to-Parchment Seam with Diamond-Framed New Brand Crest Medallion */}
        <div className="relative z-20 mt-1">
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
            <div className="flex h-13 w-13 rotate-45 items-center justify-center rounded-lg border-2 border-[var(--mint-brush)]/80 bg-[var(--obsidian-deep)] shadow-2xl">
              <div className="-rotate-45">
                <BarrierdropCrest className="h-8 w-8" />
              </div>
            </div>
          </div>
          <TornBandSeam fillClass="fill-[var(--parchment)]" variant="a" />
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: THE BLIND SPOT (Problem -> Urgency -> Solution)
          Rebuilt on Weathered Parchment + Sumi-Ink Crimson/White Editorial Stage
          Matching Sections 4 & 5's Exact Character — Zero SaaS Slop, Zero AI Badges!
          ===================================================================== */}
      <section id="blind-spot" className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
        <div className="mx-auto max-w-[1360px] px-4 md:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl md:text-5xl">
              The Blind Spot
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              Broadcast VODs hide freezetime setups, coaches get ten minutes before stage, and small map samples lie. Select any pillar below to see the exact proof.
            </p>
          </div>

          {/* 3 Clean Painted-Brush Underline Pillar Tabs (Zero Dark SaaS Boxes) */}
          <div
            className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-6"
            role="group"
            aria-label="Barrierdrop problem, urgency, and solution pillars"
          >
            {storyPillars.map((pillar) => {
              const isSelected = pillar.id === activePillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  aria-pressed={isSelected}
                  data-active={isSelected ? 'true' : 'false'}
                  data-tone={pillar.id === 'urgency' ? 'crimson' : 'mint'}
                  onClick={() => {
                    playSfx('click');
                    setActiveStory(pillar.id);
                  }}
                  className={`nav-brush-link font-epic text-xs font-extrabold uppercase tracking-[0.1em] sm:text-sm ${
                    isSelected ? 'text-[var(--ink-text)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-text)]'
                  }`}
                >
                  {pillar.tabLabel}
                </button>
              );
            })}
          </div>

          {/* SUMI-INK SPLASH + OVERLAPPING CRIMSON & WARM PAPER EDITORIAL STAGE */}
          <div className="relative mt-6">
            <div className="ink-spine-band px-6 py-14 text-[var(--light-text)] sm:px-10 sm:py-16 md:px-14 md:py-20">
              <div
                ref={storyDossierRef}
                className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,0.92fr)_minmax(0,1.18fr)] lg:gap-4"
              >
                {/* Left Ink Column: Oversized Editorial Index + VALORANT Phase + Live Stat */}
                <div className="flex flex-col justify-between pr-0 lg:pr-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-5xl font-extrabold leading-none text-[var(--light-text)] sm:text-6xl">
                        {activePillar.index}
                      </span>
                      <span className="rounded-full bg-[var(--mint-brush)]/15 px-3 py-1 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--mint-brush)]">
                        {activePillar.phaseBadge}
                      </span>
                    </div>
                    <h3 className="font-epic mt-3 text-3xl font-extrabold uppercase tracking-[0.06em] text-[var(--light-text)]">
                      {activePillar.title}
                    </h3>
                    <div className="mt-3 h-1 w-12 rounded-full bg-[var(--signal-crimson)]" aria-hidden="true" />
                  </div>

                  <div className="mt-6">
                    <div className="font-display text-4xl font-extrabold leading-none text-[var(--mint-brush)] sm:text-5xl">
                      {activePillar.heroMetric}
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                      {activePillar.heroMetricLabel}
                    </div>
                  </div>
                </div>

                {/* Middle Crimson Tactical Card: Hard VALORANT Reality */}
                <div className="flex flex-col justify-between rounded-2xl bg-[var(--signal-crimson)] p-6 text-[var(--paper-card)] shadow-2xl">
                  <div>
                    <div className="border-b border-[var(--paper-card)]/25 pb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--paper-card)]/90">
                      {activePillar.crimsonHeader}
                    </div>
                    <dl className="mt-4 space-y-3.5 text-xs">
                      {activePillar.crimsonPoints.map((pt) => (
                        <div key={pt.label}>
                          <dt className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--paper-card)]/75">
                            {pt.label}
                          </dt>
                          <dd className="mt-0.5 text-sm font-semibold leading-snug text-[var(--paper-card)]">
                            {pt.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {/* Right Crisp Paper Dossier: Plain Explanation + Pure-SVG Proportional Bars + Ribbon CTA */}
                <div className="flex flex-col justify-between rounded-2xl bg-[var(--paper-card)] p-6 text-[var(--ink-text)] shadow-2xl sm:p-7">
                  <div>
                    <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {activePillar.narrative}
                    </p>

                    <div className="mt-4 space-y-3 rounded-xl bg-[var(--paper-inset)]/75 p-4">
                      {activePillar.bars.map((bar) => (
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

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-bone)] pt-4">
                    <button
                      type="button"
                      onClick={activePillar.onAction}
                      className="brush-ribbon-dark inline-flex min-h-[46px] items-center gap-2 px-7 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
                    >
                      <span>{activePillar.ctaLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
                      {storyPillars.findIndex((p) => p.id === activePillar.id) + 1} / {storyPillars.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: HOW COACHES PREP (Dark Mist Band — Clean 3-Step Flow,
          ZERO Overlapping Lines, ZERO Dashboard Dropdown Clutter!)
          ===================================================================== */}
      <section id="how-it-works" className="obsidian-mist-band relative text-[var(--light-text)]">
        <TornBandSeam fillClass="fill-[var(--parchment)]" flip={true} variant="b" />

        <div className="mx-auto max-w-[1240px] px-4 py-14 md:px-8 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--light-text)] sm:text-4xl">
              How Coaches Prep
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--light-secondary)] sm:text-base">
              Three steps from opening the War-Table to walking into a ten-minute stage huddle with one honest sheet.
            </p>
          </div>

          {/* 3 Clean Unobstructed Editorial Step Columns (Zero Overlapping Hairlines!) */}
          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
            {[
              {
                num: '01',
                title: 'Lock Rival & Map',
                desc: 'Open the War-Table and choose any of the 38 VCT or Game Changers teams across 13 VALORANT maps. Low-sample maps lock automatically.',
                icon: SlidersHorizontal,
              },
              {
                num: '02',
                title: 'Filter 3 Round Phases',
                desc: 'Tap Buy-Phase Traps (0:30), Opening Utility Rays (1:40-1:20), or Operator Economy (35k+¤) directly on the 60cm map and open curated VOD rounds.',
                icon: Target,
              },
              {
                num: '03',
                title: 'Bring One Sheet to Stage',
                desc: 'Copy a formatted Discord brief for your roster or print a single-page landscape A4/Letter coach card with zero clutter.',
                icon: FileDown,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="gsap-step-col flex flex-col border-t-2 border-[var(--mint-brush)]/40 pt-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-4xl font-extrabold leading-none text-[var(--mint-brush)]">
                      {step.num}
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)] text-[var(--light-text)]">
                      <Icon className="h-4 w-4 text-[var(--mint-brush)]" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="font-epic mt-4 text-lg font-extrabold uppercase tracking-[0.06em] text-[var(--light-text)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--light-secondary)]">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Focused Launch Gate into Dedicated War-Table App */}
          <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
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
              className="brush-cta-mint inline-flex min-h-[58px] min-w-[260px] items-center justify-center gap-2 px-10 font-epic text-sm font-extrabold uppercase tracking-[0.12em]"
            >
              <span>Launch War-Table</span>
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onEnterSelfScout('haven');
              }}
              className="nav-brush-link text-xs font-bold uppercase tracking-[0.1em] text-[var(--light-secondary)] hover:text-[var(--light-text)]"
            >
              <span>Try Cloud9 Self-Scout</span>
              <ArrowUpRight className="ml-1 h-3.5 w-3.5 text-[var(--mint-brush)]" aria-hidden="true" />
            </button>
          </div>
        </div>

        <TornBandSeam fillClass="fill-[var(--parchment)]" variant="a" />
      </section>

      {/* =====================================================================
          SECTION 4: THE 6 TACTICAL GUIDES (Preserved Beloved 6-Portrait Strip
          + Sumi-Ink Crimson/White Editorial Dossier)
          ===================================================================== */}
      <section id="tactical-guides" className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
        <div className="mx-auto max-w-[1360px] px-4 md:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-epic text-3xl font-extrabold uppercase tracking-[0.08em] text-[var(--ink-text)] sm:text-4xl md:text-5xl">
              The 6 Tactical Guides
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              Original Barrierdrop personas representing the six modules of your scouting workflow. Click any portrait to see the exact problem it solves, how coaches use it, and jump straight into live data.
            </p>
          </div>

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
                  <span className="relative z-10 mb-auto ml-2.5 mt-2.5 inline-block self-start rounded-full bg-[var(--obsidian-deep)]/85 px-2.5 py-0.5 font-mono-num text-[10px] font-bold tracking-wider text-[var(--light-text)]">
                    {op.index}
                  </span>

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

          <div className="relative mt-10">
            <div className="ink-spine-band px-6 py-14 text-[var(--light-text)] sm:px-10 sm:py-16 md:px-14 md:py-20">
              <div
                ref={opDossierRef}
                className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,0.95fr)_minmax(0,1.13fr)] lg:gap-4"
              >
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
                      className="brush-ribbon-dark inline-flex min-h-[46px] items-center gap-2 px-7 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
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
          SECTION 5: TORN-EDGE DARK MANIFESTO STRIP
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
          SECTION 6: THE BATTLEGROUNDS (Preserved Alternating Painted Arenas
          + Emblems + Live 60cm VALORANT CAD Flip)
          ===================================================================== */}
      <section id="battlegrounds" className="parchment-surface relative py-14 text-[var(--ink-text)] md:py-20">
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

            {/* ROW 2 (2nd.): CLOUD9 SELF-SCOUT */}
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
          SECTION 7: RAGGED INK MOUNTAIN SILHOUETTE FOOTER
          ===================================================================== */}
      <div className="parchment-surface">
        <InkMountainRidge />
      </div>

      <footer className="bg-[var(--obsidian-deep)] pb-10 pt-4 text-[var(--light-text)] md:pb-14">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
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

          <div className="mt-10 flex flex-col items-center text-center">
            <div className="flex items-center gap-3">
              <BarrierdropCrest className="h-9 w-9" />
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
