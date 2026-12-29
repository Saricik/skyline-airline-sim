/**
 * Phase 3.5 Bilateral Air Transport Freedoms (Cabotage / 5th-Freedom Rights / EU Open Skies)
 * & Dynamic Airspace No-Fly Restriction Zones with Waypoint Detour Arc Geometry.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { haversineKm, slerpLatLon, type LatLon } from './geo';
import type { AirportRef } from './types';

export const EU_SINGLE_AVIATION_COUNTRIES = new Set<string>([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'NO', 'IS', 'CH',
]);

export interface AirFreedomCheckResult {
  allowed: boolean;
  freedom: '1-4' | 'eu_open' | 'cabotage' | '5th_freedom' | 'sandbox';
  requiresPermit: boolean;
  permitFeeUsd: number;
  reason?: 'cabotageRestricted' | 'fifthFreedomRequired';
}

export interface AirspaceRestrictionZone {
  id: string;
  name: string;
  kind: 'geopolitical' | 'volcanic_ash' | 'military';
  /** Simple bounding/center-radius polygon for fast great-circle intersection */
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  polygon: readonly LatLon[];
  active: boolean;
  daysLeft?: number;
}

export interface DetourArcResult {
  detoured: boolean;
  zonesHit: string[];
  directDistKm: number;
  effectiveDistKm: number;
  extraDistKm: number;
  extraPct: number;
  fuelMult: number;
  extraBlockHours: number;
  waypoints: LatLon[];
}

/** Built-in geopolitical / volcanic example restriction zones (toggleable by world events). */
export const DEFAULT_RESTRICTION_ZONES: readonly AirspaceRestrictionZone[] = [
  {
    id: 'eastern_europe_nfz',
    name: 'Eastern Europe Closure',
    kind: 'geopolitical',
    centerLat: 49.0,
    centerLon: 32.0,
    radiusKm: 720,
    polygon: [
      { lat: 52.5, lon: 22.0 },
      { lat: 52.5, lon: 40.5 },
      { lat: 44.5, lon: 40.5 },
      { lat: 44.5, lon: 22.0 },
    ],
    active: false,
  },
  {
    id: 'north_atlantic_ash',
    name: 'Icelandic Volcanic Ash Cloud',
    kind: 'volcanic_ash',
    centerLat: 63.5,
    centerLon: -18.0,
    radiusKm: 560,
    polygon: [
      { lat: 67.0, lon: -28.0 },
      { lat: 67.0, lon: -8.0 },
      { lat: 60.0, lon: -8.0 },
      { lat: 60.0, lon: -28.0 },
    ],
    active: false,
  },
  {
    id: 'levante_corridor',
    name: 'Levant Airspace Advisory',
    kind: 'geopolitical',
    centerLat: 34.5,
    centerLon: 38.5,
    radiusKm: 420,
    polygon: [
      { lat: 37.0, lon: 34.5 },
      { lat: 37.0, lon: 42.5 },
      { lat: 31.8, lon: 42.5 },
      { lat: 31.8, lon: 34.5 },
    ],
    active: false,
  },
];

/**
 * Evaluate Air Transport Freedom eligibility between two airports for a carrier.
 *  - `openSkiesSandbox`: bypasses restrictions entirely.
 *  - Home-country domestic & 3rd/4th freedoms (touching home country): open.
 *  - Intra-EU/EEA Single Aviation Market: open for EU-based carriers.
 *  - Foreign-to-foreign domestic cabotage (e.g. TR carrier flying JFK↔LAX): restricted unless AOC/sandbox.
 *  - Foreign-to-foreign international: requires 5th-Freedom Permit, Alliance JV, or Foreign AOC.
 */
export function evaluateAirFreedom(params: {
  homeCountry: string;
  fromAp: AirportRef;
  toAp: AirportRef;
  openSkiesSandbox?: boolean;
  fifthFreedomPermits?: Set<string> | string[];
  subsidiaryCountries?: Set<string> | string[];
  allianceJvCountries?: Set<string> | string[];
}): AirFreedomCheckResult {
  const { homeCountry, fromAp, toAp } = params;
  if (params.openSkiesSandbox) {
    return { allowed: true, freedom: 'sandbox', requiresPermit: false, permitFeeUsd: 0 };
  }

  const cA = fromAp.country;
  const cB = toAp.country;
  const hasSub = (c: string) =>
    params.subsidiaryCountries instanceof Set
      ? params.subsidiaryCountries.has(c)
      : !!params.subsidiaryCountries?.includes(c);
  const hasJv = (c: string) =>
    params.allianceJvCountries instanceof Set
      ? params.allianceJvCountries.has(c)
      : !!params.allianceJvCountries?.includes(c);
  const hasPermit = (k: string) =>
    params.fifthFreedomPermits instanceof Set
      ? params.fifthFreedomPermits.has(k)
      : !!params.fifthFreedomPermits?.includes(k);

  // 1st-4th freedoms (touches home country or subsidiary AOC country)
  if (cA === homeCountry || cB === homeCountry || hasSub(cA) || hasSub(cB)) {
    return { allowed: true, freedom: '1-4', requiresPermit: false, permitFeeUsd: 0 };
  }

  // EU Single Aviation Market
  if (
    EU_SINGLE_AVIATION_COUNTRIES.has(homeCountry) &&
    EU_SINGLE_AVIATION_COUNTRIES.has(cA) &&
    EU_SINGLE_AVIATION_COUNTRIES.has(cB)
  ) {
    return { allowed: true, freedom: 'eu_open', requiresPermit: false, permitFeeUsd: 0 };
  }

  // Cabotage (domestic within a single foreign country)
  if (cA === cB) {
    return {
      allowed: false,
      freedom: 'cabotage',
      requiresPermit: true,
      permitFeeUsd: 2_500_000,
      reason: 'cabotageRestricted',
    };
  }

  // 5th-Freedom international foreign-to-foreign
  const pKey = cA < cB ? `${cA}_${cB}` : `${cB}_${cA}`;
  const permitFee = Math.max(fromAp.trafficTier, toAp.trafficTier) >= 3 ? 420_000 : 185_000;
  if (hasPermit(pKey) || (hasJv(cA) && hasJv(cB))) {
    return { allowed: true, freedom: '5th_freedom', requiresPermit: false, permitFeeUsd: 0 };
  }

  return {
    allowed: false,
    freedom: '5th_freedom',
    requiresPermit: true,
    permitFeeUsd: permitFee,
    reason: 'fifthFreedomRequired',
  };
}

