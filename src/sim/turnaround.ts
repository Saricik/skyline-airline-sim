/**
 * Verbatim port of SkyLine turnaround breakdowns, sector ops charges,
 * wave sync, and station gate/traffic calculations using O(1) SimIndexes.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { sizeCategory } from './cabin';
import type { SimIndexes } from './indexes';
import type {
  AircraftTypeRef,
  AirportRef,
  AirportTraffic,
  CabinConfig,
  GameState,
  GateMode,
  GroundHandlingTier,
  Route,
  SectorOpsCharges,
  TurnaroundBreakdown,
  WaveDef,
  WaveId,
} from './types';

export const WAVES: readonly WaveDef[] = [
  { id: 'morning', depHour: 7, key: 'waveMorning', curfewSafe: true },
  { id: 'midday', depHour: 13, key: 'waveMidday', curfewSafe: true },
  { id: 'evening', depHour: 18, key: 'waveEvening', curfewSafe: true },
  { id: 'night', depHour: 23, key: 'waveNight', curfewSafe: false },
];

export const VALID_WAVES: readonly WaveId[] = ['morning', 'midday', 'evening', 'night'];

export const MAX_DAILY_H = 23.6;
export const MAX_DAILY_H_ULH = 23.8;

export function areWavesSynced(
  wavesA: Record<string, boolean> | Set<string> | null | undefined,
  wavesB: Record<string, boolean> | Set<string> | null | undefined
): boolean {
  const keysA = wavesA instanceof Set ? Array.from(wavesA) : Object.keys(wavesA || {});
  const keysB = wavesB instanceof Set ? Array.from(wavesB) : Object.keys(wavesB || {});
  if (!keysA.length || !keysB.length) return true;
  for (let i = 0; i < keysA.length; i++) {
    for (let j = 0; j < keysB.length; j++) {
      const a = keysA[i];
      const b = keysB[j];
      if (a === b) return true;
      if ((a === 'morning' && b === 'midday') || (a === 'midday' && b === 'morning')) return true;
      if ((a === 'midday' && b === 'evening') || (a === 'evening' && b === 'midday')) return true;
    }
  }
  return false;
}

export function computeTurnaroundBreakdown(
  type: AircraftTypeRef,
  rawCab: Partial<CabinConfig> | null | undefined,
  distKm?: number,
  groundTier?: GroundHandlingTier | string,
  gateMode?: GateMode | string
): TurnaroundBreakdown {
  const d = distKm || 1500;
  const ghAdj = groundTier === 'self' ? -8 : groundTier === 'economy' ? 10 : 0;

  if (type.isFreighter) {
    const sc = sizeCategory(type);
    const fCatM = sc === 'wide' ? 1.45 : 1.0;
    const ton = type.cargoTon || 24;
    const uldOffMin = Math.round(8 + ton * 0.16);
    const uldOnMin = Math.round(10 + ton * 0.2);
    const fRefuelMin = Math.round((7 + (d / 1400) * 3.0) * fCatM);
    const fCrewMin = d > 4500 ? 14 : 10;
    const fTotal = Math.max(36, uldOffMin + fRefuelMin + uldOnMin + fCrewMin + ghAdj);
    return {
      totalMin: fTotal,
      deboardCleanMin: uldOffMin,
      cateringMin: 0,
      refuelTechMin: fRefuelMin,
      boardingBagMin: uldOnMin,
      crewPrepMin: fCrewMin,
      busMin: 0,
      ghAdj,
    };
  }

  const seats = rawCab ? (rawCab.eco || 0) + (rawCab.biz || 0) + (rawCab.first || 0) : type.maxSeats;
  const catM = type.category === 'wide' ? 1.55 : type.category === 'narrow' ? 1.0 : 0.72;
  const longF = d > 4500 ? 1.35 : d > 1800 ? 1.1 : 0.92;
  const lavs =
    rawCab && rawCab.lavatories !== undefined ? Math.max(1, rawCab.lavatories) : type.defaultLavs || 2;
  const lavCleanExtra = seats / lavs > 58 && d > 2000 ? 4 : 0;
  const deboardCleanMin = Math.round((9 + seats * 0.045) * longF) + lavCleanExtra;
  const cateringMin =
    rawCab && rawCab.catering === 'hotmeal'
      ? Math.round(14 * catM)
      : rawCab && rawCab.catering === 'snack'
        ? Math.round(9 * catM)
        : Math.round(6 * catM);
  const refuelTechMin = Math.round((8 + (d / 1100) * 3.5) * catM);
  const busMin = gateMode === 'remote' ? 9 : gateMode === 'contact' ? -3 : 0;
  const boardingBagMin = Math.max(
    8,
    Math.round(
      10 +
        seats * 0.055 +
        (rawCab && rawCab.baggage === 'flex' ? 4 : rawCab && rawCab.baggage === 'basic' ? -3 : 0)
    ) + busMin
  );
  const crewPrepMin = d > 4500 ? 18 : 10;
  const rawTotal = deboardCleanMin + cateringMin + refuelTechMin + boardingBagMin + crewPrepMin + ghAdj;
  const totalMin = Math.max(type.category === 'regional' ? 24 : 30, rawTotal);

  return {
    totalMin,
    deboardCleanMin,
    cateringMin,
    refuelTechMin,
    boardingBagMin,
    crewPrepMin,
    busMin,
    ghAdj,
  };
}

export function roundTripHours(
  distKm: number,
  type: AircraftTypeRef,
  cabin?: Partial<CabinConfig> | null,
  groundTier?: GroundHandlingTier | string,
  gateMode?: GateMode | string
): number {
  const taMin =
    cabin || groundTier || gateMode
      ? computeTurnaroundBreakdown(type, cabin, distKm, groundTier, gateMode).totalMin
      : type.turnaroundMin || 40;
  return 2 * (distKm / type.speedKmh + 0.42 + taMin / 60);
}

export function isColdSeason(ap: AirportRef | null | undefined, month: number): boolean {
  if (!ap) return false;
  const cl = ap.climate || 'temp';
  if (cl === 'nordic') return month >= 10 || month <= 4;
  if (cl === 'temp') return month >= 11 || month <= 3;
  if (cl === 'south') return month >= 6 && month <= 8;
  return false;
}

export function getRouteGroundTier(
  state: GameState | null | undefined,
  route: Pick<Route, 'from' | 'to'> | null | undefined
): GroundHandlingTier {
  if (!route || !state || !state.groundHandling) return 'standard';
  const ghA = state.groundHandling[route.from] || 'standard';
  const ghB = state.groundHandling[route.to] || 'standard';
  if (ghA === 'self' || ghB === 'self') return 'self';
  if (ghA === 'economy' || ghB === 'economy') return 'economy';
  return 'standard';
}

/** O(1) airport traffic lookup powered by SimIndexes. */
export function getAirportTraffic(
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  code: string
): AirportTraffic {
  const ap = airports[code];
  if (!ap) {
    return {
      rivalDeps: 0,
      playerDeps: 0,
      baselineDeps: 0,
      totalDailyDeps: 0,
      carriersServing: 0,
      contactGatesTotal: 0,
      remoteStandsTotal: 0,
      contactGatesUsed: 0,
      gateOccupancyPct: 100,
      slotCongestionPct: 0,
    };
  }
  const rm = indexes.getRivalAirportTraffic(code);
  const playerDeps = state ? indexes.getAirportDepartures(code) : 0;
  const playerServes = state
    ? code === state.airline.hubCode || indexes.getAirportRouteCount(code) > 0
    : false;
  const baselineDeps = Math.round(Math.max(1, (ap.annualPaxM || 0.3) * 1.45));
  const totalDailyDeps = rm.rivalDeps + playerDeps + baselineDeps;
  const baselineCarriers =
    ap.trafficTier === 3
      ? Math.max(8, Math.round((ap.annualPaxM || 15) * 0.45))
      : ap.trafficTier === 2
        ? Math.max(3, Math.round((ap.annualPaxM || 3) * 0.9))
        : Math.max(1, Math.round((ap.annualPaxM || 0.4) * 1.4));
  const carriersServing =
    Math.max(baselineCarriers, rm.rivalCarriers + Math.round(baselineCarriers * 0.45)) +
    (playerServes ? 1 : 0);
  const contactGatesTotal = ap.contactGates || 0;
  const remoteStandsTotal = ap.remoteStands || 6;
  const contactGatesUsed =
    contactGatesTotal > 0
      ? Math.min(
          contactGatesTotal,
          Math.round((totalDailyDeps * 0.85) / Math.max(2.2, ap.trafficTier === 3 ? 6.0 : 4.2))
        )
      : 0;
  const gateOccupancyPct =
    contactGatesTotal > 0 ? Math.min(100, Math.round((contactGatesUsed / contactGatesTotal) * 100)) : 100;
  const effCap = Math.max(8, (ap.slotCap || 16) * 2.2);
  const slotCongestionPct = Math.min(100, Math.round((totalDailyDeps / effCap) * 100));

  return {
    rivalDeps: rm.rivalDeps,
    playerDeps,
    baselineDeps,
    totalDailyDeps,
    carriersServing,
    contactGatesTotal,
    remoteStandsTotal,
    contactGatesUsed,
    gateOccupancyPct,
    slotCongestionPct,
  };
}

