/**
 * Verbatim port of js/audio.js with mobile-safe AudioContext unlock on first user gesture.
 * Pure Web Audio API synthesis (zero audio file assets). ZERO window.FL dependencies.
 */

interface AudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

let ctx: AudioContext | null = null;
let muted = false;
let unlockBound = false;

try {
  muted = typeof localStorage !== 'undefined' && localStorage.getItem('fl_mute') === '1';
} catch {
  muted = false;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as AudioWindow;
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function ensureCtx(): AudioContext | null {
  if (muted) return null;
  if (!ctx) {
    const AC = getAudioContextCtor();
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    try {
      void ctx.resume();
    } catch {
      // ignore autoplay policy errors until next gesture
    }
  }
  return ctx;
}

/**
 * Unlocks Web Audio on iOS Safari / Android Chrome after a user gesture.
 * Safe to call repeatedly or in non-browser environments.
 */
export function unlockAudio(): void {
  const ac = ensureCtx();
  if (!ac) return;
  if (ac.state === 'suspended') {
    try {
      void ac.resume();
    } catch {
      // ignore
    }
  }
}

/**
 * Registers one-time passive listeners to unlock AudioContext on the first tap/click/key.
 */
export function bindMobileAudioUnlock(): () => void {
  if (typeof window === 'undefined' || unlockBound) return () => {};
  unlockBound = true;
  const onGesture = () => {
    unlockAudio();
    window.removeEventListener('pointerdown', onGesture);
    window.removeEventListener('touchstart', onGesture);
    window.removeEventListener('keydown', onGesture);
    unlockBound = false;
  };
  window.addEventListener('pointerdown', onGesture, { passive: true, once: true });
  window.addEventListener('touchstart', onGesture, { passive: true, once: true });
  window.addEventListener('keydown', onGesture, { passive: true, once: true });
  return () => {
    window.removeEventListener('pointerdown', onGesture);
    window.removeEventListener('touchstart', onGesture);
    window.removeEventListener('keydown', onGesture);
    unlockBound = false;
  };
}

function tone(
  freq: number,
  startOffset = 0,
  dur = 0.1,
  gainVal = 0.06,
  type: OscillatorType = 'sine',
): void {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime + startOffset;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // ignore Web Audio scheduling failures
  }
}

/** Pleasant two-tone cabin PA boarding chime (D5 -> A4) */
export function playChime(): void {
  if (muted) return;
  tone(587.33, 0, 0.32, 0.055, 'sine');
  tone(440.00, 0.19, 0.42, 0.050, 'sine');
}

/** Crisp subtle cockpit click / airport snap */
export function playSnap(): void {
  if (muted) return;
  tone(740, 0, 0.055, 0.032, 'triangle');
}

/** Gentle operational alert double-tone */
export function playAlert(): void {
  if (muted) return;
  tone(392.00, 0, 0.18, 0.055, 'triangle');
  tone(349.23, 0.18, 0.24, 0.055, 'triangle');
}

/** Warm ascending chord for CEO milestone unlocks */
export function playMilestone(): void {
  if (muted) return;
  tone(523.25, 0.00, 0.35, 0.05, 'sine');
  tone(659.25, 0.11, 0.38, 0.05, 'sine');
  tone(783.99, 0.22, 0.55, 0.055, 'sine');
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): boolean {
  muted = !!value;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('fl_mute', muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  return muted;
}

export function toggleMute(): boolean {
  return setMuted(!muted);
}

export const SoundEngine = {
  unlockAudio,
  bindMobileAudioUnlock,
  playChime,
  playSnap,
  playAlert,
  playMilestone,
  isMuted,
  setMuted,
  toggleMute,
} as const;
