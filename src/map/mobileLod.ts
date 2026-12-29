/**
 * Mobile Auto-LOD detector, On-Demand Idle Sleep controller,
 * and WebGL context loss/restore recovery helpers.
 */

export type LodMode = 'auto' | 'low' | 'balanced' | 'ultra';
export type ResolvedLodTier = 'low' | 'balanced' | 'ultra';

export interface LodProfile {
  tier: ResolvedLodTier;
  maxDpr: number;
  arcSegments: number;
  maxAmbientRivalPlanes: number;
  showTerminator: boolean;
  showCityLights: boolean;
  showAirportLabelsAtLowZoom: boolean;
  rivalLineWidth: number;
  enableAntialias: boolean;
}

export const LOD_PROFILES: Record<ResolvedLodTier, LodProfile> = {
  low: {
    tier: 'low',
    maxDpr: 1.5,
    arcSegments: 24,
    maxAmbientRivalPlanes: 250,
    showTerminator: false,
    showCityLights: false,
    showAirportLabelsAtLowZoom: false,
    rivalLineWidth: 0.75,
    enableAntialias: false,
  },
  balanced: {
    tier: 'balanced',
    maxDpr: 2.0,
    arcSegments: 40,
    maxAmbientRivalPlanes: 800,
    showTerminator: true,
    showCityLights: false,
    showAirportLabelsAtLowZoom: false,
    rivalLineWidth: 0.85,
    enableAntialias: true,
  },
  ultra: {
    tier: 'ultra',
    maxDpr: 2.0,
    arcSegments: 64,
    maxAmbientRivalPlanes: 2000,
    showTerminator: true,
    showCityLights: true,
    showAirportLabelsAtLowZoom: true,
    rivalLineWidth: 1.0,
    enableAntialias: true,
  },
};

export function detectHardwareLodTier(): ResolvedLodTier {
  if (typeof window === 'undefined') return 'balanced';

  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const narrowViewport = window.innerWidth <= 768;
  const deviceMemory =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory)
      : undefined;
  const hwConcurrency =
    typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;

  if (
    (deviceMemory !== undefined && Number.isFinite(deviceMemory) && deviceMemory < 4) ||
    (coarsePointer && narrowViewport && hwConcurrency <= 4)
  ) {
    return 'low';
  }
  if (coarsePointer || narrowViewport) {
    return 'balanced';
  }
  if (hwConcurrency >= 8 && (deviceMemory === undefined || deviceMemory >= 8)) {
    return 'ultra';
  }
  return 'balanced';
}

export function resolveLodProfile(mode: LodMode = 'auto'): LodProfile {
  const tier = mode === 'auto' ? detectHardwareLodTier() : mode;
  return LOD_PROFILES[tier];
}

export function clampDevicePixelRatio(profile: LodProfile): number {
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.max(1, Math.min(profile.maxDpr, raw));
}

export interface IdleSleepState {
  paused: boolean;
  cameraAnimating: boolean;
  dirty: boolean;
}

/**
 * On-Demand Idle Sleep Controller:
 * Stops continuous animation ticks whenever `paused && !cameraAnimating`
 * so idle phones/laptops drop close to 0% GPU/battery drain.
 */
export class IdleSleepController {
  private paused = true;
  private cameraAnimating = false;
  private dirty = false;
  private rafId: number | null = null;
  private readonly onFrame: () => void;

  constructor(onFrame: () => void) {
    this.onFrame = onFrame;
  }

  public getState(): IdleSleepState {
    return {
      paused: this.paused,
      cameraAnimating: this.cameraAnimating,
      dirty: this.dirty,
    };
  }

  public isSleeping(): boolean {
    return this.paused && !this.cameraAnimating && !this.dirty && this.rafId === null;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.ensureRunning();
    }
  }

  public setCameraAnimating(animating: boolean): void {
    this.cameraAnimating = animating;
    if (animating) {
      this.ensureRunning();
    }
  }

  /** Request a single redraw even while paused (e.g. pointer/layer/state change). */
  public requestRender(): void {
    this.dirty = true;
    this.ensureRunning();
  }

  private ensureRunning(): void {
    if (this.rafId !== null || typeof window === 'undefined') return;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    this.rafId = null;
    const shouldRender = this.dirty || !this.paused || this.cameraAnimating;
    this.dirty = false;
    if (shouldRender) {
      this.onFrame();
    }
    if (!this.paused || this.cameraAnimating || this.dirty) {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

export interface WebGLContextHandlers {
  onLost?: (event: Event) => void;
  onRestored?: (event: Event) => void;
}

/**
 * Attach webglcontextlost / webglcontextrestored handlers so iOS Safari / Android Chrome
 * app-switching recovers cleanly instead of showing a permanent blank canvas.
 */
export function attachWebGLContextRecovery(
  canvas: HTMLCanvasElement,
  handlers: WebGLContextHandlers,
): () => void {
  const handleLost = (e: Event) => {
    e.preventDefault();
    handlers.onLost?.(e);
  };
  const handleRestored = (e: Event) => {
    handlers.onRestored?.(e);
  };
  canvas.addEventListener('webglcontextlost', handleLost, false);
  canvas.addEventListener('webglcontextrestored', handleRestored, false);
  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost, false);
    canvas.removeEventListener('webglcontextrestored', handleRestored, false);
  };
}
