import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Download,
  Layers,
  Printer,
  Radio,
  ShieldCheck,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AuditMetricsData,
  CadMapData,
  KeyVodRound,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
} from './types/schema';
import {
  loadAuditMetrics,
  loadCadMap,
  loadLeaguePrecedent,
  loadManifest,
  loadTeamBrief,
} from './lib/loader';
import { buildDiscordBriefMarkdown } from './lib/exportBrief';
import { isSfxEnabled, playSfx, toggleSfx } from './lib/sfx';
import { BarrierdropCrest } from './components/BarrierdropCrest';
import { LandingShowcase } from './components/LandingShowcase';
import { BlueprintCanvas } from './components/BlueprintCanvas';
import { BriefCards } from './components/BriefCards';
import { RoundEvidenceDrawer } from './components/RoundEvidenceDrawer';
import { PrintCoachCard } from './components/PrintCoachCard';
import { C9SelfScoutTab } from './components/C9SelfScoutTab';
import { AuditEvidenceTab } from './components/AuditEvidenceTab';

type AppRoute = 'home' | 'brief' | 'self-scout' | 'audit';

function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/brief') return 'brief';
  if (clean === '/self-scout') return 'self-scout';
  if (clean === '/audit') return 'audit';
  return 'home';
}

function routeToPath(route: AppRoute): string {
  if (route === 'home') return '/';
  return `/${route}`;
}

