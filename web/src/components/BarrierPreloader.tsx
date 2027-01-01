import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Volume2 } from 'lucide-react';
import type { CadMapData } from '../types/schema';
import { BarrierdropCrest } from './BarrierdropCrest';

interface BarrierPreloaderProps {
  dataReady: boolean;
  cad: CadMapData | null;
  onComplete: (triggeredByClick: boolean) => void;
}

const BAR_SEGMENTS = Array.from({ length: 24 }, (_, idx) => idx);
const MIN_SHOW_MS = 2900;

/**
 * High-Impact Minimal VALORANT Buy-Phase Breach Preloader (v4.4):
 * - Zero text clutter: architectural corner brackets, bold arena shutters, crisp 60cm Haven CAD + buy-phase barriers
 * - High-contrast monumental counter (00 -> 100), sharper dual counter-rotating radar reticles, glowing crest
 * - Punchy horizontal Buy-Phase laser seam + bold glowing 24-block progress gauge + centered Drop Barrier CTA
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
      scaleY: 4,
      opacity: 1,
      duration: 0.14,
      ease: 'power2.out',
    });

    // Beat 2: Center reticle punches forward & HUD frame dissolves cleanly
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

  const paddedPct = String(pct).padStart(2, '0');
  const activeBlocks = Math.round((pct / 100) * BAR_SEGMENTS.length);
  const phaseLabel = pct >= 96 ? 'READY' : 'BUY PHASE';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Barrierdrop VALORANT telemetry"
      className="no-print fixed inset-0 z-50 overflow-hidden select-none"
    >
      {/* TOP TACTICAL SHUTTER WITH HIGH-CONTRAST ARENA PLATE */}
      <div
        ref={topShutterRef}
        className="preloader-shutter-top absolute inset-x-0 top-0 h-1/2 overflow-hidden border-b-2 border-[var(--mint-brush)]/70"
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
        className="preloader-shutter-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden border-t-2 border-[var(--signal-crimson)]/55"
      >
        <img
          src="/art/hero-world-bg.webp"
          alt=""
          aria-hidden="true"
          className="preloader-arena-plate absolute inset-x-0 bottom-0 h-[200%] w-full object-cover object-center"
        />
        <div className="preloader-scan-vignette absolute inset-0" aria-hidden="true" />
      </div>

      {/* CRISP LIVE 60CM HAVEN CAD WIREFRAME & BUY-PHASE BARRIERS */}
      {cad && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center p-6 opacity-75 sm:p-10"
        >
          <svg
            viewBox={cad.viewbox}
            className="h-full max-h-[800px] w-full max-w-[800px]"
          >
            {cad.floor_paths.map((d, idx) => (
              <path key={`pf-${idx}`} d={d} className="preloader-cad-path" />
            ))}
            {cad.site_hulls.map((sh) => (
              <path key={`ps-${sh.id}`} d={sh.d} className="preloader-cad-site" />
            ))}
            {cad.barrier_paths.map((d, idx) => (
              <path key={`pb-${idx}`} d={d} className="preloader-cad-barrier" />
            ))}
          </svg>
        </div>
      )}

      {/* HIGH-LUMINANCE HORIZONTAL BUY-PHASE ENERGY BARRIER LASER SEAM */}
      <div
        ref={laserSeamRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[3px] -translate-y-1/2 overflow-hidden"
      >
        <div className="preloader-laser-beam h-full w-full" />
        <div className="preloader-laser-flare absolute inset-y-0 left-0 w-1/3" />
      </div>

      {/* ARCHITECTURAL 4-CORNER FRAME + CENTERED DROP BARRIER CTA (ZERO TEXT CLUTTER) */}
      <div
        ref={hudFrameRef}
        className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-5 sm:p-8"
      >
        <div className="flex items-start justify-between">
          <span
            aria-hidden="true"
            className="h-6 w-6 border-l-2 border-t-2 border-[var(--mint-brush)]/75"
          />
          <span
            aria-hidden="true"
            className="h-6 w-6 border-r-2 border-t-2 border-[var(--mint-brush)]/75"
          />
        </div>

        <div className="flex items-end justify-between">
          <span
            aria-hidden="true"
            className="h-6 w-6 border-b-2 border-l-2 border-[var(--mint-brush)]/65"
          />

          {!exiting && (
            <button
              type="button"
              disabled={!dataReady}
              onClick={() => triggerExit(true)}
              className="pointer-events-auto brush-cta-mint inline-flex min-h-[44px] shrink-0 items-center gap-2.5 px-7 font-epic text-xs font-extrabold uppercase tracking-[0.14em] disabled:opacity-45"
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{dataReady ? 'Drop Barrier · Sound On' : 'Loading...'}</span>
            </button>
          )}

          <span
            aria-hidden="true"
            className="h-6 w-6 border-b-2 border-r-2 border-[var(--signal-crimson)]/70"
          />
        </div>
      </div>

      {/* CENTERPIECE: SHARP RADAR CREST + LASER HORIZON + BARRIERDROP + BOLD GLOWING GAUGE */}
      <div
        ref={centerStageRef}
        className="pointer-events-none relative z-15 flex h-full w-full flex-col items-center justify-center px-5 pb-10 text-center"
      >
        {/* High-Contrast Dual Counter-Rotating Tactical Radar SVG + Glowing BarrierdropCrest */}
        <div className="relative flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
          <svg
            viewBox="0 0 240 240"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            {/* Outer clockwise tactical compass ring */}
            <g className="preloader-ring-cw">
              <circle
                cx="120"
                cy="120"
                r="108"
                fill="none"
                stroke="rgba(114, 212, 180, 0.56)"
                strokeWidth="2.4"
                strokeDasharray="14 8"
              />
              <path
                d="M120 2 V20 M120 220 V238 M2 120 H20 M220 120 H238"
                stroke="rgba(114, 212, 180, 1)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>

            {/* Inner counter-clockwise sharp emerald & crimson arcs */}
            <g className="preloader-ring-ccw">
              <circle
                cx="120"
                cy="120"
                r="84"
                fill="none"
                stroke="rgba(114, 212, 180, 0.92)"
                strokeWidth="3.2"
                strokeDasharray="72 42 32 42"
              />
              <circle
                cx="120"
                cy="120"
                r="73"
                fill="none"
                stroke="rgba(232, 75, 84, 0.9)"
                strokeWidth="2.6"
                strokeDasharray="38 74"
              />
            </g>

            {/* Bold corner targeting sights */}
            <path
              d="M32 56 V32 H56 M184 32 H208 V56 M208 184 V208 H184 M56 208 H32 V184"
              fill="none"
              stroke="rgba(243, 240, 232, 0.78)"
              strokeWidth="2.6"
            />
          </svg>

          <div className="preloader-crest-ring relative z-10 flex h-28 w-28 items-center justify-center rounded-full border-2 border-[var(--mint-brush)] bg-[var(--obsidian-deep)] sm:h-32 sm:w-32">
            <BarrierdropCrest className="h-16 w-16 sm:h-20 sm:w-20" />
          </div>
        </div>

        {/* Bold Authoritative Brand Wordmark */}
        <div className="preloader-wordmark relative z-10 mt-7 font-epic text-4xl font-extrabold uppercase tracking-[0.22em] text-[var(--light-text)] sm:text-6xl">
          Barrierdrop
        </div>

        {/* Clean Single-Row Status + Tall Glowing 24-Block Tactical Gauge */}
        <div className="relative z-10 mt-5 w-full max-w-md px-2">
          <div className="mb-2.5 flex items-baseline justify-between font-mono-num uppercase">
            <span className="inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.2em] text-[var(--mint-brush)]">
              <span className="h-2 w-2 rounded-full bg-[var(--mint-brush)] shadow-[0_0_10px_var(--mint-brush)]" />
              <span>{phaseLabel}</span>
            </span>
            <span className="text-base font-extrabold tracking-[0.1em] text-[var(--light-text)] sm:text-lg">
              {paddedPct}%
            </span>
          </div>

          <svg
            viewBox="0 0 240 12"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="preloader-bar-svg h-3.5 w-full"
          >
            {BAR_SEGMENTS.map((idx) => {
              const filled = idx < activeBlocks;
              const isHotTail = idx >= 20;
              return (
                <rect
                  key={idx}
                  x={idx * 10 + 0.8}
                  y={1}
                  width={8}
                  height={10}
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
        </div>
      </div>
    </div>
  );
}

