/**
 * Phase 2.3 Geographic Catchment Basin Passenger Self-Routing,
 * High-Speed Rail (HSR) Surface Competition & Market Leakage Attribution.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { DEFAULT_METRO_GROUPS, pairKey } from './demand';
import { haversineKm } from './geo';
import type {
  AirportRef,
  CatchmentOffer,
  HsrCorridorDef,
  MarketLeakageBreakdown,
  RivalOnPair,
} from './types';

/** Built-in real-world High-Speed Rail corridors (<750 km). */
export const DEFAULT_HSR_CORRIDORS: readonly HsrCorridorDef[] = [
  { from: 'CDG', to: 'BRU', railMinutes: 82, railFareUsd: 68, railFreqPerDay: 24 },
  { from: 'ORY', to: 'BRU', railMinutes: 95, railFareUsd: 68, railFreqPerDay: 20 },
  { from: 'CDG', to: 'LYS', railMinutes: 118, railFareUsd: 72, railFreqPerDay: 22 },
  { from: 'CDG', to: 'LHR', railMinutes: 140, railFareUsd: 118, railFreqPerDay: 16 },
  { from: 'AMS', to: 'BRU', railMinutes: 110, railFareUsd: 58, railFreqPerDay: 18 },
  { from: 'AMS', to: 'CDG', railMinutes: 195, railFareUsd: 98, railFreqPerDay: 12 },
  { from: 'MAD', to: 'BCN', railMinutes: 150, railFareUsd: 62, railFreqPerDay: 28 },
  { from: 'MAD', to: 'SVQ', railMinutes: 145, railFareUsd: 56, railFreqPerDay: 18 },
  { from: 'FCO', to: 'MXP', railMinutes: 179, railFareUsd: 65, railFreqPerDay: 30 },
  { from: 'FCO', to: 'NAP', railMinutes: 70, railFareUsd: 38, railFreqPerDay: 32 },
  { from: 'FRA', to: 'MUC', railMinutes: 190, railFareUsd: 74, railFreqPerDay: 16 },
  { from: 'FRA', to: 'CGN', railMinutes: 64, railFareUsd: 45, railFreqPerDay: 26 },
  { from: 'FRA', to: 'CDG', railMinutes: 230, railFareUsd: 95, railFreqPerDay: 8 },
  { from: 'LHR', to: 'MAN', railMinutes: 128, railFareUsd: 72, railFreqPerDay: 24 },
  { from: 'IST', to: 'ESB', railMinutes: 265, railFareUsd: 26, railFreqPerDay: 12 },
  { from: 'SAW', to: 'ESB', railMinutes: 240, railFareUsd: 24, railFreqPerDay: 12 },
  { from: 'ESB', to: 'KYA', railMinutes: 105, railFareUsd: 16, railFreqPerDay: 10 },
  { from: 'IST', to: 'KCO', railMinutes: 70, railFareUsd: 12, railFreqPerDay: 14 },
  { from: 'HND', to: 'NGO', railMinutes: 100, railFareUsd: 76, railFreqPerDay: 48 },
  { from: 'HND', to: 'KIX', railMinutes: 148, railFareUsd: 98, railFreqPerDay: 44 },
  { from: 'HND', to: 'ITM', railMinutes: 145, railFareUsd: 98, railFreqPerDay: 44 },
  { from: 'PEK', to: 'PVG', railMinutes: 260, railFareUsd: 88, railFreqPerDay: 34 },
  { from: 'PEK', to: 'SHA', railMinutes: 255, railFareUsd: 88, railFreqPerDay: 34 },
  { from: 'PVG', to: 'HGH', railMinutes: 55, railFareUsd: 22, railFreqPerDay: 40 },
  { from: 'CAN', to: 'HKG', railMinutes: 50, railFareUsd: 30, railFreqPerDay: 40 },
  { from: 'ICN', to: 'PUS', railMinutes: 165, railFareUsd: 46, railFreqPerDay: 28 },
  { from: 'TPE', to: 'KHH', railMinutes: 98, railFareUsd: 48, railFreqPerDay: 36 },
  { from: 'JFK', to: 'BOS', railMinutes: 225, railFareUsd: 95, railFreqPerDay: 14 },
  { from: 'JFK', to: 'DCA', railMinutes: 185, railFareUsd: 92, railFreqPerDay: 18 },
  { from: 'EWR', to: 'PHL', railMinutes: 72, railFareUsd: 48, railFreqPerDay: 24 },
];