export function getAirportCongestion(
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  code: string
): number {
  return getAirportTraffic(state, indexes, airports, code).slotCongestionPct;
}

export function getStationGateMode(
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  code: string
): GateMode {
  const ap = airports[code];
  if (!ap || (ap.contactGates || 0) === 0) return 'remote';
  if (state?.stationGates && state.stationGates[code]) {
    if (state.stationGates[code] === 'contact' && (ap.contactGates || 0) === 0) return 'remote';
    return state.stationGates[code];
  }
  const tr = getAirportTraffic(state, indexes, airports, code);
  return tr.gateOccupancyPct >= 96 ? 'remote' : 'contact';
}

export function getRouteGateMode(
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  route: Pick<Route, 'from' | 'to'> | null | undefined
): GateMode {
  if (!route) return 'contact';
  return getStationGateMode(state, indexes, airports, route.from) === 'remote' ||
    getStationGateMode(state, indexes, airports, route.to) === 'remote'
    ? 'remote'
    : 'contact';
}

export function computeSectorOpsCharges(
  a: AirportRef,
  b: AirportRef,
  distKm: number,
  tp: AircraftTypeRef,
  freq: number,
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  gateA: GateMode,
  gateB: GateMode
): SectorOpsCharges {
  const f = freq || 1;
  const sc = sizeCategory(tp);
  const mtowFactor = sc === 'wide' ? 2.4 : sc === 'narrow' ? 1.15 : 0.62;
  const unitRate =
    a.region === 'EU' || b.region === 'EU'
      ? 78
      : a.region === 'NA' || b.region === 'NA'
        ? 62
        : a.region === 'AS' || b.region === 'AS' || a.region === 'OC' || b.region === 'OC'
          ? 54
          : 46;
  const atcCost = Math.round((distKm / 100) * Math.sqrt(mtowFactor) * unitRate * 2 * f);

  const trA = getAirportTraffic(state, indexes, airports, a.code);
  const trB = getAirportTraffic(state, indexes, airports, b.code);
  const feeModA = gateA === 'remote' ? 0.62 : trA.gateOccupancyPct >= 90 ? 1.12 : 1.0;
  const feeModB = gateB === 'remote' ? 0.62 : trB.gateOccupancyPct >= 90 ? 1.12 : 1.0;

  const wA = state?.regionWeather?.[a.region] || 'clear';
  const wB = state?.regionWeather?.[b.region] || 'clear';
  const month = state ? state.clock.month : 4;
  const deicePerDep = sc === 'wide' ? 2400 : sc === 'narrow' ? 1150 : 650;
  let deicingCost = 0;
  if (isColdSeason(a, month) || wA === 'snow') {
    deicingCost += Math.round(deicePerDep * (wA === 'snow' ? 1.4 : 0.65) * f);
  }
  if (isColdSeason(b, month) || wB === 'snow') {
    deicingCost += Math.round(deicePerDep * (wB === 'snow' ? 1.4 : 0.65) * f);
  }

  const badWA = wA === 'rain' || wA === 'snow' || wA === 'storm';
  const badWB = wB === 'rain' || wB === 'snow' || wB === 'storm';
  let remoteComfortDelta = 0;
  if (!tp.isFreighter) {
    if (gateA === 'remote') remoteComfortDelta += badWA ? -0.09 : -0.03;
    else remoteComfortDelta += 0.02;
    if (gateB === 'remote') remoteComfortDelta += badWB ? -0.09 : -0.03;
    else remoteComfortDelta += 0.02;
  }

  return {
    atcCost,
    feeModA,
    feeModB,
    deicingCost,
    isDeicing: deicingCost > 0,
    remoteComfortDelta: Math.round(remoteComfortDelta * 100) / 100,
    badWeatherRemote: !tp.isFreighter && ((gateA === 'remote' && badWA) || (gateB === 'remote' && badWB)),
  };
}

