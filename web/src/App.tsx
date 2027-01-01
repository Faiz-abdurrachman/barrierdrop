import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Download,
  FileText,
  HelpCircle,
  Layers,
  Printer,
  Radio,
  ShieldCheck,
  Target,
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
import { buildDiscordBriefMarkdown, downloadBriefMarkdownFile } from './lib/exportBrief';
import { armAutoSoundtrack, isSfxEnabled, playSfx, startSoundtrack, toggleSfx } from './lib/sfx';
import { BarrierdropCrest } from './components/BarrierdropCrest';
import { BarrierPreloader } from './components/BarrierPreloader';
import { LandingShowcase } from './components/LandingShowcase';
import { SiteFooter } from './components/SiteFooter';
import { BlueprintCanvas } from './components/BlueprintCanvas';
import { BriefCards } from './components/BriefCards';
import { RoundEvidenceDrawer } from './components/RoundEvidenceDrawer';
import { PrintCoachCard } from './components/PrintCoachCard';
import { C9SelfScoutTab } from './components/C9SelfScoutTab';
import { AuditEvidenceTab } from './components/AuditEvidenceTab';
import { WarTableGuideModal } from './components/WarTableGuideModal';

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
  const [showGuide, setShowGuide] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);
  const [activeVod, setActiveVod] = useState<KeyVodRound | null>(null);
  const [sfxOn, setSfxOn] = useState<boolean>(() => isSfxEnabled());
  const [showPreloader, setShowPreloader] = useState(true);

  const reqSeqRef = useRef(0);
  const workspaceRef = useRef<HTMLElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const autoAudioDisarmRef = useRef<(() => void) | null>(null);

  const flashToast = useCallback((message: string) => {
    setExportToast(message);
    if (toastTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(toastTimerRef.current);
    }
    if (typeof window !== 'undefined') {
      toastTimerRef.current = window.setTimeout(() => {
        setExportToast(null);
        toastTimerRef.current = null;
      }, 2800);
    }
  }, []);

  // Close Export Brief dropdown automatically on outside click or Escape key
  useEffect(() => {
    if (!showExportMenu) return;
    const onPointerDown = (ev: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(ev.target as Node)) {
        setShowExportMenu(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setShowExportMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showExportMenu]);

  useEffect(() => {
    return () => {
      autoAudioDisarmRef.current?.();
      if (toastTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, opts?: { silent?: boolean }) => {
    setRoute(nextRoute);
    setShowHzPopover(false);
    setShowExportMenu(false);
    setShowGuide(false);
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

  // Snappy GSAP transition when entering workspace routes (respects prefers-reduced-motion)
  useEffect(() => {
    if (route === 'home') return;
    const el = workspaceRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      void gsap.fromTo(
        el,
        { opacity: 0.88, y: 8 },
        { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    });
    return () => mm.revert();
  }, [route]);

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

  // Initial bootstrap: manifest + precedent + default hero + background preload for landing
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

  // Load selected team & map lazily with monotonic sequence guard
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

  // Ensure audit_metrics.json loads on direct /audit deep-link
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
  const dataReady = Boolean(manifest && precedent && teamData && cadData && heroTeamData && heroCadData);

  const handleSelectTeam = (tid: string) => {
    playSfx('click');
    setSelectedTeamId(tid);
    setActiveRule('all');
    const entry = manifest?.teams.find((t) => t.team_id === tid);
    if (entry && !entry.maps.some((m) => m.map_name === selectedMap)) {
      setSelectedMap(entry.default_map);
    }
  };

  const openBriefForScenario = (opts?: {
    teamId?: string;
    mapName?: string;
    rule?: 'all' | '1' | '2' | '3';
  }) => {
    let targetTeamId = opts?.teamId ?? selectedTeamId;
    const targetMap = opts?.mapName ?? selectedMap;

    // If jumping to a map without specifying a team (e.g. from the 13-Map Roster),
    // automatically pick the highest-film team on that map if the current team has 0 games on it.
    if (!opts?.teamId && opts?.mapName && manifest) {
      const currentEntry = manifest.teams.find((t) => t.team_id === targetTeamId);
      const currentHasMap = currentEntry?.maps.some((m) => m.map_name === targetMap && m.valid_games > 0);
      if (!currentHasMap) {
        const bestTeam = [...manifest.teams]
          .map((t) => ({
            team_id: t.team_id,
            games: t.maps.find((m) => m.map_name === targetMap)?.valid_games ?? 0,
            is5Hz: t.primary_hz === '5Hz' ? 1 : 0,
          }))
          .filter((x) => x.games > 0)
          .sort((a, b) => b.games - a.games || b.is5Hz - a.is5Hz)[0];
        if (bestTeam) {
          targetTeamId = bestTeam.team_id;
        }
      }
    }

    setSelectedTeamId(targetTeamId);
    setSelectedMap(targetMap);
    setActiveRule(opts?.rule ?? 'all');
    navigate('brief', { silent: true });
  };

  const handleCopyDiscord = async () => {
    if (!activePrintTeam || !activePrintBrief || !precedent || !manifest) return;
    const md = buildDiscordBriefMarkdown(activePrintTeam, activePrintBrief, precedent, manifest);
    try {
      await navigator.clipboard.writeText(md);
      playSfx('lock');
      setCopiedBrief(true);
      setShowExportMenu(false);
      flashToast(`Copied ${activePrintTeam.team_name} · ${activePrintBrief.display_name} to clipboard`);
      window.setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      const file = downloadBriefMarkdownFile(activePrintTeam, activePrintBrief, precedent, manifest);
      setShowExportMenu(false);
      flashToast(`Clipboard blocked; downloaded ${file}`);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!activePrintTeam || !activePrintBrief || !precedent || !manifest) return;
    const file = downloadBriefMarkdownFile(activePrintTeam, activePrintBrief, precedent, manifest);
    playSfx('lock');
    setShowExportMenu(false);
    flashToast(`Downloaded ${file}`);
  };

  const handlePrintCard = () => {
    playSfx('click');
    setShowExportMenu(false);
    window.print();
  };

  const handleToggleSfx = () => {
    autoAudioDisarmRef.current?.();
    autoAudioDisarmRef.current = null;
    const next = toggleSfx();
    setSfxOn(next);
  };

  const handlePreloaderComplete = (triggeredByClick: boolean) => {
    setShowPreloader(false);
    if (triggeredByClick) {
      void startSoundtrack({ withLockChime: true }).then((started) => {
        if (started) setSfxOn(true);
      });
      return;
    }
    autoAudioDisarmRef.current?.();
    autoAudioDisarmRef.current = armAutoSoundtrack((enabled) => {
      setSfxOn(enabled);
    });
  };

  if (error) {
    return (
      <main className="mx-auto max-w-xl p-6 text-sm">
        <div className="rounded-2xl border border-[var(--signal-crimson)] bg-[var(--obsidian-elev)] p-6">
          <h1 className="font-display text-lg font-bold text-[var(--signal-crimson)]">Data Load Error</h1>
          <p className="mt-2 text-[var(--light-secondary)]">{error}</p>
        </div>
      </main>
    );
  }

  const activeHz =
    route === 'self-scout'
      ? (c9Brief?.telemetry_hz ?? c9TeamData?.primary_hz ?? '5Hz')
      : (currentBrief?.telemetry_hz ?? teamData?.primary_hz ?? '5Hz');
  const activeMapMeta = manifest?.maps.find((m) => m.map_name === selectedMap);

  return (
    <>
      {showPreloader && (
        <BarrierPreloader
          dataReady={dataReady}
          cad={heroCadData}
          onComplete={handlePreloaderComplete}
        />
      )}

      {dataReady && manifest && precedent && teamData && cadData && heroTeamData && heroCadData && (
        <div className="relative min-h-screen overflow-x-clip bg-[var(--obsidian-deep)] text-[var(--light-text)]">
          {/* ADAPTIVE PAINTED-BRUSH NAVBAR (Storytelling Mode on / vs War-Table Mode on /brief, /self-scout, /audit) */}
      <header className="no-print nav-glass sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 md:px-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="group inline-flex min-h-[44px] shrink-0 items-center gap-2.5 text-left"
            aria-label="Barrierdrop home"
          >
            <BarrierdropCrest className="h-8 w-8 shrink-0 transition-transform duration-150 group-hover:scale-105" />
            <div className="flex flex-col leading-none">
              <span className="font-epic text-base font-extrabold uppercase tracking-[0.1em] text-[var(--light-text)] sm:text-lg">
                Barrierdrop
              </span>
              {route !== 'home' && (
                <span className="mt-0.5 font-mono-num text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--mint-brush)]">
                  War-Table App
                </span>
              )}
            </div>
          </button>

          {/* Adaptive Center Navigation with Painted Ink Brush Underlines (Zero Generic White Pills!) */}
          {route === 'home' ? (
            <nav className="hidden items-center gap-1 md:flex" aria-label="Story sections">
              {(
                [
                  ['#blind-spot', 'Why It Exists'],
                  ['#how-it-works', 'How It Works'],
                  ['#tactical-guides', 'Tactical Guides'],
                  ['#battlegrounds', 'Arenas'],
                ] as const
              ).map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => playSfx('click')}
                  className="nav-brush-link text-xs font-bold uppercase tracking-[0.08em] text-[var(--light-secondary)] hover:text-[var(--light-text)]"
                >
                  {label}
                </a>
              ))}
            </nav>
          ) : (
            <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary sections">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="nav-brush-link gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--light-muted)] hover:text-[var(--light-text)]"
              >
                <ArrowLeft className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                <span>Overview</span>
              </button>
              <span className="mx-1 h-4 w-px bg-[var(--border-dark-strong)]" aria-hidden="true" />
              {(
                [
                  ['brief', '3-Rule Brief'],
                  ['self-scout', 'C9 Self-Scout'],
                  ['audit', 'Audit Evidence'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  data-active={route === id ? 'true' : 'false'}
                  onClick={() => navigate(id)}
                  className={`nav-brush-link text-xs font-bold uppercase tracking-[0.08em] ${
                    route === id
                      ? 'text-[var(--light-text)]'
                      : 'text-[var(--light-secondary)] hover:text-[var(--light-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          )}

          {/* Right Actions: Live Soundtrack Toggle + Guide + Compact Painted Brush CTA */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              data-bgm-toggle="true"
              onClick={handleToggleSfx}
              aria-pressed={sfxOn}
              aria-label={sfxOn ? 'Mute soundtrack and tactical audio cues' : 'Enable tactical audio cues and soundtrack'}
              title={sfxOn ? 'Soundtrack & SFX On (click to mute)' : 'Play Barrierdrop Soundtrack & SFX'}
              className={`inline-flex h-9 w-9 items-center justify-center gap-2 rounded-full border font-mono-num text-[11px] font-bold transition-colors sm:h-10 sm:w-auto sm:px-3 ${
                sfxOn
                  ? 'border-[var(--mint-brush)] bg-[var(--mint-brush)]/15 text-[var(--mint-brush)]'
                  : 'border-[var(--border-dark-strong)] text-[var(--light-secondary)] hover:border-[var(--mint-brush)]/60 hover:text-[var(--light-text)]'
              }`}
            >
              {sfxOn ? (
                <>
                  <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                    <span className="eq-bar" />
                    <span className="eq-bar eq-bar-mid" />
                    <span className="eq-bar eq-bar-end" />
                  </span>
                  <span className="hidden sm:inline">BGM</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden lg:inline">BGM</span>
                </>
              )}
            </button>

            {route !== 'home' && (
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setShowExportMenu(false);
                  setShowGuide(true);
                }}
                aria-label="Open interactive coach guide"
                title="How to read and use Barrierdrop (5 steps)"
                className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-[var(--border-dark-strong)] font-mono-num text-[11px] font-bold text-[var(--light-secondary)] transition-colors hover:border-[var(--mint-brush)]/65 hover:text-[var(--light-text)] sm:h-10 sm:w-auto sm:px-3"
              >
                <HelpCircle className="h-4 w-4 shrink-0 text-[var(--mint-brush)]" aria-hidden="true" />
                <span className="hidden sm:inline">Guide</span>
              </button>
            )}

            {route === 'home' ? (
              <button
                type="button"
                onClick={() => navigate('brief')}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap px-4 font-epic text-xs font-extrabold uppercase tracking-[0.1em] sm:px-6"
              >
                <span className="sm:hidden">Launch App</span>
                <span className="hidden sm:inline">Launch War-Table</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <div ref={exportMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={showExportMenu}
                  aria-haspopup="menu"
                  onClick={() => {
                    playSfx('click');
                    setShowExportMenu((v) => !v);
                  }}
                  className="brush-chip-mint inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap px-3.5 font-epic text-[11px] font-extrabold uppercase tracking-[0.09em] sm:min-h-[42px] sm:px-6 sm:text-xs sm:tracking-[0.1em]"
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
                  <div
                    role="menu"
                    aria-label="Export brief options"
                    className="dossier-shell absolute right-0 top-12 z-50 w-68 overflow-hidden rounded-2xl p-2 shadow-2xl"
                  >
                    {activePrintTeam && activePrintBrief && (
                      <div className="mb-1.5 border-b border-[var(--border-dark)] px-3 pb-2 pt-1 font-mono-num text-[10px] uppercase tracking-wider text-[var(--mint-brush)]">
                        {activePrintTeam.team_name} · {activePrintBrief.display_name} ({activePrintBrief.telemetry_hz})
                      </div>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCopyDiscord}
                      className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[var(--light-text)] transition-colors hover:bg-[var(--obsidian-elev)]"
                    >
                      <Copy className="h-4 w-4 shrink-0 text-[var(--mint-brush)]" aria-hidden="true" />
                      <span>Copy Discord Summary</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleDownloadMarkdown}
                      className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[var(--light-text)] transition-colors hover:bg-[var(--obsidian-elev)]"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-[var(--mint-brush)]" aria-hidden="true" />
                      <span>Download Brief (.md)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handlePrintCard}
                      className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[var(--light-text)] transition-colors hover:bg-[var(--obsidian-elev)]"
                    >
                      <Printer className="h-4 w-4 shrink-0 text-[#ff8f96]" aria-hidden="true" />
                      <span>Print 1-Page Coach Card</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ROUTE 0: PURE STORYTELLING LANDING PAGE (/) */}
      {route === 'home' && (
        <main className="no-print">
          <LandingShowcase
            manifest={manifest}
            precedent={precedent}
            audit={audit}
            heroTeam={heroTeamData}
            heroCad={heroCadData}
            c9GcTeam={c9GcLandingData}
            summitCad={summitCadData}
            onEnterBrief={openBriefForScenario}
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

      {/* DEDICATED WAR-TABLE WORKSPACE ROUTES (/brief, /self-scout, /audit) */}
      {route !== 'home' && (
        <main
          ref={workspaceRef}
          className="no-print mx-auto max-w-[1380px] px-4 pb-10 pt-5 md:px-8 md:pb-12"
        >
          {/* ROUTE 1: 3-RULE MATCH BRIEF (/brief) */}
          {route === 'brief' && (
            <div className="space-y-5">
              {/* Crisp 1-Line Quick-Start Cue + Interactive 5-Step Guide Trigger */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-1 font-mono-num text-[11px] text-[var(--light-muted)]">
                <span className="hidden md:inline">
                  <strong className="text-[var(--mint-brush)]">1.</strong> Choose Team &amp; Map
                  <span className="mx-2 opacity-40">·</span>
                  <strong className="text-[var(--mint-brush)]">2.</strong> Filter Round Clock or tap any pin on the 60cm map
                  <span className="mx-2 opacity-40">·</span>
                  <strong className="text-[var(--mint-brush)]">3.</strong> Export Discord, .md, or 1-Page Coach Card
                </span>
                <span className="md:hidden text-[var(--light-secondary)]">
                  {manifest.teams.length} teams · {manifest.maps.length} maps
                </span>
                <div className="flex items-center gap-3">
                  <span className="hidden text-[var(--light-secondary)] md:inline">
                    {manifest.teams.length} teams · {manifest.maps.length} maps
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setShowGuide(true);
                    }}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[var(--mint-brush)]/40 bg-[var(--mint-brush)]/10 px-3 font-mono-num text-[11px] font-bold text-[var(--mint-brush)] transition-colors hover:border-[var(--mint-brush)] hover:bg-[var(--mint-brush)]/18"
                  >
                    <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>How to Read (5 Steps)</span>
                  </button>
                </div>
              </div>

              {/* Cohesive Obsidian-Mist Matchup Control Bar + VALORANT Round Phase Timeline */}
              <div className="obsidian-mist-band rounded-3xl border border-[var(--border-dark-strong)] p-4 shadow-xl sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid w-full grid-cols-1 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[var(--light-secondary)]">
                      <span className="shrink-0 font-mono-num uppercase tracking-wider text-[11px] text-[var(--mint-brush)]">
                        Team
                      </span>
                      <select
                        aria-label="Select target team"
                        value={selectedTeamId}
                        onChange={(e) => handleSelectTeam(e.target.value)}
                        className="min-h-[42px] w-full rounded-xl border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)] px-3 text-xs font-semibold text-[var(--light-text)] transition-colors hover:border-[var(--mint-brush)] sm:w-auto"
                      >
                        {manifest.teams.map((t) => (
                          <option key={t.team_id} value={t.team_id}>
                            {t.team_name} ({t.valid_games_total}g · {t.primary_hz})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-[var(--light-secondary)]">
                      <span className="shrink-0 font-mono-num uppercase tracking-wider text-[11px] text-[var(--mint-brush)]">
                        Map
                      </span>
                      <select
                        aria-label="Select map"
                        value={selectedMap}
                        onChange={(e) => {
                          playSfx('click');
                          setSelectedMap(e.target.value);
                          setActiveRule('all');
                        }}
                        className="min-h-[42px] w-full rounded-xl border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)] px-3 text-xs font-semibold text-[var(--light-text)] transition-colors hover:border-[var(--mint-brush)] sm:w-auto"
                      >
                        {manifest.maps.map((m) => {
                          const tMap = teamData.maps[m.map_name];
                          const suffix = m.hard_refused_map
                            ? `Refused · ${m.valid_games}g`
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

                  {/* Tactical Map Layer Toggles */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setShowLayer1((v) => !v);
                      }}
                      className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        showLayer1
                          ? 'border-[var(--mint-brush)] bg-[var(--mint-brush)]/15 text-[var(--mint-brush)]'
                          : 'border-[var(--border-dark-strong)] text-[var(--light-muted)] hover:text-[var(--light-text)]'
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
                      className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        showLayer2
                          ? 'border-[var(--signal-crimson)] bg-[var(--signal-crimson)]/15 text-[#ff868d]'
                          : 'border-[var(--border-dark-strong)] text-[var(--light-muted)] hover:text-[var(--light-text)]'
                      }`}
                    >
                      0-20s Corridors &amp; Op
                    </button>
                  </div>
                </div>

                {/* Authentic VALORANT Round Phase Timeline (Single-line scrollable on mobile, inline on desktop) */}
                <div className="mt-3 flex flex-col gap-1.5 border-t border-[var(--border-dark)] pt-2.5 sm:flex-row sm:items-center sm:gap-2">
                  <span className="shrink-0 font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--light-muted)]">
                    VALORANT Round Clock
                  </span>
                  <div className="flex flex-nowrap items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                    {(
                      [
                        ['all', 'Full Round (All 3)', 'mint'],
                        ['1', 'Buy Phase 0:30 · Traps', 'mint'],
                        ['2', 'Barrier Drop 1:40-1:20 · Util', 'crimson'],
                        ['3', 'Op Window · 35k+¤ Bank', 'crimson'],
                      ] as const
                    ).map(([id, label, tone]) => (
                      <button
                        key={id}
                        type="button"
                        data-active={activeRule === id ? 'true' : 'false'}
                        data-tone={tone}
                        onClick={() => {
                          playSfx('click');
                          setActiveRule(id);
                        }}
                        className={`nav-brush-link min-h-[34px] shrink-0 whitespace-nowrap px-2.5 font-mono-num text-[11px] font-bold ${
                          activeRule === id
                            ? 'text-[var(--light-text)]'
                            : 'text-[var(--light-secondary)] hover:text-[var(--light-text)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* PRIMARY SPLIT: Interactive Realistic 60cm Map (55%) + Weathered Parchment Coach Brief (45%) */}
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                <div className="flex flex-col overflow-hidden rounded-3xl border border-[var(--border-dark-strong)] bg-[var(--cad-ground)] shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-dark)] bg-[var(--obsidian-elev)]/85 px-5 py-3">
                    <div>
                      <div className="font-epic text-base font-extrabold uppercase tracking-[0.05em] text-[var(--light-text)]">
                        {teamData.team_name} · {activeMapMeta?.display_name ?? selectedMap}
                      </div>
                      <div className="font-mono-num text-[11px] text-[var(--light-muted)]">
                        {currentBrief
                          ? `${currentBrief.valid_games} games · ${currentBrief.def_fb_rounds} full-buy defense rounds`
                          : 'Original 60cm VALORANT map'}
                      </div>
                    </div>

                    {/* Telemetry sampling chip inside map header */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setShowHzPopover((v) => !v);
                        }}
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 font-mono-num text-[11px] font-semibold ${
                          activeHz === '5Hz'
                            ? 'border-[var(--mint-brush)]/50 bg-[var(--mint-brush)]/10 text-[var(--mint-brush)]'
                            : 'border-[var(--signal-crimson)]/60 bg-[var(--signal-crimson)]/10 text-[#ff868d]'
                        }`}
                      >
                        <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{activeHz === '5Hz' ? '5Hz · 3D Ray' : '1Hz · Nearest Frame'}</span>
                      </button>
                      {showHzPopover && (
                        <div className="absolute right-0 top-10 z-50 w-72 rounded-2xl border border-[var(--border-dark-strong)] bg-[var(--obsidian-elev)] p-4 text-xs leading-relaxed text-[var(--light-secondary)] shadow-2xl">
                          {activeHz === '5Hz'
                            ? '5Hz · 3D Ray. Game Changers 2026 and Masters Toronto feeds carry 5Hz 3D aim vectors and cast velocity (500ms gap ceiling).'
                            : '1Hz · Nearest Frame. VCT Americas 2025 feeds sample movement at 1Hz (1200ms gap ceiling). Barrierdrop snaps to the nearest frame instead of interpolating gaps.'}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="aspect-square min-h-[340px] lg:aspect-auto lg:h-[620px]">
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

                {/* Right Column: Calm Obsidian-Teal Tactical Dossier 3-Rule Coach Brief */}
                <div className="dossier-shell rounded-3xl p-5 text-[var(--light-text)] md:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-dark)] pb-3.5">
                    <div>
                      <h1 className="font-epic text-xl font-extrabold uppercase tracking-[0.05em] text-[var(--light-text)] sm:text-2xl">
                        3-Rule Coach Brief
                      </h1>
                      <p className="mt-0.5 text-xs text-[var(--light-muted)]">
                        Tap any rule to isolate it on the map.
                      </p>
                    </div>
                    <span className="rounded-full border border-[var(--mint-brush)]/30 bg-[var(--obsidian-deep)] px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--mint-brush)]">
                      {activeRule === 'all' ? 'All 3 active' : `Rule 0${activeRule} focus`}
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
                    <div className="dossier-card-slate rounded-2xl p-6">
                      <div className="font-mono-num text-xs font-bold text-[#ff8f96]">
                        No games recorded on {activeMapMeta?.display_name ?? selectedMap}
                      </div>
                      <h2 className="font-display mt-2 text-xl font-bold text-[var(--light-text)]">
                        {teamData.team_name} has zero matches here in our dataset
                      </h2>
                      <p className="mt-2 text-sm text-[var(--light-secondary)]">
                        Jump straight to {teamData.team_name}&apos;s highest-film map instead.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setSelectedMap(teamData.default_map);
                        }}
                        className="brush-chip-mint mt-5 inline-flex min-h-[46px] items-center justify-center px-7 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
                      >
                        Open {teamData.default_map.toUpperCase()} Brief
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Clean Responsive 5-Card VOD Grid (Zero Horizontal Scroll Cutoff!) */}
              {currentBrief && currentBrief.key_vod_rounds.length > 0 && (
                <section className="dossier-shell rounded-3xl p-5">
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-epic text-base font-extrabold uppercase tracking-[0.06em] text-[var(--light-text)]">
                        Key VOD Rounds to Watch
                      </h2>
                      <p className="text-xs text-[var(--light-muted)]">
                        Tap any round to open match context, economy state, and copyable VOD reference.
                      </p>
                    </div>
                    <span className="rounded-full border border-[var(--mint-brush)]/30 bg-[var(--obsidian-deep)] px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--mint-brush)]">
                      {currentBrief.key_vod_rounds.length} rounds curated
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                    {currentBrief.key_vod_rounds.map((v) => (
                      <button
                        key={v.slot}
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setActiveVod(v);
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
              <div className="dark-panel rounded-2xl p-6 text-xs text-[var(--light-muted)]">
                Loading Cloud9 Self-Scout telemetry...
              </div>
            ))}

          {/* ROUTE 3: AUDIT EVIDENCE (/audit) */}
          {route === 'audit' &&
            (audit ? (
              <AuditEvidenceTab audit={audit} precedent={precedent} />
            ) : (
              <div className="dark-panel rounded-2xl p-6 text-xs text-[var(--light-muted)]">
                Loading full-corpus audit metrics...
              </div>
            ))}
        </main>
      )}

      {/* UNIFIED INTERACTIVE FOOTER ACROSS ALL PAGES (Landing + Brief + Self-Scout + Audit) */}
      <SiteFooter
        currentRoute={route}
        audit={audit}
        sfxOn={sfxOn}
        onToggleSfx={handleToggleSfx}
        onNavigate={(nextRoute) => navigate(nextRoute, { silent: true })}
        onQuickJumpBrief={openBriefForScenario}
        onQuickJumpSelfScout={(mapName) => {
          setC9Roster('c9_gc');
          setC9Map(mapName ?? 'haven');
          setActiveRule('all');
          navigate('self-scout', { silent: true });
        }}
        showProofStrip={route === 'home'}
      />

      {/* MOBILE BOTTOM 4-TAB THUMB DOCK (>=44px tap targets + painted active indicator) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 border-t border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/95 md:hidden"
      >
        {(
          [
            ['home', 'Story', Compass],
            ['brief', 'Brief', Target],
            ['self-scout', 'Self-Scout', ShieldCheck],
            ['audit', 'Audit', Layers],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            data-active={route === id ? 'true' : 'false'}
            onClick={() => navigate(id)}
            className={`nav-brush-link flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
              route === id ? 'text-[var(--mint-brush)]' : 'text-[var(--light-muted)]'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* EXPORT CONFIRMATION TOAST */}
      {exportToast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print dossier-card-emerald fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 font-mono-num text-xs font-semibold text-[var(--light-text)] shadow-2xl md:bottom-6 md:right-6"
        >
          <Check className="h-4 w-4 shrink-0 text-[var(--mint-brush)]" aria-hidden="true" />
          <span>{exportToast}</span>
        </div>
      )}

      {/* INTERACTIVE 5-STEP COACH GUIDE & 60CM MAP LEGEND MODAL */}
      <WarTableGuideModal
        open={showGuide}
        manifest={manifest}
        audit={audit}
        onClose={() => setShowGuide(false)}
        onLoadHeroBrief={() =>
          openBriefForScenario({
            teamId: manifest.default_hero.team_id,
            mapName: manifest.default_hero.map_name,
          })
        }
        onFocusRule={(rule) => {
          if (route !== 'brief' && route !== 'self-scout') {
            navigate('brief', { silent: true });
          }
          setActiveRule(rule);
        }}
        onOpenExportMenu={() => {
          if (route === 'home') navigate('brief', { silent: true });
          setShowExportMenu(true);
        }}
        onOpenSummitRefusal={() => {
          setC9Roster('c9_gc');
          setC9Map('summit');
          setActiveRule('all');
          navigate('self-scout', { silent: true });
        }}
        onOpenAudit={() => navigate('audit', { silent: true })}
      />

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
      )}
    </>
  );
}