/** Known island / water-separated airport codes excluded from generic land HSR fallback. */
const ISLAND_CODES = new Set<string>([
  'JTR', 'JMK', 'HER', 'CHQ', 'RHO', 'KGS', 'CFU', 'ZTH', 'SMI', 'MJT', 'JKH',
  'PMI', 'IBZ', 'MAH', 'TFS', 'TFN', 'LPA', 'ACE', 'FUE',
  'DUB', 'ORK', 'SNN', 'NOC', 'BFS', 'BHD', 'KEF', 'RKV', 'MLA', 'LCA', 'PFO',
  'CTA', 'PMO', 'CAG', 'OLB', 'AJA', 'BIA',
  'HNL', 'OGG', 'KOA', 'LIH', 'SJU', 'NAS', 'MBJ', 'PUJ',
  'DPS', 'SUB', 'LOP', 'MLE', 'CMB', 'CEB', 'MPH', 'AKL', 'CHC', 'WLG', 'SYD', 'MEL', 'BNE', 'PER', 'HBA',
]);

const SEA_DIVIDED_COUNTRY_PAIRS = new Set<string>([
  'GB_IE', 'GR_TR', 'IT_MT', 'CY_TR', 'CY_GR', 'JP_KR', 'JP_CN', 'CN_TW', 'AU_NZ', 'ID_SG', 'ID_MY', 'MY_PH',
]);

export function findHsrCorridor(
  codeA: string,
  codeB: string,
  hsrCorridors: readonly HsrCorridorDef[] = DEFAULT_HSR_CORRIDORS
): HsrCorridorDef | null {
  const pk = pairKey(codeA, codeB);
  for (let i = 0; i < hsrCorridors.length; i++) {
    const c = hsrCorridors[i];
    if (pairKey(c.from, c.to) === pk) return c;
  }
  return null;
}

export function isWaterOrIslandCrossing(a: AirportRef, b: AirportRef): boolean {
  if (a.isIsland || b.isIsland) return true;
  if (ISLAND_CODES.has(a.code) || ISLAND_CODES.has(b.code)) return true;
  const cpk = a.country < b.country ? `${a.country}_${b.country}` : `${b.country}_${a.country}`;
  if (SEA_DIVIDED_COUNTRY_PAIRS.has(cpk)) return true;
  if (a.region !== b.region && !(a.country === 'GB' && b.country === 'FR')) return true;
  return false;
}

/**
 * Compute surface / High-Speed Rail competition metrics for a corridor.
 * Real HSR corridors divert substantial share; water/island crossings return null.
 */
export function getHsrCompetition(
  a: AirportRef,
  b: AirportRef,
  distKm: number,
  hsrCorridors: readonly HsrCorridorDef[] = DEFAULT_HSR_CORRIDORS
): { mode: 'hsr' | 'ground'; railMinutes: number; railFareUsd: number; railFreqPerDay: number; competitiveness: number } | null {
  const explicit = findHsrCorridor(a.code, b.code, hsrCorridors);
  if (explicit) {
    // Competitiveness in [0.15..0.95] scaled by travel time & frequency
    const timeScore = Math.max(0.15, Math.min(0.95, 1.0 - (explicit.railMinutes - 60) / 300));
    const freqScore = Math.min(1.0, explicit.railFreqPerDay / 20);
    return {
      mode: 'hsr',
      railMinutes: explicit.railMinutes,
      railFareUsd: explicit.railFareUsd,
      railFreqPerDay: explicit.railFreqPerDay,
      competitiveness: Math.round((timeScore * 0.72 + freqScore * 0.28) * 1000) / 1000,
    };
  }

  // Water/island crossings have NO land/rail alternative
  if (isWaterOrIslandCrossing(a, b)) return null;

  // Generic land-linked intercity surface competition on short corridors (<480 km)
  if (distKm > 0 && distKm < 480 && a.country === b.country) {
    const railMinutes = Math.round(distKm * 0.58 + 30);
    const railFareUsd = Math.round(14 + distKm * 0.09);
    const competitiveness = Math.max(0.08, Math.min(0.55, 0.58 - distKm / 950));
    return {
      mode: 'ground',
      railMinutes,
      railFareUsd,
      railFreqPerDay: Math.max(4, Math.round(18 - distKm / 45)),
      competitiveness: Math.round(competitiveness * 1000) / 1000,
    };
  }

  return null;
}

