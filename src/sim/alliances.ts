/**
 * Phase 3.1 Physicalized AI Rival Fleets, 3 Global Alliances (Starline, OneSky, AeroTeam),
 * Gateway-Specific Interline/Codeshare/Alliance O&D Feed & Dynamic Startup Entrants.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { cabinPreset } from './cabin';
import { pairKey } from './indexes';
import type {
  AircraftTypeRef,
  AirportRef,
  PartnershipTier,
  Rival,
  UsedAircraft,
} from './types';

export type AllianceId = 'starline' | 'onesky' | 'aeroteam';

export interface AllianceState {
  id: AllianceId;
  name: string;
  color: string;
  minBrandRating: number;
  memberIds: string[];
  playerMember: boolean;
  joinedDay?: number;
  jointVenturePartners: string[];
}

export interface PhysicalRivalAircraft {
  reg: string;
  typeId: string;
  engineId: string;
  ageYears: number;
  condition: number;
  flightHours: number;
  isFreighter: boolean;
}

export interface GatewayFeedResult {
  totalFeedMultiplier: number;
  gatewayBoostsByAirport: Record<string, number>;
  eligiblePartners: { rivalId: string; tier: PartnershipTier | 'alliance'; gatewayCount: number }[];
  blockedLowRating: boolean;
}

export const ALLIANCE_BRAND_MIN_RATING = 3.8;
export const PARTNER_MIN_OTP = 82;

export function createDefaultAlliances(rivals: Rival[] = []): AllianceState[] {
  const starline: AllianceState = {
    id: 'starline',
    name: 'Starline Alliance',
    color: '#1d4f91',
    minBrandRating: ALLIANCE_BRAND_MIN_RATING,
    memberIds: [],
    playerMember: false,
    jointVenturePartners: [],
  };
  const onesky: AllianceState = {
    id: 'onesky',
    name: 'OneSky Global',
    color: '#881337',
    minBrandRating: ALLIANCE_BRAND_MIN_RATING,
    memberIds: [],
    playerMember: false,
    jointVenturePartners: [],
  };
  const aeroteam: AllianceState = {
    id: 'aeroteam',
    name: 'AeroTeam',
    color: '#0f766e',
    minBrandRating: ALLIANCE_BRAND_MIN_RATING,
    memberIds: [],
    playerMember: false,
    jointVenturePartners: [],
  };

  const buckets = [starline, onesky, aeroteam];
  // Seed major flag & hub-connector rivals deterministically across the 3 alliances
  let idx = 0;
  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    if (rv.bankrupt) continue;
    if (rv.strategy === 'flag' || rv.strategy === 'hub_connector') {
      buckets[idx % 3].memberIds.push(rv.id);
      idx += 1;
    }
  }
  return buckets;
}

export function getAllianceForCarrier(
  alliances: AllianceState[],
  carrierId: string,
  isPlayer = false
): AllianceState | null {
  for (let i = 0; i < alliances.length; i++) {
    const a = alliances[i];
    if (isPlayer ? a.playerMember : a.memberIds.includes(carrierId)) return a;
  }
  return null;
}

export function canJoinAlliance(
  brandRating: number,
  otpPct: number,
  alliance: AllianceState
): { ok: boolean; reason?: 'ratingTooLow' | 'otpTooLow' } {
  if (brandRating < alliance.minBrandRating) return { ok: false, reason: 'ratingTooLow' };
  if (otpPct < PARTNER_MIN_OTP) return { ok: false, reason: 'otpTooLow' };
  return { ok: true };
}

export function joinAlliance(
  alliances: AllianceState[],
  allianceId: AllianceId,
  brandRating: number,
  otpPct: number,
  day: number
): { ok: boolean; reason?: 'notFound' | 'ratingTooLow' | 'otpTooLow'; alliances: AllianceState[] } {
  const target = alliances.find((a) => a.id === allianceId);
  if (!target) return { ok: false, reason: 'notFound', alliances };
  const elig = canJoinAlliance(brandRating, otpPct, target);
  if (!elig.ok) return { ok: false, reason: elig.reason, alliances };
  return {
    ok: true,
    alliances: alliances.map((a) => ({
      ...a,
      playerMember: a.id === allianceId,
      joinedDay: a.id === allianceId ? day : undefined,
    })),
  };
}

export function leaveAlliance(alliances: AllianceState[]): AllianceState[] {
  return alliances.map((a) => ({ ...a, playerMember: false, joinedDay: undefined, jointVenturePartners: [] }));
}

/**
 * Compute gateway-specific O&D feed multiplier replacing legacy flat scalar `partnerTransferBoost`.
 * Feed only flows across shared gateway hubs where BOTH player and partner operate!
 * Alliance feed requires `brandRating >= 3.8` and `otpPct >= 82`.
 */
