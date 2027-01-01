/**
 * Barrierdrop Tactical Audio Engine:
 * - Lazy-loaded royalty-free VALORANT-style tactical soundtrack (/audio/barrierdrop-theme.mp3)
 * - Auto-arms on first user gesture after preloader so browsers never throw autoplay errors,
 *   while explicit mute via the BGM button always wins immediately.
 * - Pure Web Audio API tactile micro-SFX synthesizer (click, tab, lock, refused).
 */

type SfxKind = 'click' | 'tab' | 'lock' | 'refused';

const TARGET_BGM_VOLUME = 0.28;
const FADE_STEP_MS = 30;
const FADE_DURATION_MS = 480;

let sfxEnabled = false;
let userMutedExplicitly = false;
let audioCtx: AudioContext | null = null;
let bgmElement: HTMLAudioElement | null = null;
let fadeTimer: number | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function getBgm(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!bgmElement) {
    bgmElement = new Audio('/audio/barrierdrop-theme.mp3');
    bgmElement.loop = true;
    bgmElement.preload = 'none';
    bgmElement.volume = 0;
  }
  return bgmElement;
}

function clearFadeTimer(): void {
  if (fadeTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function fadeBgm(targetVolume: number, pauseOnZero: boolean): void {
  const el = getBgm();
  if (!el || typeof window === 'undefined') return;
  clearFadeTimer();

  const steps = Math.max(1, Math.round(FADE_DURATION_MS / FADE_STEP_MS));
  const startVolume = el.volume;
  const delta = (targetVolume - startVolume) / steps;
  let step = 0;

  fadeTimer = window.setInterval(() => {
    step += 1;
    const next = Math.max(0, Math.min(1, startVolume + delta * step));
    el.volume = next;
    if (step >= steps) {
      el.volume = targetVolume;
      clearFadeTimer();
      if (pauseOnZero && targetVolume === 0) {
        el.pause();
      }
    }
  }, FADE_STEP_MS);
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function startSoundtrack(opts?: { withLockChime?: boolean }): Promise<boolean> {
  const el = getBgm();
  if (!el) return Promise.resolve(false);
  el.volume = 0;
  const playPromise = el.play();
  if (!playPromise || typeof playPromise.then !== 'function') {
    sfxEnabled = true;
    if (opts?.withLockChime) playSfx('lock');
    fadeBgm(TARGET_BGM_VOLUME, false);
    return Promise.resolve(true);
  }
  return playPromise
    .then(() => {
      if (userMutedExplicitly) {
        el.pause();
        return false;
      }
      sfxEnabled = true;
      if (opts?.withLockChime) playSfx('lock');
      fadeBgm(TARGET_BGM_VOLUME, false);
      return true;
    })
    .catch(() => false);
}

/**
 * Attempts to start the soundtrack automatically once preloader finishes.
 * If the browser blocks ungestured autoplay, silently arms a one-shot listener
 * so the visitor's first click/tap anywhere immediately starts the soundtrack
 * unless they explicitly muted it first.
 */
export function armAutoSoundtrack(onStateChange: (enabled: boolean) => void): () => void {
  if (typeof window === 'undefined' || userMutedExplicitly || sfxEnabled) {
    return () => {};
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('keydown', onFirstGesture, true);
  };

  const onFirstGesture = (ev: Event) => {
    if (userMutedExplicitly || sfxEnabled) {
      cleanup();
      return;
    }
    const target = ev.target as HTMLElement | null;
    if (target?.closest('[data-bgm-toggle="true"]')) {
      // Let the BGM button's own click handler toggle explicitly without double-firing
      cleanup();
      return;
    }
    cleanup();
    void startSoundtrack({ withLockChime: false }).then((started) => {
      if (started) onStateChange(true);
    });
  };

  void startSoundtrack({ withLockChime: false }).then((started) => {
    if (started) {
      onStateChange(true);
      return;
    }
    if (!cleaned && !userMutedExplicitly && !sfxEnabled) {
      window.addEventListener('pointerdown', onFirstGesture, true);
      window.addEventListener('keydown', onFirstGesture, true);
    }
  });

  return cleanup;
}

export function toggleSfx(): boolean {
  const next = !sfxEnabled;
  sfxEnabled = next;
  const el = getBgm();

  if (next) {
    userMutedExplicitly = false;
    playSfx('lock');
    if (el) {
      el.volume = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (sfxEnabled) fadeBgm(TARGET_BGM_VOLUME, false);
          })
          .catch(() => {
            // Headless environment without audio device; keep micro-SFX state cleanly toggled
          });
      }
    }
  } else {
    userMutedExplicitly = true;
    if (el) {
      fadeBgm(0, true);
    }
  }

  return sfxEnabled;
}

export function playSfx(kind: SfxKind): void {
  if (!sfxEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (kind === 'click') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.055);
    return;
  }

  if (kind === 'tab') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain.gain.setValueAtTime(0.038, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.start(now);
    osc.stop(now + 0.08);
    return;
  }

  if (kind === 'lock') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(990, now + 0.045);
    gain.gain.setValueAtTime(0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.13);
    return;
  }

  // 'refused': damped low mechanical lock-out tone
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
  gain.gain.setValueAtTime(0.048, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.start(now);
  osc.stop(now + 0.17);
}