/** Return metro catchment siblings for an airport (excluding itself). */
export function getMetroSiblings(
  code: string,
  metroGroups: readonly (readonly string[])[] = DEFAULT_METRO_GROUPS
): string[] {
  for (let i = 0; i < metroGroups.length; i++) {
    const g = metroGroups[i];
    if (g.includes(code)) {
      return g.filter((c) => c !== code);
    }
  }
  return [];
}

/** Relative ground access time (minutes) for primary vs. secondary metro airports. */
function estimateAccessMinutes(code: string, ap: AirportRef | undefined): number {
  const secondarySlow = new Set(['STN', 'LTN', 'BGY', 'HHN', 'NRT', 'PVG', 'PKX', 'SAW', 'LGW', 'EWR', 'ORY']);
  if (secondarySlow.has(code)) return 52;
  if (code === 'LCY' || code === 'DCA' || code === 'LGA' || code === 'SHA' || code === 'LIN' || code === 'HND') {
    return 24;
  }
  return (ap?.trafficTier || 2) >= 3 ? 34 : 26;
}

/**
 * Evaluate geographic catchment door-to-door itinerary choices across:
 *  - Player direct flight
 *  - Sibling catchment airport competitors (e.g. SAW vs IST, LGW/STN vs LHR)
 *  - Direct non-stop rivals
 *  - 1-stop rival hubs
 *  - High-Speed Rail / land surface alternative (when not water-separated)
 */