export function App() {
  const [manifest, setManifest] = useState<ManifestData | null>(null);
  const [precedent, setPrecedent] = useState<LeaguePrecedentData | null>(null);
  const [audit, setAudit] = useState<AuditMetricsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRoute(window.location.pathname) : 'home',
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>('52324');
  const [selectedMap, setSelectedMap] = useState<string>('haven');
  const [c9Roster, setC9Roster] = useState<'c9_gc' | 'c9_vct'>('c9_gc');
  const [c9Map, setC9Map] = useState<string>('haven');

  // Default hero + landing showcase cached slices
  const [heroTeamData, setHeroTeamData] = useState<TeamBriefData | null>(null);
  const [heroCadData, setHeroCadData] = useState<CadMapData | null>(null);
  const [c9GcLandingData, setC9GcLandingData] = useState<TeamBriefData | null>(null);
  const [summitCadData, setSummitCadData] = useState<CadMapData | null>(null);

  // Active workspace slices
  const [teamData, setTeamData] = useState<TeamBriefData | null>(null);
  const [cadData, setCadData] = useState<CadMapData | null>(null);
  const [c9TeamData, setC9TeamData] = useState<TeamBriefData | null>(null);
  const [c9CadData, setC9CadData] = useState<CadMapData | null>(null);

  const [activeRule, setActiveRule] = useState<'all' | '1' | '2' | '3'>('all');
  const [showLayer1, setShowLayer1] = useState(true);
  const [showLayer2, setShowLayer2] = useState(true);
  const [showHzPopover, setShowHzPopover] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [activeVod, setActiveVod] = useState<KeyVodRound | null>(null);
  const [sfxOn, setSfxOn] = useState<boolean>(() => isSfxEnabled());

  const reqSeqRef = useRef(0);

  const navigate = useCallback((nextRoute: AppRoute, opts?: { silent?: boolean }) => {
    setRoute(nextRoute);
    setShowHzPopover(false);
    setShowExportMenu(false);
    if (!opts?.silent) {
      playSfx('tab');
    }
    if (typeof window !== 'undefined') {
      const target = routeToPath(nextRoute);
      if (window.location.pathname !== target) {
        window.history.pushState(null, '', target);
      }
      window.scrollTo({ top: 0 });
    }
  }, []);

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onPop = () => {
      setRoute(parseRoute(window.location.pathname));
      setShowHzPopover(false);
      setShowExportMenu(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Initial bootstrap: manifest + precedent + default hero (FlyQuest Red 52324 · Haven 5Hz)
  // Plus non-blocking preload of C9 GC, Summit CAD, and Audit metrics so `/` showcase renders live data.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [m, p] = await Promise.all([loadManifest(), loadLeaguePrecedent()]);
        if (!alive) return;
        setManifest(m);
        setPrecedent(p);
        const defTeam = m.default_hero.team_id;
        const defMap = m.default_hero.map_name;
        setSelectedTeamId(defTeam);
        setSelectedMap(defMap);
        const [td, cd] = await Promise.all([loadTeamBrief(defTeam), loadCadMap(defMap)]);
        if (!alive) return;
        setHeroTeamData(td);
        setHeroCadData(cd);
        setTeamData(td);
        setCadData(cd);

        // Background preload for instant Landing Showcase live dossiers & Audit stats
        Promise.all([
          loadTeamBrief(m.c9_self_scout_ids.c9_gc),
          loadCadMap('summit'),
          loadAuditMetrics(),
        ])
          .then(([c9Gc, sumCad, aud]) => {
            if (!alive) return;
            setC9GcLandingData(c9Gc);
            setSummitCadData(sumCad);
            setAudit(aud);
          })
          .catch(() => {
            // Non-fatal; workspace routes retry on demand
          });
      } catch (err) {
        if (!alive) return;
        setError(err instanceof Error ? err.message : 'Failed to load Barrierdrop data.');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Load selected team & map lazily with monotonic sequence guard (zero race conditions!)
  useEffect(() => {
    if (!manifest) return;
    const seq = ++reqSeqRef.current;
    (async () => {
      try {
        const [td, cd] = await Promise.all([loadTeamBrief(selectedTeamId), loadCadMap(selectedMap)]);
        if (seq !== reqSeqRef.current) return;
        setTeamData(td);
        setCadData(cd);
      } catch (err) {
        if (seq !== reqSeqRef.current) return;
        setError(err instanceof Error ? err.message : 'Failed to load team/map chunk.');
      }
    })();
  }, [manifest, selectedTeamId, selectedMap]);

  // Load C9 Self-Scout team + map when route is opened or toggled
  useEffect(() => {
    if (!manifest || route !== 'self-scout') return;
    let alive = true;
    const tid = c9Roster === 'c9_gc' ? manifest.c9_self_scout_ids.c9_gc : manifest.c9_self_scout_ids.c9_vct;
    (async () => {
      try {
        const [td, cd] = await Promise.all([loadTeamBrief(tid), loadCadMap(c9Map)]);
        if (!alive) return;
        setC9TeamData(td);
        setC9CadData(cd);
      } catch (err) {
        if (!alive) return;
        setError(err instanceof Error ? err.message : 'Failed to load Cloud9 Self-Scout data.');
      }
    })();
    return () => {
      alive = false;
    };
  }, [manifest, route, c9Roster, c9Map]);

  // Ensure audit_metrics.json loads if visiting /audit before background preload completes
  useEffect(() => {
    if (route !== 'audit' || audit) return;
    let alive = true;
    loadAuditMetrics()
      .then((a) => {
        if (alive) setAudit(a);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load audit metrics.');
      });
    return () => {
      alive = false;
    };
  }, [route, audit]);

  const currentBrief = useMemo(() => {
    if (!teamData) return null;
    return teamData.maps[selectedMap] ?? null;
  }, [teamData, selectedMap]);

  const c9Brief = useMemo(() => {
    if (!c9TeamData) return null;
    return c9TeamData.maps[c9Map] ?? null;
  }, [c9TeamData, c9Map]);

  const activePrintTeam = route === 'self-scout' && c9TeamData ? c9TeamData : teamData;
  const activePrintBrief = route === 'self-scout' && c9Brief ? c9Brief : currentBrief;
  const activePrintCad = route === 'self-scout' && c9CadData ? c9CadData : cadData;

  const handleSelectTeam = (tid: string) => {
    playSfx('click');
    setSelectedTeamId(tid);
    setActiveRule('all');
    const entry = manifest?.teams.find((t) => t.team_id === tid);
    if (entry && !entry.maps.some((m) => m.map_name === selectedMap)) {
      setSelectedMap(entry.default_map);
    }
  };

  const handleCopyDiscord = async () => {
    if (!activePrintTeam || !activePrintBrief || !precedent || !manifest) return;
    const md = buildDiscordBriefMarkdown(activePrintTeam, activePrintBrief, precedent, manifest);
    try {
      await navigator.clipboard.writeText(md);
      playSfx('lock');
      setCopiedBrief(true);
      setShowExportMenu(false);
      window.setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      setShowExportMenu(false);
    }
  };

  const handlePrintCard = () => {
    playSfx('click');
    setShowExportMenu(false);
    window.print();
  };

  const handleToggleSfx = () => {
    const next = toggleSfx();
    setSfxOn(next);
  };

  if (error) {
    return (
      <main className="mx-auto max-w-xl p-6 text-sm">
        <div className="border-2 border-[var(--signal-crimson)] bg-[var(--ink-navy-elev)] p-5">
          <h1 className="font-mono-num text-base font-bold text-[var(--signal-crimson)]">Data Load Error</h1>
          <p className="mt-2 text-[var(--light-secondary)]">{error}</p>
        </div>
      </main>
    );
  }

  if (!manifest || !precedent || !teamData || !cadData || !heroTeamData || !heroCadData) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--ink-navy)] font-mono-num text-xs text-[var(--light-muted)]">
        <BarrierdropCrest className="h-8 w-8" />
        <span>Loading Barrierdrop tactical telemetry...</span>
      </main>
    );
  }

  const activeHz =
    route === 'self-scout'
      ? (c9Brief?.telemetry_hz ?? c9TeamData?.primary_hz ?? '5Hz')
      : (currentBrief?.telemetry_hz ?? teamData.primary_hz);
  const activeMapMeta = manifest.maps.find((m) => m.map_name === selectedMap);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--obsidian-deep)] text-[var(--light-text)]">
      {/* GLOBAL COMMAND BAR: Floating transparent Kamui x Ruined King nav on /, solid obsidian-teal on workspaces */}
      <header
        className={`no-print z-40 ${
          route === 'home'
            ? 'nav-over-hero absolute inset-x-0 top-0'
            : 'nav-solid-workspace sticky top-0'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-18 sm:px-6 md:gap-4 md:px-8">
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-left sm:gap-2.5"
              aria-label="Barrierdrop home"
            >
              <BarrierdropCrest className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
              <div className="leading-none">
                <span className="font-epic block text-xs font-extrabold uppercase tracking-[0.09em] text-[var(--light-text)] sm:text-lg sm:tracking-[0.14em]">
                  Barrierdrop
                </span>
                <span className="hidden font-mono-num text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--mint-brush)] sm:block">
                  3-Rule Match Briefs
                </span>
              </div>
            </button>

            {/* Desktop 4 Editorial Command Tabs */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary sections">
              {(
                [
                  ['home', 'Overview', Compass],
                  ['brief', '3-Rule Brief', Target],
                  ['self-scout', 'C9 Self-Scout', ShieldCheck],
                  ['audit', 'Audit Evidence', Layers],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-3.5 font-epic text-xs font-bold uppercase tracking-[0.14em] transition-colors ${
                    route === id
                      ? 'border-[var(--mint-brush)] text-[var(--light-text)]'
                      : 'border-transparent text-[var(--light-secondary)] hover:text-[var(--light-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Optional Web Audio Tactical Micro-SFX Toggle (muted by default) */}
            <button
              type="button"
              onClick={handleToggleSfx}
              aria-pressed={sfxOn}
              aria-label={sfxOn ? 'Mute tactical audio cues' : 'Enable tactical audio cues'}
              title={sfxOn ? 'Tactical SFX On' : 'Tactical SFX Off (click to enable)'}
              className={`inline-flex min-h-[40px] w-[40px] items-center justify-center gap-1.5 whitespace-nowrap border font-mono-num text-[11px] font-semibold uppercase transition-colors sm:w-auto sm:px-2.5 ${
                sfxOn
                  ? 'border-[var(--mint-brush)] bg-[var(--c9-cyan-soft)] text-[var(--mint-brush)]'
                  : 'border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/60 text-[var(--light-secondary)] hover:border-[var(--light-text)] hover:text-[var(--light-text)]'
              }`}
            >
              {sfxOn ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{sfxOn ? 'SFX ON' : 'SFX'}</span>
            </button>

            {/* Precision Pill (visible on workspace routes) */}
            {route !== 'home' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setShowHzPopover((v) => !v);
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap border px-2 font-mono-num text-[11px] font-bold sm:px-2.5 ${
                    activeHz === '5Hz'
                      ? 'border-[var(--mint-brush)]/60 bg-[var(--c9-cyan-soft)] text-[var(--mint-brush)]'
                      : 'border-[var(--signal-crimson)]/70 bg-[var(--signal-crimson-soft)] text-[var(--light-text)]'
                  }`}
                >
                  <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">{activeHz}</span>
                  <span className="hidden sm:inline">
                    {activeHz === '5Hz' ? '5Hz · 3D Ray' : '1Hz · Nearest Frame'}
                  </span>
                </button>
                {showHzPopover && (
                  <div className="absolute right-0 top-12 z-50 w-72 border-2 border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)] p-3.5 text-xs text-[var(--light-secondary)] shadow-xl">
                    {activeHz === '5Hz'
                      ? '5Hz · 3D Ray. Game Changers 2026 and Masters Toronto feeds carry 5Hz 3D aim vectors and cast velocity (500ms gap ceiling).'
                      : '1Hz · Nearest Frame. VCT Americas 2025 feeds sample movement at 1Hz (1200ms gap ceiling). Barrierdrop snaps to the nearest frame instead of interpolating gaps.'}
                  </div>
                )}
              </div>
            )}

            {/* Primary CTA: Painted Mint Brush on /, Crimson Export on workspace */}
            {route === 'home' ? (
              <button
                type="button"
                onClick={() => navigate('brief')}
                className="brush-cta-mint inline-flex min-h-[42px] items-center gap-1 whitespace-nowrap px-4 font-epic text-[11px] font-black uppercase tracking-[0.09em] sm:gap-1.5 sm:px-6 sm:text-xs sm:tracking-[0.12em]"
              >
                <span className="sm:hidden">Live Brief</span>
                <span className="hidden sm:inline">Open Live Brief</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setShowExportMenu((v) => !v);
                  }}
                  className="chamfer-sm inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap bg-[var(--signal-crimson)] px-3.5 font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-card)] hover:bg-[var(--signal-crimson-dark)] sm:px-4 sm:text-base"
                >
                  {copiedBrief ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="sm:hidden">{copiedBrief ? 'Copied' : 'Export'}</span>
                  <span className="hidden sm:inline">{copiedBrief ? 'Copied Brief' : 'Export Brief'}</span>
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 top-12 z-50 w-60 border-2 border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)] p-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={handleCopyDiscord}
                      className="flex min-h-[44px] w-full items-center gap-2.5 px-3 text-left text-xs font-semibold text-[var(--light-text)] hover:bg-[var(--obsidian)]"
                    >
                      <Copy className="h-4 w-4 text-[var(--mint-brush)]" aria-hidden="true" />
                      <span>Copy Discord Markdown</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintCard}
                      className="flex min-h-[44px] w-full items-center gap-2.5 px-3 text-left text-xs font-semibold text-[var(--light-text)] hover:bg-[var(--obsidian)]"
                    >
                      <Printer className="h-4 w-4 text-[var(--signal-crimson)]" aria-hidden="true" />
                      <span>Print 1-Page Coach Card</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ROUTE 0: AAA GAME SHOWCASE LANDING (/) */}
      {route === 'home' && (
        <main className="no-print pb-14 md:pb-0">
          <LandingShowcase
            manifest={manifest}
            precedent={precedent}
            audit={audit}
            heroTeam={heroTeamData}
            heroCad={heroCadData}
            c9GcTeam={c9GcLandingData}
            summitCad={summitCadData}
            onEnterBrief={(opts) => {
              if (opts?.teamId) setSelectedTeamId(opts.teamId);
              if (opts?.mapName) setSelectedMap(opts.mapName);
              setActiveRule(opts?.rule ?? 'all');
              navigate('brief', { silent: true });
            }}
            onEnterSelfScout={(mapName) => {
              setC9Roster('c9_gc');
              setC9Map(mapName ?? 'haven');
              setActiveRule('all');
              navigate('self-scout', { silent: true });
            }}
            onEnterAudit={() => navigate('audit', { silent: true })}
          />
        </main>
      )}

      {/* WORKSPACE ROUTES (/brief, /self-scout, /audit) */}
      {route !== 'home' && (
        <main className="no-print mx-auto max-w-[1440px] px-3 pb-24 pt-4 md:px-6 md:pb-10">
          {/* ROUTE 1: 3-RULE BRIEF (/brief) */}
          {route === 'brief' && (
            <div className="space-y-3">
              {/* Matchup Control & Layer Ribbon (Compact Single Row on Desktop) */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] px-3.5 py-2">
                <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
                  <label className="flex items-center gap-2 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--light-muted)]">
                    <span className="shrink-0">Team</span>
                    <select
                      aria-label="Select target team"
                      value={selectedTeamId}
                      onChange={(e) => handleSelectTeam(e.target.value)}
                      className="min-h-[38px] w-full border border-[var(--border-dark-strong)] bg-[var(--ink-navy)] px-2.5 text-xs font-semibold text-[var(--light-text)] sm:w-auto"
                    >
                      {manifest.teams.map((t) => (
                        <option key={t.team_id} value={t.team_id}>
                          {t.team_name} ({t.valid_games_total}g · {t.primary_hz})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-2 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--light-muted)]">
                    <span className="shrink-0">Map</span>
                    <select
                      aria-label="Select map"
                      value={selectedMap}
                      onChange={(e) => {
                        playSfx('click');
                        setSelectedMap(e.target.value);
                        setActiveRule('all');
                      }}
                      className="min-h-[38px] w-full border border-[var(--border-dark-strong)] bg-[var(--ink-navy)] px-2.5 text-xs font-semibold text-[var(--light-text)] sm:w-auto"
                    >
                      {manifest.maps.map((m) => {
                        const tMap = teamData.maps[m.map_name];
                        const suffix = m.hard_refused_map
                          ? `REFUSED · ${m.valid_games}g corpus`
                          : tMap
                            ? `${tMap.valid_games}g · ${tMap.film_tier.replace('_FILM', '')}`
                            : '0g';
                        return (
                          <option key={m.map_name} value={m.map_name}>
                            {m.display_name} ({suffix})
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="hidden font-mono-num text-[11px] text-[var(--light-muted)] 2xl:inline">
                    {manifest.corpus_summary.raw_val_series} GRID series ·{' '}
                    {manifest.corpus_summary.valid_finished_games.toLocaleString()} valid games · Original CAD
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setShowLayer1((v) => !v);
                    }}
                    className={`min-h-[38px] border px-2.5 font-mono-num text-[11px] font-bold uppercase ${
                      showLayer1
                        ? 'border-[var(--c9-cyan)] bg-[var(--c9-cyan-soft)] text-[var(--c9-cyan)]'
                        : 'border-[var(--border-dark)] text-[var(--light-muted)] hover:text-[var(--light-text)]'
                    }`}
                  >
                    Buy-Phase Sentinel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setShowLayer2((v) => !v);
                    }}
                    className={`min-h-[38px] border px-2.5 font-mono-num text-[11px] font-bold uppercase ${
                      showLayer2
                        ? 'border-[var(--signal-crimson)] bg-[var(--signal-crimson-soft)] text-[var(--signal-crimson)]'
                        : 'border-[var(--border-dark)] text-[var(--light-muted)] hover:text-[var(--light-text)]'
                    }`}
                  >
                    0-20s Corridors &amp; Op
                  </button>
                </div>
              </div>

              {/* PRIMARY 58% ILLUMINATED NAVY WAR-TABLE × 42% WARM BONE PAPER TACTICAL DOSSIER */}
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <div className="flex flex-col overflow-hidden border-2 border-[var(--border-dark-strong)] bg-[var(--cad-ground)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-dark)] bg-[var(--ink-navy-deep)] px-3.5 py-2 font-mono-num text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 bg-[var(--c9-cyan)]" aria-hidden="true" />
                      <span className="font-bold uppercase tracking-wider text-[var(--light-text)]">
                        {teamData.team_name} · {activeMapMeta?.display_name ?? selectedMap}
                      </span>
                    </div>
                    <span className="text-[var(--light-muted)]">
                      {currentBrief
                        ? `${currentBrief.valid_games}g · ${currentBrief.def_fb_rounds} Def FB · ${currentBrief.film_tier.replace(/_/g, ' ')}`
                        : '60CM ORIGINAL CAD'}
                    </span>
                  </div>
                  <div className="aspect-square max-h-[560px] lg:aspect-auto lg:h-[600px]">
                    <BlueprintCanvas
                      cad={cadData}
                      brief={currentBrief}
                      activeRule={activeRule}
                      showLayer1={showLayer1}
                      showLayer2={showLayer2}
                      highlightSector={activeVod?.anchor_sector ?? null}
                      instanceKey="brief-main"
                    />
                  </div>
                </div>

                {/* Right Column: Warm Bone Paper Tactical Dossier */}
                <div className="chamfer-md border-2 border-[var(--ink-navy)] bg-[var(--bone-paper)] p-3.5 text-[var(--ink-text)] md:p-4">
                  <div className="mb-3 flex items-center justify-between border-b-2 border-[var(--ink-navy)] pb-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 bg-[var(--signal-crimson)]" aria-hidden="true" />
                      <span className="font-display text-xl font-extrabold uppercase tracking-wider text-[var(--ink-text)]">
                        Tactical Dossier
                      </span>
                    </div>
                    <span className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                      {activeRule === 'all' ? 'ALL 3 RULES ACTIVE' : `RULE 0${activeRule} ISOLATED`}
                    </span>
                  </div>

                  {currentBrief ? (
                    <BriefCards
                      brief={currentBrief}
                      precedent={precedent}
                      activeRule={activeRule}
                      onSelectRule={setActiveRule}
                      onJumpMap={(m) => {
                        playSfx('click');
                        setSelectedMap(m);
                        setActiveRule('all');
                      }}
                    />
                  ) : (
                    <div className="flex flex-col justify-center border border-[var(--border-bone)] bg-[var(--bone-card)] p-6">
                      <div className="font-mono-num text-xs font-bold uppercase text-[var(--signal-crimson-dark)]">
                        ZERO FILM · {activeMapMeta?.display_name ?? selectedMap}
                      </div>
                      <h2 className="font-display mt-2 text-2xl font-extrabold uppercase text-[var(--ink-text)]">
                        No valid GRID games recorded for {teamData.team_name} on{' '}
                        {activeMapMeta?.display_name ?? selectedMap}
                      </h2>
                      <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                        Jump directly to {teamData.team_name}&apos;s highest-film map in the corpus.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setSelectedMap(teamData.default_map);
                        }}
                        className="chamfer-sm mt-4 inline-flex min-h-[44px] items-center justify-center bg-[var(--ink-navy)] px-4 font-display text-lg font-bold uppercase tracking-wider text-[var(--bone-paper)] hover:bg-[var(--signal-crimson)]"
                      >
                        Open {teamData.default_map.toUpperCase()} Brief
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Evidence Strip: 5 Key VOD Rounds to Inspect */}
              {currentBrief && currentBrief.key_vod_rounds.length > 0 && (
                <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] px-4 py-3">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--c9-cyan)]">
                      Key VOD Rounds to Inspect (Click for license-safe VOD jump summary)
                    </span>
                    <span className="font-mono-num text-[11px] text-[var(--light-muted)]">
                      {currentBrief.key_vod_rounds.length} / 5 slots
                    </span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {currentBrief.key_vod_rounds.map((v) => (
                      <button
                        key={v.slot}
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setActiveVod(v);
                        }}
                        className="min-h-[44px] shrink-0 border border-[var(--border-dark-strong)] bg-[var(--ink-navy)] px-3.5 py-2 text-left font-mono-num text-xs text-[var(--light-secondary)] transition-colors hover:border-[var(--signal-crimson)] hover:text-[var(--light-text)]"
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
            </div>
          )}

          {/* ROUTE 2: C9 SELF-SCOUT (/self-scout) */}
          {route === 'self-scout' &&
            (c9TeamData ? (
              <C9SelfScoutTab
                roster={c9Roster}
                onSwitchRoster={(r) => {
                  setC9Roster(r);
                  setC9Map('haven');
                  setActiveRule('all');
                }}
                team={c9TeamData}
                brief={c9Brief}
                cad={c9CadData}
                precedent={precedent}
                manifest={manifest}
                selectedMap={c9Map}
                onSelectMap={(m) => {
                  setC9Map(m);
                  setActiveRule('all');
                }}
                activeRule={activeRule}
                onSelectRule={setActiveRule}
                onOpenVod={(v) => {
                  playSfx('click');
                  setActiveVod(v);
                }}
              />
            ) : (
              <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-6 font-mono-num text-xs text-[var(--light-muted)]">
                Loading Cloud9 Self-Scout telemetry...
              </div>
            ))}

          {/* ROUTE 3: AUDIT EVIDENCE (/audit) */}
          {route === 'audit' &&
            (audit ? (
              <AuditEvidenceTab audit={audit} precedent={precedent} />
            ) : (
              <div className="border border-[var(--border-dark)] bg-[var(--ink-navy-elev)] p-6 font-mono-num text-xs text-[var(--light-muted)]">
                Loading full-corpus audit metrics...
              </div>
            ))}

          {/* Clean Non-Endorsement Attribution Footer */}
          <footer className="mt-8 border-t border-[var(--border-dark)] pt-4 text-[11px] leading-relaxed text-[var(--light-muted)]">
            Barrierdrop · Built with WebStorm 2026.3.2 &amp; JetBrains HTTP Client for the Cloud9 × JetBrains Sky&apos;s The Limit Hackathon 2026. Derived aggregates from official GRID Esports VDP hackathon starter feeds (zero raw feeds redistributed; hackathon demonstration only). Not endorsed by Riot Games, Cloud9 Esports, JetBrains, or GRID Esports.
          </footer>
        </main>
      )}

      {/* MOBILE BOTTOM 4-TAB THUMB DOCK (>=44px tap targets) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-4 border-t border-[var(--border-dark-strong)] bg-[#0f1923]/95 backdrop-blur-xs md:hidden"
      >
        {(
          [
            ['home', 'Home', Compass],
            ['brief', 'Brief', Target],
            ['self-scout', 'Self-Scout', ShieldCheck],
            ['audit', 'Audit', Layers],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => navigate(id)}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 font-mono-num text-[10px] font-bold uppercase ${
              route === id ? 'text-[var(--signal-crimson)]' : 'text-[var(--light-muted)]'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* CLICKABLE SLIDE-OVER ROUND EVIDENCE DRAWER */}
      <RoundEvidenceDrawer vod={activeVod} onClose={() => setActiveVod(null)} />

      {/* 1-PAGE LANDSCAPE A4 / US-LETTER INK-SAVER PRINT SHEET */}
      {activePrintTeam && activePrintBrief && activePrintCad && (
        <PrintCoachCard
          team={activePrintTeam}
          brief={activePrintBrief}
          cad={activePrintCad}
          precedent={precedent}
          manifest={manifest}
        />
      )}
    </div>
  );
}