export interface GateAssignmentOutcome {
  gateType: 'contact' | 'remote';
  contactOccupancyPct: number;
  turnDeltaMin: number;
  feeDeltaUsd: number;
  satisfactionDelta: number;
  weatherDelayAdd: number;
}

/**
 * Determine whether a flight gets a Contact Gate (Körük) or Remote Stand (Açık Park / Otobüs).
 * - When contact gate occupancy exceeds 90% and the airline lacks dedicated gates,
 *   extra flights are bumped to remote stands (+14 min turn, -0.25★ premium sat,
 *   +6% delay risk in rain/snow/storm, -$280 gate fee savings).
 * - ULCCs (`preferRemoteStand: true`) intentionally select remote stands to reduce fees.
 */
export function computeGateAssignmentOutcome(
  airport: AirportRef | null | undefined,
  hour: number,
  hourlyDepsTotal: number,
  dedicatedGates = 0,
  preferRemoteStand = false,
  weatherCode = 'clear'
): GateAssignmentOutcome {
  const contactGates = Math.max(0, airport?.contactGates || 0);
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const isPeak = (h >= 6 && h <= 10) || (h >= 16 && h <= 20);
  // Effective hourly contact gate throughput (gates turn slightly faster at peak hubs)
  const gateTurnsPerHour = airport && airport.trafficTier >= 3 ? 0.92 : 0.85;
  const effContactCap = contactGates > 0 ? Math.max(1, contactGates * gateTurnsPerHour) : 0;

  // Compute physical contact gate occupancy percentage
  const demandShare = effContactCap > 0 ? Math.max(0, hourlyDepsTotal) / effContactCap : 1;
  const peakBase = isPeak ? 0.14 : 0;
  const contactOccupancyPct =
    contactGates === 0
      ? 100
      : Math.min(100, Math.round((demandShare + (demandShare > 0 ? peakBase : 0)) * 100));

  const isBadWeather =
    weatherCode === 'rain' || weatherCode === 'snow' || weatherCode === 'storm';

  const hasDedicatedCoverage = Math.max(0, Math.floor(dedicatedGates || 0)) > 0;
  const forcedRemote =
    contactGates === 0 || (contactOccupancyPct > 90 && !hasDedicatedCoverage);
  const gateType: 'contact' | 'remote' =
    preferRemoteStand || forcedRemote ? 'remote' : 'contact';

  if (gateType === 'remote') {
    return {
      gateType: 'remote',
      contactOccupancyPct,
      turnDeltaMin: 14,
      feeDeltaUsd: -280,
      satisfactionDelta: -0.25,
      weatherDelayAdd: isBadWeather ? 0.06 : 0,
    };
  }

  return {
    gateType: 'contact',
    contactOccupancyPct,
    turnDeltaMin: 0,
    feeDeltaUsd: 0,
    satisfactionDelta: 0,
    weatherDelayAdd: 0,
  };
}

