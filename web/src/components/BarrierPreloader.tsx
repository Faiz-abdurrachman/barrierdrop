import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Volume2 } from 'lucide-react';
import type { CadMapData } from '../types/schema';
import { BarrierdropCrest } from './BarrierdropCrest';

interface BarrierPreloaderProps {
  dataReady: boolean;
  cad: CadMapData | null;
  onComplete: (triggeredByClick: boolean) => void;
}

const SYNC_STAGES = [
  { at: 0, code: 'PHASE 01', text: 'SYNCING 1,983 OFFICIAL PRO GAMES' },
  { at: 26, code: 'PHASE 02', text: 'TRACING 13 ORIGINAL 60CM BLUEPRINTS' },
  { at: 58, code: 'PHASE 03', text: 'LOCKING 717-FOLD CHRONOLOGICAL PRIORS' },
  { at: 88, code: 'BARRIER DROP', text: 'WAR-TABLE ARMED · ENTERING ARENA' },
] as const;

const LOCK_CHECKS = [
  { at: 18, label: '1,983 GAMES' },
  { at: 44, label: '13 60CM MAPS' },
  { at: 72, label: '717 FOLDS' },
  { at: 92, label: '0 RAW LEAK' },
] as const;

const BAR_SEGMENTS = Array.from({ length: 24 }, (_, idx) => idx);
const MIN_SHOW_MS = 2900;

/**
 * AAA VALORANT Buy-Phase Breach Preloader:
 * - Full-bleed atmospheric arena plate + live 60cm Haven CAD wireframe ghost
 * - Giant monumental background counter (00 -> 100) + dual counter-rotating SVG radar reticles
 * - Glowing emerald Buy-Phase energy barrier laser seam + 4 locking telemetry pills
 * - Multi-beat GSAP curtain breach split on completion (~3.4s total, 100% zero inline styles).
 */