export function computeGatewayPartnerFeed(params: {
  playerStations: Set<string>;
  playerRating: number;
  playerOtpPct: number;
  partnerships: Record<string, PartnershipTier>;
  rivals: Rival[];
  alliances: AllianceState[];
}): GatewayFeedResult {
  const { playerStations, playerRating, playerOtpPct, partnerships, rivals, alliances } = params;
  const gatewayBoostsByAirport: Record<string, number> = {};
  const eligiblePartners: GatewayFeedResult['eligiblePartners'] = [];

  const playerAlliance = getAllianceForCarrier(alliances, 'PLAYER', true);
  const allianceQualified =
    !!playerAlliance &&
    playerRating >= (playerAlliance.minBrandRating || ALLIANCE_BRAND_MIN_RATING) &&
    playerOtpPct >= PARTNER_MIN_OTP;
  const blockedLowRating = !!playerAlliance && !allianceQualified;

  let weightedSum = 0;

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    if (rv.bankrupt) continue;
    const isAllied = allianceQualified && !!playerAlliance && playerAlliance.memberIds.includes(rv.id);
    const pTier = partnerships[rv.id];
    const effectiveTier: PartnershipTier | 'alliance' | null = isAllied
      ? 'alliance'
      : pTier ?? null;
    if (!effectiveTier) continue;

    // Collect shared gateway stations
    const shared = new Set<string>();
    if (playerStations.has(rv.hub)) shared.add(rv.hub);
    const rts = rv.routes || [];
    for (let j = 0; j < rts.length; j++) {
      if (playerStations.has(rts[j].from)) shared.add(rts[j].from);
      if (playerStations.has(rts[j].to)) shared.add(rts[j].to);
    }
    if (shared.size === 0) continue;

    const perGwBoost = effectiveTier === 'alliance' ? 0.11 : effectiveTier === 'codeshare' ? 0.08 : 0.045;
    const capBoost = effectiveTier === 'alliance' ? 0.28 : effectiveTier === 'codeshare' ? 0.22 : 0.12;
    const pBoost = Math.min(capBoost, shared.size * perGwBoost * 0.55);
    weightedSum += pBoost;

    for (const gw of shared) {
      gatewayBoostsByAirport[gw] = Math.min(
        0.55,
        Math.round(((gatewayBoostsByAirport[gw] || 0) + perGwBoost * 0.55) * 1000) / 1000
      );
    }

    eligiblePartners.push({ rivalId: rv.id, tier: effectiveTier, gatewayCount: shared.size });
  }

  return {
    totalFeedMultiplier: Math.round((1 + Math.min(0.65, weightedSum)) * 1000) / 1000,
    gatewayBoostsByAirport,
    eligiblePartners,
    blockedLowRating,
  };
}

/**
 * Assign real physical aircraft types to an AI rival matching its strategy,
 * route lengths, hub runway length, and freighter status.
 */
export function assignPhysicalRivalFleet(
  rival: Pick<Rival, 'id' | 'iata' | 'strategy' | 'hub' | 'fleetCount' | 'routes'>,
  aircraftCatalog: readonly AircraftTypeRef[],
  airports: Record<string, AirportRef>,
  isCargoCarrier = false,
  rng: () => number = Math.random
): PhysicalRivalAircraft[] {
  const hubAp = airports[rival.hub];
  const minRw = hubAp ? hubAp.runwayM : 2600;
  const count = Math.max(1, Math.min(180, Math.round(rival.fleetCount || 8)));

  // Pick eligible types matching cargo/pax, strategy, and hub runway
  const candidates = aircraftCatalog.filter((tp) => {
    if (isCargoCarrier ? !tp.isFreighter : !!tp.isFreighter) return false;
    if (tp.minRunwayM > minRw) return false;
    if (isCargoCarrier) return true;
    if (rival.strategy === 'regional') return tp.category === 'regional' || tp.maxSeats <= 145;
    if (rival.strategy === 'ulcc') return tp.category === 'narrow' && tp.maxSeats >= 150 && tp.maxSeats <= 235;
    if (rival.strategy === 'hub_connector') return tp.category === 'narrow' || tp.category === 'wide';
    return tp.category === 'regional' || tp.category === 'narrow' || tp.category === 'wide';
  });

  const pool = candidates.length > 0 ? candidates : aircraftCatalog.filter((t) => (isCargoCarrier ? !!t.isFreighter : !t.isFreighter));
  if (pool.length === 0) return [];

  // Select 1–3 realistic core types per carrier (fleet discipline)
  const coreCount = rival.strategy === 'ulcc' ? 1 : Math.min(3, Math.max(1, Math.ceil(count / 18)));
  const coreTypes: AircraftTypeRef[] = [];
  for (let i = 0; i < coreCount; i++) {
    const pick = pool[Math.floor(rng() * pool.length)];
    if (!coreTypes.some((c) => c.id === pick.id)) coreTypes.push(pick);
  }
  if (coreTypes.length === 0) coreTypes.push(pool[0]);

  const fleet: PhysicalRivalAircraft[] = [];
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let i = 0; i < count; i++) {
    const tp = coreTypes[i % coreTypes.length];
    const age = Math.round((1.2 + rng() * 14.5) * 10) / 10;
    const engId = tp.compatibleEngines?.[0] || 'std';
    const suf =
      letters[Math.floor(rng() * letters.length)] +
      letters[Math.floor(rng() * letters.length)] +
      letters[Math.floor(rng() * letters.length)];
    fleet.push({
      reg: `${rival.iata || 'RV'}-${suf}`,
      typeId: tp.id,
      engineId: engId,
      ageYears: age,
      condition: Math.round(Math.max(58, 96 - age * 2.1 + (rng() * 8 - 4))),
      flightHours: Math.round(age * (2400 + rng() * 900)),
      isFreighter: !!tp.isFreighter,
    });
  }
  return fleet;
}