/** Test whether a sampled great-circle segment between `fromAp` and `toAp` intersects an active restriction zone. */
export function routeIntersectsZone(
  fromAp: AirportRef,
  toAp: AirportRef,
  zone: AirspaceRestrictionZone,
  samples = 24
): boolean {
  if (!zone.active) return false;
  for (let i = 1; i < samples; i++) {
    const p = slerpLatLon(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon, i / samples);
    const d = haversineKm(p.lat, p.lon, zone.centerLat, zone.centerLon);
    if (d < zone.radiusKm) return true;
  }
  return false;
}

/**
 * Compute great-circle arc with automatic waypoint detours around any active restriction zones.
 * Realistic detour penalty adds ~+8%..+25% distance, fuel burn, and crew block hours.
 */
export function computeDetouredGreatCircle(
  fromAp: AirportRef,
  toAp: AirportRef,
  zones: readonly AirspaceRestrictionZone[],
  cruiseSpeedKmh = 840
): DetourArcResult {
  const directDistKm = Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));
  const hitZones: AirspaceRestrictionZone[] = [];

  for (let i = 0; i < zones.length; i++) {
    if (routeIntersectsZone(fromAp, toAp, zones[i])) hitZones.push(zones[i]);
  }

  if (hitZones.length === 0) {
    const pts: LatLon[] = [];
    for (let i = 0; i <= 16; i++) pts.push(slerpLatLon(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon, i / 16));
    return {
      detoured: false,
      zonesHit: [],
      directDistKm,
      effectiveDistKm: directDistKm,
      extraDistKm: 0,
      extraPct: 0,
      fuelMult: 1.0,
      extraBlockHours: 0,
      waypoints: pts,
    };
  }

  // Push a clean detour waypoint outside the southern (or closer) rim of the first hit zone
  const z = hitZones[0];
  const dLatDeg = (z.radiusKm * 1.18) / 111.32;
  const southLat = Math.max(-75, z.centerLat - dLatDeg);
  const northLat = Math.min(75, z.centerLat + dLatDeg);
  const midLat = (fromAp.lat + toAp.lat) * 0.5;
  const detourLat = Math.abs(midLat - northLat) < Math.abs(midLat - southLat) ? northLat : southLat;
  const detourPt: LatLon = { lat: detourLat, lon: z.centerLon };

  const leg1 = haversineKm(fromAp.lat, fromAp.lon, detourPt.lat, detourPt.lon);
  const leg2 = haversineKm(detourPt.lat, detourPt.lon, toAp.lat, toAp.lon);
  const rawDetourDist = leg1 + leg2;
  // Clamp detour distance penalty to realistic +8%..+25% envelope
  const effectiveDistKm = Math.round(
    Math.max(directDistKm * 1.08, Math.min(directDistKm * 1.25, rawDetourDist))
  );
  const extraDistKm = effectiveDistKm - directDistKm;
  const extraPct = Math.round((extraDistKm / Math.max(1, directDistKm)) * 1000) / 10;

  const waypoints: LatLon[] = [];
  for (let i = 0; i <= 8; i++) waypoints.push(slerpLatLon(fromAp.lat, fromAp.lon, detourPt.lat, detourPt.lon, i / 8));
  for (let i = 1; i <= 8; i++) waypoints.push(slerpLatLon(detourPt.lat, detourPt.lon, toAp.lat, toAp.lon, i / 8));

  return {
    detoured: true,
    zonesHit: hitZones.map((hz) => hz.id),
    directDistKm,
    effectiveDistKm,
    extraDistKm,
    extraPct,
    fuelMult: Math.round((effectiveDistKm / Math.max(1, directDistKm)) * 1000) / 1000,
    extraBlockHours: Math.round((extraDistKm / Math.max(300, cruiseSpeedKmh)) * 100) / 100,
    waypoints,
  };
}