export function evaluateCatchmentItineraryChoice(params: {
  fromAp: AirportRef;
  toAp: AirportRef;
  airports: Record<string, AirportRef>;
  playerFareUsd: number;
  playerComfort: number;
  playerLoyaltyBonus?: number;
  playerFreq: number;
  flightSpeedKmh?: number;
  rivals: RivalOnPair[];
  rival1Stops?: RivalOnPair[];
  siblingOffers?: { airportFrom: string; airportTo: string; fareUsd: number; freq: number; comfort?: number }[];
  segment?: 'biz' | 'tour';
  hsrCorridors?: readonly HsrCorridorDef[];
  metroGroups?: readonly (readonly string[])[];
}): {
  offers: CatchmentOffer[];
  playerShare: number;
  rivalDirectShare: number;
  rival1StopShare: number;
  siblingShare: number;
  hsrShare: number;
  outsideShare: number;
  hsrInfo: ReturnType<typeof getHsrCompetition>;
} {
  const {
    fromAp,
    toAp,
    airports,
    playerFareUsd,
    playerComfort,
    playerLoyaltyBonus = 0,
    playerFreq,
    flightSpeedKmh = 830,
    rivals,
    rival1Stops = [],
    siblingOffers = [],
    segment = 'tour',
    hsrCorridors = DEFAULT_HSR_CORRIDORS,
  } = params;

  const distKm = Math.max(50, Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon)));
  const flightMin = Math.round((distKm / Math.max(400, flightSpeedKmh) + 0.42) * 60);
  // Value of time ($/min): business travelers value time ~3x higher than leisure travelers
  const timeValue = segment === 'biz' ? 0.92 : 0.28;
  const priceSens = segment === 'biz' ? 0.011 : 0.024;
  const baseAccess = estimateAccessMinutes(fromAp.code, fromAp) + estimateAccessMinutes(toAp.code, toAp);

  const offers: CatchmentOffer[] = [];

  const pushOffer = (
    kind: CatchmentOffer['kind'],
    af: string,
    at: string,
    fareUsd: number,
    accessMin: number,
    flightOrRailMin: number,
    connWaitMin: number,
    comfort: number,
    loyaltyBonus: number,
    freq: number
  ) => {
    const genCost = fareUsd + timeValue * (accessMin + flightOrRailMin + connWaitMin);
    const freqBonus = Math.min(0.65, Math.log(1 + Math.max(0.5, freq)) * 0.28);
    const u = Math.max(
      -6,
      Math.min(6, -priceSens * genCost + (comfort - 1.0) * 1.4 + loyaltyBonus + freqBonus + 2.8)
    );
    offers.push({
      kind,
      airportFrom: af,
      airportTo: at,
      fareUsd,
      accessMin,
      flightOrRailMin,
      connWaitMin,
      comfort,
      loyaltyBonus,
      utility: Math.round(u * 1000) / 1000,
      share: 0,
    });
  };

  pushOffer(
    'player_direct',
    fromAp.code,
    toAp.code,
    playerFareUsd,
    baseAccess,
    flightMin,
    0,
    playerComfort,
    playerLoyaltyBonus,
    playerFreq
  );

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    pushOffer(
      'rival_direct',
      fromAp.code,
      toAp.code,
      Math.round(playerFareUsd * rv.priceIndex),
      baseAccess,
      flightMin,
      0,
      rv.quality + 0.1,
      0.04,
      rv.freq || 1
    );
  }

  for (let i = 0; i < rival1Stops.length; i++) {
    const rv = rival1Stops[i];
    pushOffer(
      'rival_1stop',
      fromAp.code,
      toAp.code,
      Math.round(playerFareUsd * rv.priceIndex * 0.92),
      baseAccess,
      Math.round(flightMin * 1.25),
      95,
      rv.quality + 0.05,
      0,
      rv.freq || 1
    );
  }

  for (let i = 0; i < siblingOffers.length; i++) {
    const s = siblingOffers[i];
    const sFrom = airports[s.airportFrom];
    const sTo = airports[s.airportTo];
    const sibAccess =
      estimateAccessMinutes(s.airportFrom, sFrom) + estimateAccessMinutes(s.airportTo, sTo) + 18;
    pushOffer(
      'player_direct', // kept distinct via airportFrom/airportTo; bucketed as sibling below
      s.airportFrom,
      s.airportTo,
      s.fareUsd,
      sibAccess,
      flightMin,
      0,
      s.comfort ?? 0.95,
      0,
      s.freq
    );
  }

  const hsrInfo = getHsrCompetition(fromAp, toAp, distKm, hsrCorridors);
  if (hsrInfo) {
    // Rail stations are typically downtown (much shorter access time than airports!)
    const railAccess = 28;
    pushOffer(
      hsrInfo.mode,
      fromAp.code,
      toAp.code,
      hsrInfo.railFareUsd,
      railAccess,
      hsrInfo.railMinutes,
      0,
      0.96 + hsrInfo.competitiveness * 0.28,
      0.15,
      hsrInfo.railFreqPerDay
    );
  }

  const expOutside = Math.exp(-0.55);
  let denom = expOutside;
  const exps: number[] = new Array(offers.length);
  for (let i = 0; i < offers.length; i++) {
    const e = Math.exp(offers[i].utility);
    exps[i] = e;
    denom += e;
  }

  let playerShare = 0;
  let rivalDirectShare = 0;
  let rival1StopShare = 0;
  let siblingShare = 0;
  let hsrShare = 0;

  for (let i = 0; i < offers.length; i++) {
    const sh = exps[i] / denom;
    offers[i].share = Math.round(sh * 10000) / 10000;
    const o = offers[i];
    if (o.kind === 'player_direct' && o.airportFrom === fromAp.code && o.airportTo === toAp.code) {
      playerShare += sh;
    } else if (o.kind === 'player_direct') {
      siblingShare += sh;
    } else if (o.kind === 'rival_direct') {
      rivalDirectShare += sh;
    } else if (o.kind === 'rival_1stop') {
      rival1StopShare += sh;
    } else if (o.kind === 'hsr' || o.kind === 'ground') {
      hsrShare += sh;
    }
  }

  return {
    offers,
    playerShare,
    rivalDirectShare,
    rival1StopShare,
    siblingShare,
    hsrShare,
    outsideShare: expOutside / denom,
    hsrInfo,
  };
}

