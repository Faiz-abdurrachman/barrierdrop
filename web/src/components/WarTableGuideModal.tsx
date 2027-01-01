import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Download,
  HelpCircle,
  Layers,
  MapPin,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react';
import type { AuditMetricsData, ManifestData } from '../types/schema';
import { playSfx } from '../lib/sfx';

interface WarTableGuideModalProps {
  open: boolean;
  manifest: ManifestData;
  audit: AuditMetricsData | null;
  onClose: () => void;
  onLoadHeroBrief: () => void;
  onFocusRule: (rule: '1' | '2' | '3') => void;
  onOpenExportMenu: () => void;
  onOpenSummitRefusal: () => void;
  onOpenAudit: () => void;
}

const STEP_LABELS = [
  { id: 0, num: '01', short: 'Matchup' },
  { id: 1, num: '02', short: '3 Rules' },
  { id: 2, num: '03', short: '60cm Map' },
  { id: 3, num: '04', short: 'Export' },
  { id: 4, num: '05', short: 'C9 & Audit' },
] as const;

export function WarTableGuideModal({
  open,
  manifest,
  audit,
  onClose,
  onLoadHeroBrief,
  onFocusRule,
  onOpenExportMenu,
  onOpenSummitRefusal,
  onOpenAudit,
}: WarTableGuideModalProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStep((prev) => Math.min(STEP_LABELS.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalTeams = manifest.teams.length;
  const totalMaps = manifest.maps.length;
  const totalGames = manifest.corpus_summary.valid_finished_games.toLocaleString();
  const totalFolds = audit?.walkforward.expanding_folds ?? 717;

  const runAction = (fn: () => void) => {
    playSfx('lock');
    onClose();
    fn();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to use Barrierdrop War-Table"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="dossier-shell flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl text-[var(--light-text)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="obsidian-mist-band flex items-start justify-between gap-4 border-b border-[var(--border-dark)] px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mint-brush)]">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Interactive Coach Guide · 5 Steps</span>
            </div>
            <h2 className="font-epic mt-1 text-xl font-extrabold uppercase tracking-[0.05em] text-[var(--light-text)] sm:text-2xl">
              How to Read &amp; Use Barrierdrop
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onClose();
            }}
            aria-label="Close coach guide"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-dark-strong)] text-[var(--light-secondary)] transition-colors hover:border-[var(--mint-brush)] hover:text-[var(--light-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 5-Step Interactive Stepper */}
        <div
          role="tablist"
          aria-label="Walkthrough steps"
          className="flex flex-nowrap gap-1.5 overflow-x-auto border-b border-[var(--border-dark)] bg-[var(--obsidian-deep)]/90 px-4 py-2.5 sm:grid sm:grid-cols-5 sm:px-6"
        >
          {STEP_LABELS.map((item) => {
            const active = step === item.id;
            return (
              <button
                key={item.num}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playSfx('click');
                  setStep(item.id);
                }}
                className={`flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 font-mono-num text-[11px] font-bold transition-colors duration-75 ${
                  active
                    ? 'border-[var(--mint-brush)] bg-[var(--mint-brush)]/16 text-[var(--mint-brush)]'
                    : 'border-[var(--border-dark)] bg-[var(--obsidian-elev)]/60 text-[var(--light-muted)] hover:border-[var(--border-dark-strong)] hover:text-[var(--light-text)]'
                }`}
              >
                <span>{item.num}</span>
                <span>{item.short}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Step Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {step === 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 01 · Pick Your Opponent &amp; Map</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--light-secondary)]">
                Start in the top bar of <strong className="text-[var(--light-text)]">3-Rule Brief</strong>. Pick any of the{' '}
                <strong className="text-[var(--light-text)]">{totalTeams} pro teams</strong> and{' '}
                <strong className="text-[var(--light-text)]">{totalMaps} VALORANT maps</strong> parsed from {totalGames} official GRID games.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="dossier-card-emerald rounded-2xl p-4">
                  <div className="font-mono-num text-[11px] font-bold uppercase text-[var(--mint-brush)]">
                    5Hz · 3D Ray vs 1Hz · Nearest Frame
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--light-secondary)]">
                    Tap the telemetry chip above the map to verify data fidelity. 5Hz Game Changers &amp; Masters feeds provide 3D ballistic rays; 1Hz VCT Americas snaps strictly to nearest frames with zero fake interpolation.
                  </p>
                </div>
                <div className="dossier-card-slate rounded-2xl p-4">
                  <div className="font-mono-num text-[11px] font-bold uppercase text-[var(--light-text)]">
                    Sample Tiers (Honest Depth)
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--light-secondary)]">
                    Every map shows exact game count &amp; tier (<strong className="text-[var(--light-text)]">HIGH / MEDIUM / LOW / Refused</strong>). Below 10 corpus games, percentages lock automatically so thin film never misleads a match call.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(onLoadHeroBrief)}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: Load FlyQuest Red · Haven (5Hz)</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 02 · Read the 3-Rule Coach Brief</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--light-secondary)]">
                Every brief distills an opponent&apos;s defense into <strong className="text-[var(--light-text)]">3 chronological round-phase cards</strong>. Click or hover any card (or the VALORANT Round Clock) to isolate that rule on the map.
              </p>

              <div className="space-y-2.5 text-xs">
                <div className="dossier-card-emerald rounded-2xl p-3.5">
                  <div className="font-bold text-[var(--mint-brush)]">
                    01 · Buy-Phase Sentinel Anchor (0:30 Buy Phase)
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--light-secondary)]">
                    Shows where Cypher, Killjoy, or Vyse stacks pre-round traps and exposes un-anchored gap sites (for example Site A left un-anchored 98.6%) for clean hits.
                  </p>
                </div>
                <div className="dossier-card-crimson rounded-2xl p-3.5">
                  <div className="font-bold text-[#ff8f96]">
                    02 · 0-20s Calibrated Aim Corridor (1:40 - 1:20)
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--light-secondary)]">
                    Maps opening utility rays (Recon Bolt, Haunt, flashes) tagged <strong className="text-[var(--light-text)]">STATIC</strong> or <strong className="text-[var(--light-text)]">RUN-THROW</strong>. Map-overlay smokes (Omen, Astra, Clove) are explicitly refused instead of guessing fake landings.
                  </p>
                </div>
                <div className="dossier-card-crimson rounded-2xl p-3.5">
                  <div className="font-bold text-[#ff8f96]">
                    03 · Operator Trigger &amp; 0-20s Window (35k+¤ Bank)
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--light-secondary)]">
                    Shows exact Operator (4,700¤) buy probability across 4 team credit tiers, names the squad&apos;s primary AWPers, and quantifies the 0-20s kill-vs-deny win-rate swing.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(() => onFocusRule('1'))}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: Isolate Buy-Phase Traps (Rule 01)</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 03 · Decode the 60cm Map &amp; Key VOD Rounds</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--light-secondary)]">
                Tap any pin or ray directly on the original <strong className="text-[var(--light-text)]">60cm CAD blueprint</strong> to open its live Telemetry Readout bar, or click a <strong className="text-[var(--light-text)]">Key VOD Round</strong> below the map to inspect economy context and copy the VOD ref.
              </p>

              {/* Visual 60cm Map Symbol Key */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="dossier-card-slate flex items-center gap-3 rounded-2xl p-3.5">
                  <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                    <circle cx="18" cy="18" r="13" fill="rgba(79, 209, 165, 0.2)" stroke="#4fd1a5" strokeWidth="2.5" />
                    <circle cx="18" cy="18" r="4.5" fill="#72d4b4" />
                  </svg>
                  <div className="text-xs">
                    <div className="font-bold text-[var(--light-text)]">Emerald Anchor Ring</div>
                    <div className="text-[var(--light-muted)]">Buy-phase Sentinel trap concentration</div>
                  </div>
                </div>

                <div className="dossier-card-slate flex items-center gap-3 rounded-2xl p-3.5">
                  <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                    <path d="M8 28 L29 10 L23 29 Z" fill="rgba(201, 42, 50, 0.24)" stroke="#e84b54" strokeWidth="2" />
                    <circle cx="8" cy="28" r="4" fill="#e84b54" />
                  </svg>
                  <div className="text-xs">
                    <div className="font-bold text-[var(--light-text)]">Crimson Ballistic Cone</div>
                    <div className="text-[var(--light-muted)]">Verified 0-20s utility aim corridor</div>
                  </div>
                </div>

                <div className="dossier-card-slate flex items-center gap-3 rounded-2xl p-3.5">
                  <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                    <circle
                      cx="18"
                      cy="18"
                      r="12"
                      fill="rgba(15, 35, 39, 0.65)"
                      stroke="#9cb3b3"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                    />
                  </svg>
                  <div className="text-xs">
                    <div className="font-bold text-[var(--light-text)]">Hollow Dashed Ring</div>
                    <div className="text-[var(--light-muted)]">Class D smoke caster (landing withheld)</div>
                  </div>
                </div>

                <div className="dossier-card-slate flex items-center gap-3 rounded-2xl p-3.5">
                  <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                    <line
                      x1="4"
                      y1="18"
                      x2="32"
                      y2="18"
                      stroke="#72d4b4"
                      strokeWidth="3.2"
                      strokeDasharray="7 4"
                    />
                  </svg>
                  <div className="text-xs">
                    <div className="font-bold text-[var(--light-text)]">Dashed Barrier Wall</div>
                    <div className="text-[var(--light-muted)]">VALORANT buy-phase energy divider</div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(() => onFocusRule('2'))}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: Isolate 0-20s Corridors (Rule 02)</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 04 · Export to Discord, File, or Stage Print</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--light-secondary)]">
                Once your scouting check is ready, open <strong className="text-[var(--light-text)]">Export Brief</strong> in the top-right bar to hand the exact brief to players or print it for stage walkouts.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="dossier-card-emerald rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[var(--mint-brush)]">Copy Discord Summary</div>
                  <p className="mt-1.5 leading-relaxed text-[var(--light-secondary)]">
                    Copies a clean markdown brief straight to your clipboard for team Discord prep channels.
                  </p>
                </div>
                <div className="dossier-card-slate rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[var(--light-text)]">Download Brief (.md)</div>
                  <p className="mt-1.5 leading-relaxed text-[var(--light-secondary)]">
                    Saves a local archive file (for example <span className="font-mono-num">barrierdrop-team-map.md</span>) with all 3 rules and VOD slots.
                  </p>
                </div>
                <div className="dossier-card-crimson rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[#ff8f96]">Print 1-Page Coach Card</div>
                  <p className="mt-1.5 leading-relaxed text-[var(--light-secondary)]">
                    Generates an ink-saver 1-page landscape A4/Letter sheet with the 60cm map + 3 rules locked to a single page.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(onOpenExportMenu)}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: Open Export Brief Menu</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 05 · Self-Scout, Refusal Gate &amp; Scientific Audit</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--light-secondary)]">
                Beyond scouting opponents, Barrierdrop checks your own roster&apos;s predictable habits and exposes every validation proof behind the math.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="dossier-card-crimson rounded-2xl p-4 text-xs">
                  <div className="inline-flex items-center gap-1.5 font-bold text-[#ff8f96]">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>C9 Self-Scout &amp; Summit Refusal</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[var(--light-secondary)]">
                    Switch between <strong className="text-[var(--light-text)]">Cloud9 GC (5Hz)</strong> and <strong className="text-[var(--light-text)]">Cloud9 VCT (1Hz)</strong> to spot your own trap tells. Tap <strong className="text-[var(--light-text)]">Summit (3g)</strong> to see the hard refusal gate lock thin samples cleanly.
                  </p>
                </div>

                <div className="dossier-card-emerald rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[var(--mint-brush)]">Audit Evidence ({totalFolds} Folds)</div>
                  <p className="mt-1.5 leading-relaxed text-[var(--light-secondary)]">
                    Inspect all 4 proof tabs: 5-Fold Physics Calibration, 8-Guard Telemetry Hygiene, {totalFolds}-Fold Chronological Walk-Forward, and 5 Killed Hypotheses that the data disproved.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => runAction(onOpenSummitRefusal)}
                  className="brush-ribbon-crimson inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
                >
                  <span>Test Summit Refusal Gate</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => runAction(onOpenAudit)}
                  className="brush-ribbon-dark inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
                >
                  <span>Open Audit Evidence</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-dark)] bg-[var(--obsidian-deep)]/90 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              playSfx('click');
              setStep((prev) => Math.max(0, prev - 1));
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-dark-strong)] px-4 font-mono-num text-xs font-bold text-[var(--light-secondary)] transition-colors hover:border-[var(--mint-brush)] hover:text-[var(--light-text)] disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>

          <span className="font-mono-num text-[11px] font-semibold text-[var(--light-muted)]">
            Step {step + 1} / {STEP_LABELS.length}
          </span>

          {step < STEP_LABELS.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setStep((prev) => Math.min(STEP_LABELS.length - 1, prev + 1));
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--mint-brush)] bg-[var(--mint-brush)]/15 px-4 font-mono-num text-xs font-bold text-[var(--mint-brush)] transition-colors hover:bg-[var(--mint-brush)]/25"
            >
              <span>Next</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSfx('lock');
                onClose();
              }}
              className="brush-chip-mint inline-flex min-h-[40px] items-center gap-1.5 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
            >
              <span>Start Scouting</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
