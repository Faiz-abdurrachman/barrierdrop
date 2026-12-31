import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Layers, Printer, Radio, ShieldCheck, Target } from 'lucide-react';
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
import { BlueprintCanvas } from './components/BlueprintCanvas';
import { BriefCards } from './components/BriefCards';
import { RoundEvidenceDrawer } from './components/RoundEvidenceDrawer';
import { PrintCoachCard } from './components/PrintCoachCard';
import { C9SelfScoutTab } from './components/C9SelfScoutTab';
import { AuditEvidenceTab } from './components/AuditEvidenceTab';

type MainTab = 'brief' | 'self-scout' | 'audit';

export function App() {
  const [manifest, setManifest] = useState<ManifestData | null>(null);
  const [precedent, setPrecedent] = useState<LeaguePrecedentData | null>(null);
  const [audit, setAudit] = useState<AuditMetricsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('brief');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('52324');
  const [selectedMap, setSelectedMap] = useState<string>('haven');
  const [c9Roster, setC9Roster] = useState<'c9_gc' | 'c9_vct'>('c9_gc');
  const [c9Map, setC9Map] = useState<string>('haven');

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

  const reqSeqRef = useRef(0);

  // Initial bootstrap: manifest + precedent + default hero (FlyQuest Red 52324 · Haven 5Hz)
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
        setTeamData(td);
        setCadData(cd);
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

  // Load C9 Self-Scout team + map when tab is opened or toggled
  useEffect(() => {
    if (!manifest || activeTab !== 'self-scout') return;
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
  }, [manifest, activeTab, c9Roster, c9Map]);

  // Lazy-load audit_metrics.json on first Audit Evidence tab visit
  useEffect(() => {
    if (activeTab !== 'audit' || audit) return;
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
  }, [activeTab, audit]);

  const currentBrief = useMemo(() => {
    if (!teamData) return null;
    return teamData.maps[selectedMap] ?? null;
  }, [teamData, selectedMap]);

  const c9Brief = useMemo(() => {
    if (!c9TeamData) return null;
    return c9TeamData.maps[c9Map] ?? null;
  }, [c9TeamData, c9Map]);

  const activePrintTeam = activeTab === 'self-scout' && c9TeamData ? c9TeamData : teamData;
  const activePrintBrief = activeTab === 'self-scout' && c9Brief ? c9Brief : currentBrief;
  const activePrintCad = activeTab === 'self-scout' && c9CadData ? c9CadData : cadData;

  const handleSelectTeam = (tid: string) => {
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
      setCopiedBrief(true);
      setShowExportMenu(false);
      window.setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      setShowExportMenu(false);
    }
  };

  const handlePrintCard = () => {
    setShowExportMenu(false);
    window.print();
  };

  if (error) {
    return (
      <main className="mx-auto max-w-xl p-6 text-sm">
        <div className="rounded border border-[var(--accent-amber)] bg-[var(--bg-surface)] p-5">
          <h1 className="font-mono-num text-base font-bold text-[var(--accent-amber)]">Data Load Error</h1>
          <p className="mt-2 text-[var(--text-secondary)]">{error}</p>
        </div>
      </main>
    );
  }

  if (!manifest || !precedent || !teamData || !cadData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] font-mono-num text-xs text-[var(--text-muted)]">
        Loading Barrierdrop telemetry brief...
      </main>
    );
  }

  const activeHz = currentBrief?.telemetry_hz ?? teamData.primary_hz;
  const activeMapMeta = manifest.maps.find((m) => m.map_name === selectedMap);

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* GLOBAL PERSISTENT TOP UTILITY BAR */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[#0b0e14]/95">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-3 md:px-5">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-cyan)]" aria-hidden="true" />
              <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                Barrierdrop
              </span>
            </div>

            {/* Desktop 3 Calm Tabs */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary sections">
              {(
                [
                  ['brief', '3-Rule Brief', Target],
                  ['self-scout', 'C9 Self-Scout', ShieldCheck],
                  ['audit', 'Audit Evidence', Layers],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 border-b-2 px-3 text-xs font-semibold ${
                    activeTab === id
                      ? 'border-[var(--accent-cyan)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Precision Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowHzPopover((v) => !v)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded border px-2.5 font-mono-num text-[11px] font-medium ${
                  activeHz === '5Hz'
                    ? 'border-[var(--accent-cyan)]/50 text-[var(--accent-cyan)]'
                    : 'border-[var(--accent-amber)]/50 text-[var(--accent-amber)]'
                }`}
              >
                <Radio className="h-3 w-3" />
                <span>{activeHz === '5Hz' ? '5Hz · 3D Ray' : '1Hz · Nearest Frame'}</span>
              </button>
              {showHzPopover && (
                <div className="absolute right-0 top-11 z-50 w-72 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-secondary)]">
                  {activeHz === '5Hz'
                    ? '5Hz · 3D Ray. Game Changers 2026 and Masters Toronto feeds carry 5Hz 3D aim vectors and cast velocity (500ms gap ceiling).'
                    : '1Hz · Nearest Frame. VCT Americas 2025 feeds sample movement at 1Hz (1200ms gap ceiling). Barrierdrop snaps to the nearest frame instead of interpolating gaps.'}
                </div>
              )}
            </div>

            {/* Primary CTA: 1-Click Export Brief */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[var(--accent-cyan)] px-3.5 text-xs font-bold text-[#0b0e14] transition-opacity hover:opacity-90"
              >
                {copiedBrief ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                <span>{copiedBrief ? 'Copied Brief' : 'Export Brief'}</span>
              </button>
              {showExportMenu && (
                <div className="absolute right-0 top-12 z-50 w-56 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5">
                  <button
                    type="button"
                    onClick={handleCopyDiscord}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded px-3 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                  >
                    <Copy className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                    <span>Copy Discord Markdown</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintCard}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded px-3 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                  >
                    <Printer className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
                    <span>Print 1-Page Coach Card</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="no-print mx-auto max-w-[1440px] px-3 pb-24 pt-3 md:px-5 md:pb-8">
        {/* TAB 1: 3-RULE BRIEF */}
        {activeTab === 'brief' && (
          <div className="space-y-3">
            {/* Matchup Control & Layer Ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                <label className="flex flex-col text-[10px] font-mono-num uppercase text-[var(--text-muted)]">
                  <span>Target Team</span>
                  <select
                    aria-label="Select target team"
                    value={selectedTeamId}
                    onChange={(e) => handleSelectTeam(e.target.value)}
                    className="mt-0.5 min-h-[40px] rounded border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {manifest.teams.map((t) => (
                      <option key={t.team_id} value={t.team_id}>
                        {t.team_name} ({t.valid_games_total}g · {t.primary_hz})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col text-[10px] font-mono-num uppercase text-[var(--text-muted)]">
                  <span>Map ({manifest.maps.length} CAD)</span>
                  <select
                    aria-label="Select map"
                    value={selectedMap}
                    onChange={(e) => {
                      setSelectedMap(e.target.value);
                      setActiveRule('all');
                    }}
                    className="mt-0.5 min-h-[40px] rounded border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-primary)]"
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
                <span className="hidden font-mono-num text-[11px] text-[var(--text-muted)] xl:inline">
                  {manifest.corpus_summary.raw_val_series} GRID series ·{' '}
                  {manifest.corpus_summary.valid_finished_games.toLocaleString()} valid games · Original CAD
                </span>
                <button
                  type="button"
                  onClick={() => setShowLayer1((v) => !v)}
                  className={`min-h-[38px] rounded border px-2.5 font-mono-num text-[11px] ${
                    showLayer1
                      ? 'border-[var(--accent-cyan)]/60 bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                  }`}
                >
                  Buy-Phase Sentinel
                </button>
                <button
                  type="button"
                  onClick={() => setShowLayer2((v) => !v)}
                  className={`min-h-[38px] rounded border px-2.5 font-mono-num text-[11px] ${
                    showLayer2
                      ? 'border-[var(--accent-amber)]/60 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                  }`}
                >
                  0-20s Corridors &amp; Op
                </button>
              </div>
            </div>

            {/* Primary 60/40 Split Workspace */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="aspect-square max-h-[680px] overflow-hidden rounded border border-[var(--border-hairline)] bg-[var(--cad-ground)] lg:aspect-auto lg:min-h-[560px]">
                <BlueprintCanvas
                  cad={cadData}
                  brief={currentBrief}
                  activeRule={activeRule}
                  showLayer1={showLayer1}
                  showLayer2={showLayer2}
                  highlightSector={activeVod?.anchor_sector ?? null}
                />
              </div>

              {currentBrief ? (
                <BriefCards
                  brief={currentBrief}
                  precedent={precedent}
                  activeRule={activeRule}
                  onSelectRule={setActiveRule}
                  onJumpMap={(m) => setSelectedMap(m)}
                />
              ) : (
                <div className="flex flex-col justify-center rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
                  <div className="font-mono-num text-xs uppercase text-[var(--text-muted)]">
                    ZERO FILM · {activeMapMeta?.display_name ?? selectedMap}
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-[var(--text-primary)]">
                    No valid GRID games recorded for {teamData.team_name} on{' '}
                    {activeMapMeta?.display_name ?? selectedMap}
                  </h2>
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    Jump directly to {teamData.team_name}&apos;s highest-film map in the corpus.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedMap(teamData.default_map)}
                    className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded bg-[var(--accent-cyan)] px-4 text-xs font-bold text-[#0b0e14]"
                  >
                    Open {teamData.default_map.toUpperCase()} Brief
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Evidence Strip: 5 Key VOD Rounds to Inspect */}
            {currentBrief && currentBrief.key_vod_rounds.length > 0 && (
              <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Key VOD Rounds to Inspect (Click for license-safe VOD jump summary)
                  </span>
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {currentBrief.key_vod_rounds.length} / 5 slots
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {currentBrief.key_vod_rounds.map((v) => (
                    <button
                      key={v.slot}
                      type="button"
                      onClick={() => setActiveVod(v)}
                      className="min-h-[44px] shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3 py-1.5 text-left font-mono-num text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)]"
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
          </div>
        )}

        {/* TAB 2: C9 SELF-SCOUT */}
        {activeTab === 'self-scout' && c9TeamData && (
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
            onOpenVod={(v) => setActiveVod(v)}
          />
        )}

        {/* TAB 3: AUDIT EVIDENCE */}
        {activeTab === 'audit' &&
          (audit ? (
            <AuditEvidenceTab audit={audit} precedent={precedent} />
          ) : (
            <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 font-mono-num text-xs text-[var(--text-muted)]">
              Loading full-corpus audit metrics...
            </div>
          ))}

        {/* Clean Non-Endorsement Attribution Footer */}
        <footer className="mt-6 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--text-muted)]">
          Barrierdrop · Built with WebStorm 2026.3.2 &amp; JetBrains HTTP Client for the Cloud9 × JetBrains Sky&apos;s The Limit Hackathon 2026. Derived aggregates from official GRID Esports VDP hackathon starter feeds (zero raw feeds redistributed; hackathon demonstration only). Not endorsed by Riot Games, Cloud9 Esports, JetBrains, or GRID Esports.
        </footer>
      </main>

      {/* MOBILE BOTTOM 3-TAB THUMB DOCK (>=44px tap targets) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-3 border-t border-[var(--border-hairline)] bg-[#0b0e14]/95 md:hidden"
      >
        {(
          [
            ['brief', '3-Rule Brief', Target],
            ['self-scout', 'Self-Scout', ShieldCheck],
            ['audit', 'Audit', Layers],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              activeTab === id ? 'text-[var(--accent-cyan)]' : 'text-[var(--text-muted)]'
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