/** Liquidate physical rival airframes into discounted used-market listings on bankruptcy/retirement. */
export function liquidateRivalFleetToUsedMarket(
  rivalName: string,
  fleet: PhysicalRivalAircraft[],
  aircraftMap: Record<string, AircraftTypeRef>,
  nextIdFn: (prefix: string) => string,
  maxListings = 5,
  discountFactor = 0.78
): UsedAircraft[] {
  const listings: UsedAircraft[] = [];
  const slice = fleet.slice(0, Math.max(1, maxListings));
  for (let i = 0; i < slice.length; i++) {
    const ac = slice[i];
    const tp = aircraftMap[ac.typeId];
    if (!tp) continue;
    const price =
      Math.round(
        (tp.listPrice * Math.max(0.2, (0.72 - ac.ageYears * 0.036) * discountFactor)) / 50000
      ) * 50000;
    listings.push({
      id: nextIdFn('used'),
      typeId: tp.id,
      engineId: ac.engineId,
      ageYears: ac.ageYears,
      condition: ac.condition,
      flightHours: ac.flightHours,
      price,
      cabin: cabinPreset(tp, 'hybrid'),
      fromBankrupt: rivalName,
    });
  }
  return listings;
}

const STARTUP_PREFIXES = ['Nova', 'Velo', 'Apex', 'Terra', 'Meridian', 'Aero', 'Pulse', 'Strata', 'Solar', 'Zephyr'];
const STARTUP_SUFFIXES = ['Air', 'Jet', 'Connect', 'Express', 'Wings', 'Lines', 'Hop'];
const STARTUP_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#6366f1'];

/** Spawn a dynamic VC-backed startup entrant in an underserved or post-bankruptcy hub. */
export function spawnStartupEntrant(params: {
  id: string;
  hubCode: string;
  targetAirports: string[];
  strategy?: 'ulcc' | 'regional';
  rng?: () => number;
}): Rival {
  const rng = params.rng ?? Math.random;
  const strategy = params.strategy ?? (rng() > 0.45 ? 'ulcc' : 'regional');
  const p = STARTUP_PREFIXES[Math.floor(rng() * STARTUP_PREFIXES.length)];
  const s = STARTUP_SUFFIXES[Math.floor(rng() * STARTUP_SUFFIXES.length)];
  const name = `${p} ${s}`;
  const iata = (p[0] + s[0]).toUpperCase();
  const color = STARTUP_COLORS[Math.floor(rng() * STARTUP_COLORS.length)];

  const seen = new Set<string>();
  const routes: Rival['routes'] = [];
  for (let i = 0; i < params.targetAirports.length && routes.length < 8; i++) {
    const dest = params.targetAirports[i];
    if (dest === params.hubCode) continue;
    const pk = pairKey(params.hubCode, dest);
    if (seen.has(pk)) continue;
    seen.add(pk);
    routes.push({ from: params.hubCode, to: dest, freq: 1, weeklyProfit: 0 });
  }

  return {
    id: params.id,
    name,
    iata,
    color,
    hub: params.hubCode,
    strategy,
    priceIndex: strategy === 'ulcc' ? 0.78 : 0.9,
    quality: strategy === 'ulcc' ? 0.66 : 0.76,
    cash: 18_000_000,
    fleetCount: Math.max(3, Math.min(8, routes.length)),
    targetRoutes: Math.max(8, routes.length + 4),
    weeklyProfit: 0,
    totalPaxWeek: 0,
    lossStreaks: {},
    bankrupt: false,
    bankruptStreak: 0,
    routes,
    priceWars: {},
  };
}
