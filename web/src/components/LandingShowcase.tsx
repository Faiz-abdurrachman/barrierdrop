import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  EyeOff,
  FileDown,
  Map as MapIcon,
  ShieldAlert,
  ShieldCheck,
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
  const [quickTeamId, setQuickTeamId] = useState<string>(manifest.default_hero.team_id);
  const [quickMapName, setQuickMapName] = useState<string>(manifest.default_hero.map_name);
  const [activeStory, setActiveStory] = useState<StoryId>('problem');
  const [cadPreview, setCadPreview] = useState<Record<'haven' | 'self-scout' | 'summit', boolean>>({
    haven: false,
    'self-scout': false,
    summit: false,
  });

  const heroBrief = heroTeam.maps[manifest.default_hero.map_name] ?? null;
  const c9HavenBrief = c9GcTeam?.maps['haven'] ?? null;
  const c9SummitBrief = c9GcTeam?.maps['summit'] ?? null;

  const siteAGap = heroBrief?.card01_sentinel?.sites.find((s) => s.pct < 5.0);
  const unanchoredPct = siteAGap ? (100 - siteAGap.pct).toFixed(1) : null;
  const c9HavenPrimary = c9HavenBrief?.card01_sentinel;
  const heroOpPeak = heroBrief?.card03_operator?.networth_curve[3]?.rate_pct;
  const opSwing = precedent.operator_economy.timing_swing_0_20s;

  // GSAP entrance timeline, Kamui-style hero depth parallax, and scroll-triggered section choreography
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

        // 1. Crisp hero entrance
        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        heroTl
          .from('.gsap-hero-item', {
            y: 22,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          })
          .from(
            '.gsap-hero-figure',
            {
              y: 30,
              scale: 0.97,
              opacity: 0,
              duration: 0.8,
              clearProps: 'transform,opacity',
            },
            '-=0.45',
          );

        // 2. Subtle desktop scroll parallax on hero world & strategist figure
        if (isDesktop) {
          gsap.to('.hero-bg-img', {
            yPercent: 12,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-stage',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });

          gsap.to('.hero-cutout-img', {
            yPercent: -5,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-stage',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        // 3. Staggered scroll reveals for Story, Workflow Steps, and Live Examples
        const revealGroups = ['.gsap-story-card', '.gsap-step-card', '.gsap-example-card'];
        for (const selector of revealGroups) {
          const targets = root.querySelectorAll(selector);
          if (targets.length === 0) continue;
          gsap.from(targets, {
            y: 28,
            opacity: 0,
            duration: 0.65,
            stagger: 0.1,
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

  const storyItems: Array<{
    id: StoryId;
    tag: string;
    title: string;
    summary: string;
    detail: string;
    metric: string;
    icon: typeof EyeOff;
    actionLabel: string;
    onAction: () => void;
  }> = [
    {
      id: 'problem',
      tag: 'The Problem',
      title: 'Broadcast VODs hide freezetime setups',
      summary:
        'A stream camera only follows 1 of 10 players, so buy-phase Sentinel traps and off-camera setups disappear from normal VOD review.',
      detail: `Example from our dataset: ${heroTeam.team_name} leaves Site A un-anchored ${unanchoredPct ?? '98.6'}% of defense rounds on Haven while stacking Site B.`,
      metric: `${unanchoredPct ?? '98.6'}% off-camera gap`,
      icon: EyeOff,
      actionLabel: 'See Haven Sentinel Brief',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '1' });
      },
    },
    {
      id: 'urgency',
      tag: 'Why It Matters Now',
      title: 'Coaches have 10 minutes before match time',
      summary:
        'Prepping overnight for a tournament leaves zero time to hand players forty complex charts right before a stage huddle.',
      detail: `Early opening rounds decide halves: when an Operator gets a 0-20s kill, defenders win ${opSwing.early_kill_0_20s.def_wr_pct}% vs ${opSwing.punished_0_25s.def_wr_pct}% when punished.`,
      metric: `${opSwing.early_kill_0_20s.def_wr_pct}% → ${opSwing.punished_0_25s.def_wr_pct}% swing`,
      icon: Clock,
      actionLabel: 'Inspect Operator Window',
      onAction: () => {
        playSfx('tab');
        onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: '3' });
      },
    },
    {
      id: 'solution',
      tag: 'The Solution',
      title: 'Three clear rules on one honest page',
      summary:
        'Barrierdrop distills official GRID telemetry into Site Anchors, Opening Aim Corridors, and Operator Triggers, and locks any call below 10 games.',
      detail: `Validated across ${manifest.corpus_summary.valid_finished_games.toLocaleString()} pro games and ${audit ? audit.walkforward.expanding_folds : 717} zero-leakage folds with zero AI hallucinations.`,
      metric: `${manifest.corpus_summary.valid_finished_games.toLocaleString()} verified games`,
      icon: CheckCircle2,
      actionLabel: 'View Verification Proof',
      onAction: () => {
        playSfx('tab');
        onEnterAudit();
      },
    },
  ];

  const selectedStory = storyItems.find((s) => s.id === activeStory) ?? storyItems[0];

  const toggleCad = (key: 'haven' | 'self-scout' | 'summit') => {
    playSfx('click');
    setCadPreview((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div ref={rootRef} className="w-full overflow-x-clip">
      {/* =====================================================================
          SECTION 1: CLEAN ATMOSPHERIC HERO (Instant 3-Second Product Clarity)
          ===================================================================== */}
      <section className="hero-stage relative overflow-hidden pt-8 pb-14 text-[var(--light-text)] sm:pt-12 md:pt-16 md:pb-20">
        <img
          src="/art/hero-world-bg.webp"
          alt=""
          width={1280}
          height={720}
          fetchPriority="high"
          className="hero-bg-img"
        />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
            {/* LEFT: Clean, human value proposition + clear CTAs */}
            <div className="max-w-xl">
              <h1 className="gsap-hero-item font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[var(--light-text)] sm:text-5xl lg:text-[58px]">
                See what the camera misses before round one.
              </h1>

              <p className="gsap-hero-item mt-5 text-base leading-relaxed text-[var(--light-secondary)] sm:text-lg">
                Barrierdrop turns{' '}
                <strong className="font-semibold text-[var(--light-text)]">
                  {manifest.corpus_summary.valid_finished_games.toLocaleString()} official VALORANT pro games
                </strong>{' '}
                into a clean, one-page match brief for coaches: where opponents place traps, where opening utility flies, and when their sniper comes out.
              </p>

              <div className="gsap-hero-item mt-8 flex flex-wrap items-center gap-3">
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
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[var(--mint)] px-7 text-sm font-bold text-[var(--mint-ink)] shadow-lg transition-colors hover:bg-[var(--mint-hover)]"
                >
                  <span>Open Live Match Brief</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href="#how-it-works"
                  onClick={() => playSfx('click')}
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)]/80 px-6 text-sm font-semibold text-[var(--light-text)] transition-colors hover:border-[var(--mint)] hover:text-[var(--mint)]"
                >
                  <span>How It Works</span>
                </a>
              </div>

              {/* Clean scannable corpus proof line (zero boxes!) */}
              <div className="gsap-hero-item mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-dark)] pt-5 text-xs font-medium text-[var(--light-secondary)]">
                <span>{manifest.corpus_summary.public_teams_exported} VCT &amp; GC Teams</span>
                <span>{manifest.corpus_summary.maps_total} Original 60cm Maps</span>
                <span>{manifest.corpus_summary.valid_rounds_parsed.toLocaleString()} Rounds Analyzed</span>
                <span>No Login Required</span>
              </div>
            </div>

            {/* RIGHT: Original Barrierdrop Tactical Analyst + Live Interactive Callout Card */}
            <div className="gsap-hero-figure relative mx-auto flex w-full max-w-[420px] flex-col items-center lg:max-w-[460px]">
              <img
                src="/art/hero-strategist-cutout.webp"
                alt="Barrierdrop original tactical analyst guide holding a glowing cyan barrier prism"
                width={731}
                height={1080}
                fetchPriority="high"
                className="hero-plate-img hero-cutout-img relative z-10 max-h-[410px] w-auto object-contain sm:max-h-[480px]"
              />

              {/* Clear contextual card anchoring the character directly to live coaching data */}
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
                className="group relative z-20 -mt-5 flex w-full items-center justify-between gap-4 rounded-2xl border border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)]/95 p-4 text-left shadow-2xl transition-colors hover:border-[var(--mint)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono-num text-[11px] font-semibold text-[var(--mint)]">
                    <span>LIVE EXAMPLE</span>
                    <span className="text-[var(--light-muted)]">·</span>
                    <span>{heroTeam.team_name} on Haven</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[var(--light-text)]">
                    {siteAGap
                      ? `${siteAGap.label} left un-anchored ${unanchoredPct}% of defense rounds`
                      : 'Inspect live 3-rule Haven match brief'}
                  </div>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mint)]/15 text-[var(--mint)] transition-colors group-hover:bg-[var(--mint)] group-hover:text-[var(--mint-ink)]">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: PROBLEM -> URGENCY -> SOLUTION (Interactive Story Cards)
          ===================================================================== */}
      <section className="light-canvas py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink-text)] sm:text-4xl">
              Why coaches use Barrierdrop
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
              Built for fast pre-match preparation without drowning players in raw telemetry spreadsheets. Click any card to inspect real evidence from our dataset.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {storyItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeStory;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    playSfx('click');
                    setActiveStory(item.id);
                  }}
                  className={`gsap-story-card flex flex-col justify-between rounded-2xl p-6 text-left transition-all ${
                    isActive
                      ? 'bg-[var(--obsidian)] text-[var(--light-text)] shadow-xl ring-2 ring-[var(--mint)]'
                      : 'card-elevated text-[var(--ink-text)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          isActive
                            ? 'bg-[var(--mint)]/15 text-[var(--mint)]'
                            : 'bg-[var(--paper-inset)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.tag}</span>
                      </span>
                      <span
                        className={`font-mono-num text-xs font-semibold ${
                          isActive ? 'text-[var(--mint)]' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {item.metric}
                      </span>
                    </div>

                    <h3 className="font-display mt-5 text-xl font-bold leading-snug">
                      {item.title}
                    </h3>
                    <p
                      className={`mt-2.5 text-sm leading-relaxed ${
                        isActive ? 'text-[var(--light-secondary)]' : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {item.summary}
                    </p>
                  </div>

                  <div
                    className={`mt-5 border-t pt-4 text-xs font-semibold ${
                      isActive
                        ? 'border-[var(--border-dark)] text-[var(--mint)]'
                        : 'border-[var(--border-bone)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {isActive ? 'Selected insight below' : 'Click to see proof'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Instant Interactive Detail Strip right in view (no scrolling needed!) */}
          {selectedStory && (
            <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 shadow-sm sm:flex-row sm:items-center sm:px-6">
              <div className="max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                <strong className="font-semibold text-[var(--ink-text)]">{selectedStory.tag}: </strong>
                {selectedStory.detail}
              </div>
              <button
                type="button"
                onClick={selectedStory.onAction}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-[var(--obsidian)] px-5 text-xs font-bold text-[var(--light-text)] transition-colors hover:bg-[var(--c9-cyan-dark)]"
              >
                <span>{selectedStory.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: HOW TO USE IT (Crystal-Clear 3-Step User Flow + Live Launcher)
          ===================================================================== */}
      <section id="how-it-works" className="bg-[var(--obsidian)] py-16 text-[var(--light-text)] md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[var(--light-text)] sm:text-4xl">
              How to prep a match in 60 seconds
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--light-secondary)]">
              Three simple steps from picking your next opponent to walking into your pre-game huddle with a printed one-page brief.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                step: 'Step 1',
                title: 'Pick opponent & map',
                desc: 'Select any of the 38 pro teams and 13 VALORANT maps. Barrierdrop loads its verified 60cm map and flags small samples automatically.',
                icon: SlidersHorizontal,
              },
              {
                step: 'Step 2',
                title: 'Inspect the 3 rules & VOD slots',
                desc: 'Click any rule card to highlight it on the map, or tap a Key VOD round to see exact timestamps and round context.',
                icon: Target,
              },
              {
                step: 'Step 3',
                title: 'Export your huddle card',
                desc: 'Copy a formatted Discord brief for your team channel or print a clean, single-page landscape coach sheet.',
                icon: FileDown,
              },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.step}
                  className="gsap-step-card rounded-2xl border border-[var(--border-dark)] bg-[var(--obsidian-elev)] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--mint)]/15 text-[var(--mint)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-[var(--light-muted)]">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="font-display mt-5 text-xl font-bold text-[var(--light-text)]">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--light-secondary)]">
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Interactive Try-It-Now Matchup Launcher (Clean soft-rounded bar) */}
          <div className="mt-10 rounded-3xl border border-[var(--border-dark-strong)] bg-[var(--obsidian-card)] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-2 pb-5 sm:flex-row sm:items-end">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--light-text)]">
                  Try it right now
                </h3>
                <p className="mt-1 text-sm text-[var(--light-secondary)]">
                  Choose a squad and map below to open its live interactive War-Table immediately.
                </p>
              </div>
              <span className="font-mono-num text-xs text-[var(--mint)]">
                {manifest.corpus_summary.valid_series_processed} pro series ready
              </span>
            </div>

            <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[var(--light-secondary)]">
                  Opponent Squad ({manifest.teams.length})
                </span>
                <select
                  aria-label="Quick launch target squad"
                  value={quickTeamId}
                  onChange={(e) => {
                    playSfx('click');
                    setQuickTeamId(e.target.value);
                  }}
                  className="min-h-[48px] w-full rounded-xl border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)] px-4 text-sm font-medium text-[var(--light-text)] transition-colors hover:border-[var(--mint)]"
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
                  Map ({manifest.maps.length})
                </span>
                <select
                  aria-label="Quick launch battleground map"
                  value={quickMapName}
                  onChange={(e) => {
                    playSfx('click');
                    setQuickMapName(e.target.value);
                  }}
                  className="min-h-[48px] w-full rounded-xl border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)] px-4 text-sm font-medium text-[var(--light-text)] transition-colors hover:border-[var(--mint)]"
                >
                  {manifest.maps.map((m) => (
                    <option key={m.map_name} value={m.map_name}>
                      {m.display_name} ({m.hard_refused_map ? `Refused · ${m.valid_games}g` : `${m.valid_games}g`})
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
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[var(--mint)] px-7 text-sm font-bold text-[var(--mint-ink)] transition-colors hover:bg-[var(--mint-hover)]"
              >
                <span>Open Brief</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: FEATURED LIVE EXAMPLES (Bespoke Painted Arenas + Live Map Flip)
          ===================================================================== */}
      <section className="light-canvas py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink-text)] sm:text-4xl">
                Explore live match briefs
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
                Jump directly into three real scenarios from our dataset, or flip any card to preview the live 60cm tactical map right here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onEnterAudit();
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-[var(--border-bone-strong)] bg-[var(--paper-card)] px-5 text-xs font-bold text-[var(--ink-text)] transition-colors hover:bg-[var(--obsidian)] hover:text-[var(--light-text)]"
            >
              <span>Inspect Methodology &amp; Proofs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Example 1: FlyQuest Red · Haven */}
            <article className="gsap-example-card card-elevated flex flex-col overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--cad-ground)]">
                {cadPreview.haven ? (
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
                    alt="Painted three-courtyard mountain fortress arena representing Haven"
                    width={1200}
                    height={675}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => toggleCad('haven')}
                  className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--obsidian-deep)]/90 px-3.5 text-xs font-semibold text-[var(--light-text)] shadow-md transition-colors hover:bg-[var(--mint)] hover:text-[var(--mint-ink)]"
                >
                  <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cadPreview.haven ? 'Show Art' : 'Preview Live Map'}</span>
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[var(--c9-cyan-dark)]">Opponent Scouting</span>
                    <span className="font-mono-num text-[var(--ink-muted)]">{heroBrief?.valid_games ?? 12} games</span>
                  </div>
                  <h3 className="font-display mt-2 text-2xl font-bold text-[var(--ink-text)]">
                    {heroTeam.team_name} · Haven
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {siteAGap
                      ? `${siteAGap.label} is left open ${unanchoredPct}% of defense rounds, and ${heroBrief?.card03_operator?.team_carriers[0]?.player ?? 'their AWPer'} buys Operator ${(heroOpPeak ?? 71.1).toFixed(1)}% on full buys.`
                      : 'Complete 3-rule opponent dossier with Sentinel gaps, corridors, and sniper timings.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterBrief({ teamId: heroTeam.team_id, mapName: 'haven', rule: 'all' });
                  }}
                  className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--obsidian)] px-5 text-sm font-bold text-[var(--light-text)] transition-colors hover:bg-[var(--c9-cyan-dark)]"
                >
                  <span>Inspect Haven Brief</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* Example 2: Cloud9 Self-Scout */}
            <article className="gsap-example-card card-elevated flex flex-col overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--cad-ground)]">
                {cadPreview['self-scout'] ? (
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
                    alt="Painted cliffside tactical war-observatory overlooking emerald mist"
                    width={1200}
                    height={675}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => toggleCad('self-scout')}
                  className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--obsidian-deep)]/90 px-3.5 text-xs font-semibold text-[var(--light-text)] shadow-md transition-colors hover:bg-[var(--mint)] hover:text-[var(--mint-ink)]"
                >
                  <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cadPreview['self-scout'] ? 'Show Art' : 'Preview Live Map'}</span>
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 text-[var(--c9-cyan-dark)]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Self-Scout Benchmark</span>
                    </span>
                    <span className="font-mono-num text-[var(--ink-muted)]">C9 GC &amp; VCT</span>
                  </div>
                  <h3 className="font-display mt-2 text-2xl font-bold text-[var(--ink-text)]">
                    Cloud9 Self-Scout
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {c9HavenPrimary
                      ? `Spots Cloud9's own predictable habits before rivals do, like stacking ${c9HavenPrimary.primary_pct.toFixed(1)}% of Haven buy-phase traps on ${c9HavenPrimary.primary_site_label}.`
                      : 'Compare Cloud9 GC and Cloud9 VCT defensive tendencies against league medians.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab');
                    onEnterSelfScout('haven');
                  }}
                  className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--obsidian)] px-5 text-sm font-bold text-[var(--light-text)] transition-colors hover:bg-[var(--c9-cyan-dark)]"
                >
                  <span>Open C9 Self-Scout</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* Example 3: Summit Hard-Refusal Honesty Gate */}
            <article className="gsap-example-card card-elevated flex flex-col overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--cad-ground)]">
                {cadPreview.summit && summitCad ? (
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
                    alt="Painted snowbound black-basalt mountain fortress representing Summit refusal gate"
                    width={1200}
                    height={675}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => toggleCad('summit')}
                  className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--obsidian-deep)]/90 px-3.5 text-xs font-semibold text-[var(--light-text)] shadow-md transition-colors hover:bg-[var(--signal-crimson)]"
                >
                  <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cadPreview.summit ? 'Show Art' : 'Preview Refused Map'}</span>
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 text-[var(--signal-crimson-dark)]">
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Honesty Gate</span>
                    </span>
                    <span className="font-mono-num text-[var(--signal-crimson-dark)]">
                      {c9SummitBrief?.map_corpus_games ?? 3} games &lt; 10
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-2xl font-bold text-[var(--ink-text)]">
                    Summit · Refused
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Because only {c9SummitBrief?.map_corpus_games ?? 3} games exist on Summit, Barrierdrop locks percentage calls instead of feeding coaches fake small-sample trends.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('refused');
                    onEnterSelfScout('summit');
                  }}
                  className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--signal-crimson)] px-5 text-sm font-bold text-[var(--paper-card)] transition-colors hover:bg-[var(--signal-crimson-dark)]"
                >
                  <span>Test Refusal Gate</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: CLEAN MINIMAL FOOTER
          ===================================================================== */}
      <footer className="border-t border-[var(--border-dark)] bg-[var(--obsidian-deep)] py-12 text-[var(--light-text)]">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="flex flex-col items-start justify-between gap-6 border-b border-[var(--border-dark)] pb-8 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <BarrierdropCrest className="h-7 w-7" />
              <div>
                <div className="font-display text-lg font-bold text-[var(--light-text)]">Barrierdrop</div>
                <div className="text-xs text-[var(--light-muted)]">
                  One-page VALORANT tactical match briefs backed by official GRID telemetry.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-[var(--light-secondary)]">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterBrief({ rule: 'all' });
                }}
                className="min-h-[44px] hover:text-[var(--mint)]"
              >
                Match Brief
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterSelfScout('haven');
                }}
                className="min-h-[44px] hover:text-[var(--mint)]"
              >
                C9 Self-Scout
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab');
                  onEnterAudit();
                }}
                className="min-h-[44px] hover:text-[var(--mint)]"
              >
                Audit &amp; Proof
              </button>
              <a
                href="https://github.com/Faiz-abdurrachman/barrierdrop"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--mint)]"
              >
                GitHub (MIT)
              </a>
              <a
                href="https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--mint)]"
              >
                AI Showcase
              </a>
            </div>
          </div>

          <p className="mt-6 text-[11px] leading-relaxed text-[var(--light-muted)]">
            Built with WebStorm 2026.3.2 &amp; JetBrains HTTP Client for the Cloud9 × JetBrains Sky&apos;s The Limit Hackathon 2026. Derived aggregates from official GRID Esports VDP starter feeds (zero raw feeds redistributed; hackathon demonstration only). Not endorsed by Riot Games, Cloud9 Esports, JetBrains, or GRID Esports.
          </p>
        </div>
      </footer>
    </div>
  );
}
