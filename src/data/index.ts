/**
 * Barrel exports for SkyLine static datasets.
 * Note: `worldGeo.raw.ts` (624 KB Natural Earth polygons) is intentionally NOT eagerly
 * re-exported here — use `loadWorldGeo()` to lazy-load it as a separate chunk.
 */
export * from './types';
export * from './airports.raw';
export * from './aircraft';
export * from './engines';
export * from './carriers.seed';
export * from './worldData';

import type { WorldCountryGeo } from './types';

let worldGeoCache: readonly WorldCountryGeo[] | null = null;

export async function loadWorldGeo(): Promise<readonly WorldCountryGeo[]> {
  if (!worldGeoCache) {
    const mod = await import('./worldGeo.raw');
    worldGeoCache = mod.WORLD_COUNTRIES;
  }
  return worldGeoCache;
}
