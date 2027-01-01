import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BarrierdropCrest } from './BarrierdropCrest';

interface BarrierPreloaderProps {
  dataReady: boolean;
  onComplete: (triggeredByClick: boolean) => void;
}

const SYNC_STAGES = [
  { at: 0, code: '01 / 04', text: 'SYNCING 1,983 OFFICIAL PRO GAMES' },
  { at: 28, code: '02 / 04', text: 'BUILDING 13 ORIGINAL 60CM MAPS' },
  { at: 60, code: '03 / 04', text: 'CALIBRATING 717-FOLD PRIORS' },
  { at: 90, code: '04 / 04', text: 'BUY-PHASE BARRIER READY' },
] as const;

const MIN_SHOW_MS = 2650;

/**
 * Cinematic Buy-Phase Barrier Preloader (~2.7s telemetry sync + 0.55s GSAP curtain split).
 * Uses pure SVG progress geometry (zero inline styles -> 100% style-src-attr 'none' compliant).
 */
export function BarrierPreloader({ dataReady, onComplete }: BarrierPreloaderProps) {
  const [pct, setPct] = useState(0);
  const [exiting, setExiting] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const topShutterRef = useRef<HTMLDivElement | null>(null);
  const bottomShutterRef = useRef<HTMLDivElement | null>(null);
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

    if (reducedMotion || !topShutterRef.current || !bottomShutterRef.current || !centerStageRef.current) {
      onComplete(fromUserClick);
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete(triggeredByClickRef.current);
      },
    });
    void tl.to(centerStageRef.current, {
      opacity: 0,
      scale: 0.94,
      duration: 0.22,
      ease: 'power2.in',
    });
    void tl.to(
      topShutterRef.current,
      {
        yPercent: -102,
        duration: 0.54,
        ease: 'power4.inOut',
      },
      '-=0.06',
    );
    void tl.to(
      bottomShutterRef.current,
      {
        yPercent: 102,
        duration: 0.54,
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
      // Smooth ease-out curve that holds at 94% if real JSON fetches are still in flight
      const eased = 1 - Math.pow(1 - rawRatio, 2.2);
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

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading Barrierdrop VALORANT telemetry"
      className="no-print fixed inset-0 z-50 overflow-hidden"
    >
      {/* Top Tactical Curtain Shutter */}
      <div
        ref={topShutterRef}
        className="preloader-shutter-top absolute inset-x-0 top-0 h-1/2 border-b border-[var(--mint-brush)]/40"
      />

      {/* Bottom Tactical Curtain Shutter */}
      <div
        ref={bottomShutterRef}
        className="preloader-shutter-bottom absolute inset-x-0 bottom-0 h-1/2 border-t border-[var(--mint-brush)]/40"
      />

      {/* Centered Buy-Phase Barrier Telemetry Lockup */}
      <div
        ref={centerStageRef}
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center"
      >
        <div className="preloader-crest-ring flex h-24 w-24 items-center justify-center rounded-full border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)]/90 shadow-2xl">
          <BarrierdropCrest className="h-14 w-14" />
        </div>

        <div className="mt-6 font-epic text-3xl font-extrabold uppercase tracking-[0.18em] text-[var(--light-text)] sm:text-4xl">
          Barrierdrop
        </div>
        <div className="mt-1.5 font-mono-num text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--mint-brush)]">
          VALORANT Match Prep · GRID 5Hz / 1Hz
        </div>

        {/* Pure-SVG Buy-Phase Barrier Laser Progress Bar (Zero Inline Styles) */}
        <div className="mt-8 w-full max-w-sm">
          <div className="mb-2 flex items-center justify-between font-mono-num text-[11px]">
            <span className="font-bold text-[var(--light-secondary)]">{currentStage.code}</span>
            <span className="font-extrabold text-[var(--mint-brush)]">
              {String(pct).padStart(2, '0')}%
            </span>
          </div>

          <svg
            viewBox="0 0 100 3"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-1.5 w-full overflow-hidden rounded-full"
          >
            <rect x="0" y="0" width="100" height="3" className="preloader-bar-track" />
            <rect x="0" y="0" width={Math.max(2, pct)} height="3" className="preloader-bar-fill" />
          </svg>

          <div className="mt-3 min-h-[18px] font-mono-num text-[11px] font-semibold tracking-[0.12em] text-[var(--light-muted)]">
            {currentStage.text}
          </div>
        </div>

        {/* Discreet Skip / Enter with Sound action */}
        {!exiting && (
          <button
            type="button"
            disabled={!dataReady}
            onClick={() => triggerExit(true)}
            className="mt-9 inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[var(--border-dark-strong)] bg-[var(--obsidian-deep)]/80 px-4 font-mono-num text-[11px] font-semibold text-[var(--light-secondary)] transition-colors hover:border-[var(--mint-brush)] hover:text-[var(--mint-brush)] disabled:opacity-40"
          >
            <span>{dataReady ? 'Drop Barrier & Enable Sound' : 'Downloading Telemetry...'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