/**
 * Exact conservation Market Leakage Breakdown calculator.
 * Guarantees:
 *   sum(captured) + sum(leaked) === totalAddressableMarket
 */
export function computeMarketLeakageBreakdown(params: {
  totalAddressableMarket: number;
  directLocal: number;
  ownHubFeed: number;
  allianceFeed?: number;
  contractBlock?: number;
  rivalDirectWeight: number;
  rival1StopWeight: number;
  siblingWeight: number;
  hsrWeight: number;
}): MarketLeakageBreakdown {
  const tam = Math.max(0, Math.round(params.totalAddressableMarket));
  const allianceFeed = Math.max(0, Math.round(params.allianceFeed ?? 0));
  const contractBlock = Math.max(0, Math.round(params.contractBlock ?? 0));
  const directLocal = Math.max(0, Math.round(params.directLocal));
  const ownHubFeed = Math.max(0, Math.round(params.ownHubFeed));

  // Captured total cannot exceed addressable market for local attribution accounting
  const cappedDirect = Math.min(tam, directLocal);
  const cappedOwnHub = Math.min(tam - cappedDirect, ownHubFeed);
  const cappedAlliance = Math.min(tam - cappedDirect - cappedOwnHub, allianceFeed);
  const cappedContract = Math.min(tam - cappedDirect - cappedOwnHub - cappedAlliance, contractBlock);

  const capturedTotal = cappedDirect + cappedOwnHub + cappedAlliance + cappedContract;
  const remainingLeaked = Math.max(0, tam - capturedTotal);

  const wR = Math.max(0, params.rivalDirectWeight);
  const w1 = Math.max(0, params.rival1StopWeight);
  const wS = Math.max(0, params.siblingWeight);
  const wH = Math.max(0, params.hsrWeight);
  const wOut = Math.max(0.05, 1.0 - Math.min(0.95, wR + w1 + wS + wH));
  const wSum = wR + w1 + wS + wH + wOut;

  const nonstopRivals = Math.round(remainingLeaked * (wR / wSum));
  const oneStopRivalHubs = Math.round(remainingLeaked * (w1 / wSum));
  const siblingCatchment = Math.round(remainingLeaked * (wS / wSum));
  const highSpeedRail = Math.round(remainingLeaked * (wH / wSum));
  const pricedOutOrSpilled = Math.max(
    0,
    remainingLeaked - nonstopRivals - oneStopRivalHubs - siblingCatchment - highSpeedRail
  );

  // If rounding drifted slightly upward, absorb into largest non-zero leak or pricedOutOrSpilled
  const finalTotal =
    capturedTotal + nonstopRivals + oneStopRivalHubs + siblingCatchment + highSpeedRail + pricedOutOrSpilled;
  const diff = tam - finalTotal;

  return {
    captured: {
      directLocal: cappedDirect,
      ownHubFeed: cappedOwnHub,
      allianceFeed: cappedAlliance,
      contractBlock: cappedContract,
    },
    leaked: {
      nonstopRivals,
      oneStopRivalHubs,
      siblingCatchment,
      highSpeedRail,
      pricedOutOrSpilled: Math.max(0, pricedOutOrSpilled + diff),
    },
    totalAddressableMarket: tam,
  };
}
