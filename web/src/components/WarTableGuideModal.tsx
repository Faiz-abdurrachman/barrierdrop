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
                <span>Step 01 · Pick Team &amp; Map</span>
              </div>
              <p className="text-sm text-[var(--light-secondary)]">
                Choose from <strong className="text-[var(--light-text)]">{totalTeams} pro teams</strong> and{' '}
                <strong className="text-[var(--light-text)]">{totalMaps} maps</strong> ({totalGames} GRID games).
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="dossier-card-emerald rounded-2xl p-4">
                  <div className="font-mono-num text-[11px] font-bold uppercase text-[var(--mint-brush)]">
                    5Hz vs 1Hz Fidelity
                  </div>
                  <p className="mt-1 text-xs text-[var(--light-secondary)]">
                    5Hz gives 3D aim rays; 1Hz snaps strictly to nearest frames.
                  </p>
                </div>
                <div className="dossier-card-slate rounded-2xl p-4">
                  <div className="font-mono-num text-[11px] font-bold uppercase text-[var(--light-text)]">
                    Honest Sample Tiers
                  </div>
                  <p className="mt-1 text-xs text-[var(--light-secondary)]">
                    HIGH / MEDIUM / LOW / Refused. Under 10 games locks automatically.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(onLoadHeroBrief)}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: FlyQuest Red · Haven</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 02 · Read the 3 Rules</span>
              </div>
              <p className="text-sm text-[var(--light-secondary)]">
                Click any card or the Round Clock to isolate that layer on the map.
              </p>

              <div className="space-y-2 text-xs">
                <div className="dossier-card-emerald rounded-2xl p-3.5">
                  <div className="font-bold text-[var(--mint-brush)]">01 · Buy-Phase Sentinel (0:30)</div>
                  <p className="mt-0.5 text-[var(--light-secondary)]">
                    Where Cypher/Killjoy stacks traps + sites left open.
                  </p>
                </div>
                <div className="dossier-card-crimson rounded-2xl p-3.5">
                  <div className="font-bold text-[#ff8f96]">02 · 0-20s Utility Rays (1:40-1:20)</div>
                  <p className="mt-0.5 text-[var(--light-secondary)]">
                    Opening Recon/Flash cones. Overlay smokes refuse fake landings.
                  </p>
                </div>
                <div className="dossier-card-crimson rounded-2xl p-3.5">
                  <div className="font-bold text-[#ff8f96]">03 · Operator Bank (35k+¤)</div>
                  <p className="mt-0.5 text-[var(--light-secondary)]">
                    Op (4,700¤) buy rate by team bank + primary AWPers.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(() => onFocusRule('1'))}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: Isolate Traps (Rule 01)</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 03 · 60cm Map Legend &amp; VODs</span>
              </div>
              <p className="text-sm text-[var(--light-secondary)]">
                Tap any pin for exact telemetry, or click a Key VOD card to copy timestamps.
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
                    <div className="text-[var(--light-muted)]">Sentinel trap concentration</div>
                  </div>
                </div>

                <div className="dossier-card-slate flex items-center gap-3 rounded-2xl p-3.5">
                  <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                    <path d="M8 28 L29 10 L23 29 Z" fill="rgba(201, 42, 50, 0.24)" stroke="#e84b54" strokeWidth="2" />
                    <circle cx="8" cy="28" r="4" fill="#e84b54" />
                  </svg>
                  <div className="text-xs">
                    <div className="font-bold text-[var(--light-text)]">Crimson Ballistic Cone</div>
                    <div className="text-[var(--light-muted)]">0-20s utility aim corridor</div>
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
                    <div className="text-[var(--light-muted)]">Refused smoke caster origin</div>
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
                    <div className="text-[var(--light-muted)]">Buy-phase divider</div>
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
                <span>Step 04 · Export to Team or Stage</span>
              </div>
              <p className="text-sm text-[var(--light-secondary)]">
                Use <strong className="text-[var(--light-text)]">Export Brief</strong> in the top-right corner for 3 instant outputs:
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="dossier-card-emerald rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[var(--mint-brush)]">Copy Discord</div>
                  <p className="mt-1 text-[var(--light-secondary)]">Paste straight into team prep channels.</p>
                </div>
                <div className="dossier-card-slate rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[var(--light-text)]">Download (.md)</div>
                  <p className="mt-1 text-[var(--light-secondary)]">Save local Markdown with all 3 rules &amp; VODs.</p>
                </div>
                <div className="dossier-card-crimson rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[#ff8f96]">Print Coach Card</div>
                  <p className="mt-1 text-[var(--light-secondary)]">1-page A4/Letter landscape ink-saver sheet.</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => runAction(onOpenExportMenu)}
                className="brush-chip-mint inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
              >
                <span>Try It: Open Export Menu</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--mint-brush)]">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 05 · Self-Scout &amp; Audit Lab</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="dossier-card-crimson rounded-2xl p-4 text-xs">
                  <div className="inline-flex items-center gap-1.5 font-bold text-[#ff8f96]">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>C9 Self-Scout &amp; Refusal Gate</span>
                  </div>
                  <p className="mt-1 text-[var(--light-secondary)]">
                    Audit C9 GC (5Hz) vs VCT (1Hz), or test Summit (3g) hard refusal.
                  </p>
                </div>

                <div className="dossier-card-emerald rounded-2xl p-4 text-xs">
                  <div className="font-bold text-[var(--mint-brush)]">Audit Evidence ({totalFolds} Folds)</div>
                  <p className="mt-1 text-[var(--light-secondary)]">
                    Inspect Physics CV, Hygiene Ledger, Walk-Forward, and 5 Killed Hypotheses.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => runAction(onOpenSummitRefusal)}
                  className="brush-ribbon-crimson inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
                >
                  <span>Test Summit Refusal</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => runAction(onOpenAudit)}
                  className="brush-ribbon-dark inline-flex min-h-[42px] items-center gap-2 px-5 font-epic text-xs font-extrabold uppercase tracking-[0.1em]"
                >
                  <span>Open Audit Lab</span>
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
