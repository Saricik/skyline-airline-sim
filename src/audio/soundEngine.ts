/**
 * Phase 3.6: Procedural Web Audio Sound Engine & Optional Ambience Channel.
 * Pure Web Audio API synthesis (zero audio file assets, mobile-safe AudioContext unlock).
 * Provides classic PA chime, snap, alert, milestone, split-flap FIDS flip, OEM delivery chord,
 * crisis alert chime, and opt-in (default OFF) subtle terminal/cockpit ambience with
 * independent `sfxVolume` and `ambienceVolume` controls. ZERO window.FL dependencies.
 */

interface AudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

let ctx: AudioContext | null = null;
let muted = false;
let sfxVolume = 0.8;
let ambienceVolume = 0.25;
let ambienceEnabled = false;
let ambienceNode: AudioBufferSourceNode | null = null;
let ambienceGain: GainNode | null = null;
let unlockBound = false;

try {
  if (typeof localStorage !== 'undefined') {
    muted = localStorage.getItem('fl_mute') === '1';
    const sv = Number(localStorage.getItem('fl_sfx_vol'));
    if (Number.isFinite(sv) && sv >= 0 && sv <= 1) sfxVolume = sv;
    const av = Number(localStorage.getItem('fl_amb_vol'));
    if (Number.isFinite(av) && av >= 0 && av <= 1) ambienceVolume = av;
    ambienceEnabled = localStorage.getItem('fl_amb_on') === '1';
  }
} catch {
  // ignore storage errors
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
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

function updateAmbienceGain(): void {
  if (!ambienceGain || !ctx) return;
  const target = muted || !ambienceEnabled ? 0.0001 : Math.max(0.0001, ambienceVolume * 0.08);
  try {
    ambienceGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
  } catch {
    // ignore
  }
}

function startAmbienceGraph(): void {
  if (ambienceNode || !ambienceEnabled || muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const sampleRate = ac.sampleRate || 44100;
    const length = sampleRate * 3;
    const buffer = ac.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish cabin/terminal air-conditioning murmur
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 2.2;
    }
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = ac.createGain();
    gain.gain.value = 0.0001;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    source.start();

    ambienceNode = source;
    ambienceGain = gain;
    updateAmbienceGain();
  } catch {
    ambienceNode = null;
    ambienceGain = null;
  }
}

function stopAmbienceGraph(): void {
  if (ambienceNode) {
    try {
      ambienceNode.stop();
      ambienceNode.disconnect();
    } catch {
      // ignore
    }
    ambienceNode = null;
  }
  if (ambienceGain) {
    try {
      ambienceGain.disconnect();
    } catch {
      // ignore
    }
    ambienceGain = null;
  }
}

/**
 * Unlocks Web Audio on iOS Safari / Android Chrome after a user gesture.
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
  if (ambienceEnabled && !muted) startAmbienceGraph();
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
  if (sfxVolume <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const scaled = Math.max(0.0002, gainVal * sfxVolume);
    const now = ac.currentTime + startOffset;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(scaled, now + 0.015);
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

/** Subtle mechanical split-flap FIDS board flip ticks */
export function playFidsFlip(flips = 3): void {
  if (muted) return;
  const n = Math.max(1, Math.min(8, Math.floor(flips)));
  for (let i = 0; i < n; i++) {
    tone(1180 - i * 40, i * 0.038, 0.024, 0.022, 'square');
  }
}

/** Warm celebratory OEM aircraft delivery triad */
export function playDeliveryChord(): void {
  if (muted) return;
  tone(440.00, 0.00, 0.42, 0.048, 'sine');
  tone(554.37, 0.09, 0.46, 0.048, 'sine');
  tone(659.25, 0.18, 0.54, 0.052, 'sine');
  tone(880.00, 0.28, 0.68, 0.045, 'triangle');
}

/** Distinct urgent-yet-calm executive crisis alert chime */
export function playCrisisChime(): void {
  if (muted) return;
  tone(523.25, 0.00, 0.16, 0.055, 'triangle');
  tone(392.00, 0.14, 0.22, 0.055, 'triangle');
  tone(329.63, 0.30, 0.32, 0.052, 'sine');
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
  if (muted) {
    stopAmbienceGraph();
  } else if (ambienceEnabled) {
    startAmbienceGraph();
  }
  return muted;
}

export function toggleMute(): boolean {
  return setMuted(!muted);
}

export function getSfxVolume(): number {
  return sfxVolume;
}

export function setSfxVolume(vol: number): number {
  sfxVolume = clamp01(vol);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('fl_sfx_vol', String(sfxVolume));
  } catch {
    // ignore
  }
  return sfxVolume;
}

export function getAmbienceVolume(): number {
  return ambienceVolume;
}

export function setAmbienceVolume(vol: number): number {
  ambienceVolume = clamp01(vol);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('fl_amb_vol', String(ambienceVolume));
  } catch {
    // ignore
  }
  updateAmbienceGain();
  return ambienceVolume;
}

export function isAmbienceEnabled(): boolean {
  return ambienceEnabled;
}

export function setAmbienceEnabled(enabled: boolean): boolean {
  ambienceEnabled = !!enabled;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('fl_amb_on', ambienceEnabled ? '1' : '0');
  } catch {
    // ignore
  }
  if (ambienceEnabled && !muted) {
    startAmbienceGraph();
  } else {
    stopAmbienceGraph();
  }
  return ambienceEnabled;
}

export const SoundEngine = {
  unlockAudio,
  bindMobileAudioUnlock,
  playChime,
  playSnap,
  playAlert,
  playMilestone,
  playFidsFlip,
  playDeliveryChord,
  playCrisisChime,
  isMuted,
  setMuted,
  toggleMute,
  getSfxVolume,
  setSfxVolume,
  getAmbienceVolume,
  setAmbienceVolume,
  isAmbienceEnabled,
  setAmbienceEnabled,
} as const;