export function BarrierPreloader({ dataReady, cad, onComplete }: BarrierPreloaderProps) {
  const [pct, setPct] = useState(0);
  const [exiting, setExiting] = useState(false);

  const topShutterRef = useRef<HTMLDivElement | null>(null);
  const bottomShutterRef = useRef<HTMLDivElement | null>(null);
  const laserSeamRef = useRef<HTMLDivElement | null>(null);
  const hudFrameRef = useRef<HTMLDivElement | null>(null);
  const centerStageRef = useRef<HTMLDivElement | null>(null);

  const dataReadyRef = useRef(dataReady);
  const completedRef = useRef(false);
  const triggeredByClickRef = useRef(false);

  dataReadyRef.current = dataReady;

  const triggerExit = (fromUserClick: boolean) => {
    if (completedRef.current) return;
    completedRef.current = true;
    triggeredByClickRef.current = fromUserClick;
    setPct(100);
    setExiting(true);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      reducedMotion ||
      !topShutterRef.current ||
      !bottomShutterRef.current ||
      !centerStageRef.current ||
      !hudFrameRef.current ||
      !laserSeamRef.current
    ) {
      onComplete(fromUserClick);
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete(triggeredByClickRef.current);
      },
    });

    // Beat 1: Buy-Phase barrier seam flares bright emerald-white
    void tl.to(laserSeamRef.current, {
      scaleY: 3.4,
      opacity: 1,
      duration: 0.14,
      ease: 'power2.out',
    });

    // Beat 2: Center reticle punches forward & HUD dissolves cleanly
    void tl.to(
      centerStageRef.current,
      {
        scale: 1.12,
        opacity: 0,
        duration: 0.24,
        ease: 'power3.in',
      },
      '-=0.05',
    );
    void tl.to(
      [hudFrameRef.current, laserSeamRef.current],
      {
        opacity: 0,
        duration: 0.18,
        ease: 'power2.in',
      },
      '<',
    );

    // Beat 3: Top & Bottom heavy tactical shutters shear apart cleanly
    void tl.to(
      topShutterRef.current,
      {
        yPercent: -104,
        duration: 0.56,
        ease: 'power4.inOut',
      },
      '-=0.08',
    );
    void tl.to(
      bottomShutterRef.current,
      {
        yPercent: 104,
        duration: 0.56,
        ease: 'power4.inOut',
      },
      '<',
    );
  };

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const totalMs = reducedMotion ? 320 : MIN_SHOW_MS;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - startTime;
      const rawRatio = Math.min(1, elapsed / totalMs);
      // Staged tactical acceleration curve (crisp start, brief telemetry hold, snappy punch to 100%)
      const eased = 1 - Math.pow(1 - rawRatio, 2.35);
      const maxAllowed = dataReadyRef.current ? 100 : 94;
      const nextPct = Math.min(maxAllowed, Math.round(eased * 100));
      setPct(nextPct);

      if (rawRatio >= 1 && dataReadyRef.current) {
        triggerExit(false);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentStage =
    [...SYNC_STAGES].reverse().find((s) => pct >= s.at) ?? SYNC_STAGES[0];
  const countdownText =
    pct >= 96 ? 'DROP' : pct >= 66 ? '0:01' : pct >= 33 ? '0:02' : '0:03';
  const paddedPct = String(pct).padStart(2, '0');
  const activeBlocks = Math.round((pct / 100) * BAR_SEGMENTS.length);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Barrierdrop VALORANT telemetry"
      className="no-print fixed inset-0 z-50 overflow-hidden select-none"
    >
      {/* TOP TACTICAL SHUTTER WITH ATMOSPHERIC ARENA PLATE */}
      <div
        ref={topShutterRef}
        className="preloader-shutter-top absolute inset-x-0 top-0 h-1/2 overflow-hidden border-b border-[var(--mint-brush)]/45"
      >
        <img
          src="/art/hero-world-bg.webp"
          alt=""
          aria-hidden="true"
          className="preloader-arena-plate absolute inset-x-0 top-0 h-[200%] w-full object-cover object-center"
        />
        <div className="preloader-scan-vignette absolute inset-0" aria-hidden="true" />
      </div>

      {/* BOTTOM TACTICAL SHUTTER WITH MATCHED ARENA PLATE */}
      <div
        ref={bottomShutterRef}
        className="preloader-shutter-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden border-t border-[var(--signal-crimson)]/35"
      >
        <img
          src="/art/hero-world-bg.webp"
          alt=""
          aria-hidden="true"
          className="preloader-arena-plate absolute inset-x-0 bottom-0 h-[200%] w-full object-cover object-center"
        />
        <div className="preloader-scan-vignette absolute inset-0" aria-hidden="true" />
      </div>

      {/* LIVE 60CM HAVEN CAD WIREFRAME BLUEPRINT GHOST */}
      {cad && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center p-8 opacity-45"
        >
          <svg
            viewBox={cad.viewbox}
            className="h-full max-h-[760px] w-full max-w-[760px]"
          >
            {cad.floor_paths.map((d, idx) => (
              <path key={`pf-${idx}`} d={d} className="preloader-cad-path" />
            ))}
            {cad.site_hulls.map((sh) => (
              <path key={`ps-${sh.id}`} d={sh.d} className="preloader-cad-site" />
            ))}
          </svg>
        </div>
      )}

      {/* HORIZONTAL BUY-PHASE ENERGY BARRIER LASER SEAM */}
      <div
        ref={laserSeamRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[2px] -translate-y-1/2 overflow-hidden"
      >
        <div className="preloader-laser-beam h-full w-full" />
        <div className="preloader-laser-flare absolute inset-y-0 left-0 w-1/3" />
      </div>

      {/* 4-CORNER VALORANT BROADCAST TELEMETRY HUD FRAME */}
      <div
        ref={hudFrameRef}
        className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-7"
      >
        {/* Top HUD Rail */}
        <div className="flex items-start justify-between gap-4 font-mono-num text-[10px] uppercase tracking-[0.16em]">
          <div className="flex items-center gap-2.5 text-[var(--light-secondary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--mint-brush)] shadow-[0_0_10px_var(--mint-brush)]" />
            <div>
              <div className="font-bold text-[var(--light-text)]">BARRIERDROP // PROTOCOL 2026</div>
              <div className="mt-0.5 text-[var(--light-muted)]">GRID VDP · 5HZ &amp; 1HZ TELEMETRY</div>
            </div>
          </div>

          <div className="text-right">
            <div className="font-bold text-[var(--mint-brush)]">BUY PHASE // {countdownText}</div>
            <div className="mt-0.5 hidden text-[var(--light-muted)] sm:block">
              HAVEN 60CM CAD · ZERO RIOT PNGS
            </div>
          </div>
        </div>

        {/* Bottom HUD Rail: 4 Locking Telemetry Chips + Interactive Sound Breach Button */}
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
            {LOCK_CHECKS.map((chk) => {
              const locked = pct >= chk.at;
              return (
                <span
                  key={chk.label}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-num text-[10px] font-bold tracking-[0.1em] transition-colors duration-200 ${
                    locked
                      ? 'border-[var(--mint-brush)]/55 bg-[var(--mint-brush)]/14 text-[var(--mint-brush)]'
                      : 'border-[var(--border-dark)] bg-[var(--obsidian-deep)]/80 text-[var(--light-muted)]'
                  }`}
                >
                  {locked ? (
                    <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--light-muted)]/50" aria-hidden="true" />
                  )}
                  <span>{chk.label}</span>
                </span>
              );
            })}
          </div>

          {!exiting && (
            <button
              type="button"
              disabled={!dataReady}
              onClick={() => triggerExit(true)}
              className="pointer-events-auto brush-chip-mint inline-flex min-h-[42px] shrink-0 items-center gap-2 px-5 font-epic text-[11px] font-extrabold uppercase tracking-[0.1em] disabled:opacity-45"
            >
              <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{dataReady ? 'Drop Barrier · Sound On' : 'Syncing Telemetry...'}</span>
            </button>
          )}
        </div>
      </div>

      {/* CENTERPIECE: MONUMENTAL COUNTER + DUAL ROTATING RADAR CREST + 24-BLOCK GAUGE */}
      <div
        ref={centerStageRef}
        className="pointer-events-none relative z-15 flex h-full w-full flex-col items-center justify-center px-5 text-center"
      >
        {/* Giant Ghosted Stroked Percentage Numeral */}
        <div
          aria-hidden="true"
          className="preloader-monumental-num absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          {paddedPct}
        </div>

        {/* Dual Counter-Rotating Tactical Radar SVG + Glowing BarrierdropCrest */}
        <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
          <svg
            viewBox="0 0 240 240"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            {/* Outer clockwise dashed compass ring */}
            <g className="preloader-ring-cw">
              <circle
                cx="120"
                cy="120"
                r="108"
                fill="none"
                stroke="rgba(114, 212, 180, 0.28)"
                strokeWidth="1.5"
                strokeDasharray="10 8"
              />
              <path
                d="M120 4 V18 M120 222 V236 M4 120 H18 M222 120 H236"
                stroke="rgba(114, 212, 180, 0.72)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* Inner counter-clockwise emerald & crimson tactical arcs */}
            <g className="preloader-ring-ccw">
              <circle
                cx="120"
                cy="120"
                r="82"
                fill="none"
                stroke="rgba(114, 212, 180, 0.55)"
                strokeWidth="2"
                strokeDasharray="68 46 28 46"
              />
              <circle
                cx="120"
                cy="120"
                r="72"
                fill="none"
                stroke="rgba(201, 42, 50, 0.52)"
                strokeWidth="1.5"
                strokeDasharray="34 78"
              />
            </g>

            {/* Corner targeting brackets */}
            <path
              d="M36 56 V36 H56 M184 36 H204 V56 M204 184 V204 H184 M56 204 H36 V184"
              fill="none"
              stroke="rgba(243, 240, 232, 0.28)"
              strokeWidth="1.5"
            />
          </svg>

          <div className="preloader-crest-ring relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-[var(--mint-brush)]/55 bg-[var(--obsidian-deep)]/95 sm:h-28 sm:w-28">
            <BarrierdropCrest className="h-14 w-14 sm:h-16 sm:w-16" />
          </div>
        </div>

        {/* Brand Wordmark & Phase Callout */}
        <div className="relative z-10 mt-5">
          <div className="wordmark-engraved font-epic text-3xl font-extrabold uppercase tracking-[0.2em] text-[var(--light-text)] sm:text-5xl">
            Barrierdrop
          </div>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[var(--mint-brush)]/30 bg-[var(--obsidian-deep)]/90 px-3.5 py-1 font-mono-num text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--mint-brush)] sm:text-[11px]">
            <span>{currentStage.code}</span>
            <span className="opacity-45">·</span>
            <span className="text-[var(--light-text)]">{paddedPct}%</span>
          </div>
        </div>

        {/* 24-Block Pure-SVG Segmented Tactical Load Gauge */}
        <div className="relative z-10 mt-5 w-full max-w-md px-2">
          <svg
            viewBox="0 0 240 10"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-2.5 w-full"
          >
            {BAR_SEGMENTS.map((idx) => {
              const filled = idx < activeBlocks;
              const isHotTail = idx >= 20;
              return (
                <rect
                  key={idx}
                  x={idx * 10 + 1}
                  y={1}
                  width={7.6}
                  height={8}
                  rx={1.5}
                  className={
                    filled
                      ? isHotTail
                        ? 'preloader-bar-fill-hot'
                        : 'preloader-bar-fill'
                      : 'preloader-bar-track'
                  }
                />
              );
            })}
          </svg>

          <div className="mt-2.5 min-h-[18px] font-mono-num text-[11px] font-semibold tracking-[0.14em] text-[var(--light-secondary)]">
            {currentStage.text}
          </div>
        </div>
      </div>
    </div>
  );
}
