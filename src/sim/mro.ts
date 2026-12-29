/**
 * Phase 2.6 Fleet Family Commonality, Secondary Operating Bases (`ac.baseCode`),
 * MRO Hangar Bases (`-30%` cost / `-40%` downtime) & Heavy Structural D-Check (`22,000 FH`).
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { sizeCategory } from './cabin';
import type {
  Aircraft,
  AircraftTypeRef,
  AirportRef,
  FleetCommonalityResult,
  GameState,
  MroHangar,
  Route,
} from './types';

export const A_CHECK_INTERVAL_FH = 500;
export const C_CHECK_INTERVAL_FH = 3500;
export const D_CHECK_INTERVAL_FH = 22000;

/** Infer CCQ / aircraft family key for commonality math. */
export function getFamilyKey(tp: AircraftTypeRef | null | undefined): string {
  if (!tp) return 'unknown';
  if (tp.ccqGroup) return tp.ccqGroup;
  if (tp.familyId) return tp.familyId;
  const id = tp.id.toLowerCase();
  if (id.startsWith('a318') || id.startsWith('a319') || id.startsWith('a320') || id.startsWith('a321')) {
    return 'A320_FAM';
  }
  if (id.startsWith('a33') || id.startsWith('a34') || id.startsWith('a35')) return 'A330_A350_CCQ';
  if (id.startsWith('a220')) return 'A220';
  if (id.startsWith('a380')) return 'A380';
  if (id.startsWith('b73') || id.startsWith('b37') || id.startsWith('b38') || id.startsWith('b39') || id.startsWith('b3x')) {
    return 'B737_FAM';
  }
  if (id.startsWith('b75') || id.startsWith('b76')) return 'B757_B767_CCQ';
  if (id.startsWith('b77') || id.startsWith('b78')) return 'B777_B787_CCQ';
  if (id.startsWith('b74')) return 'B747';
  if (id.startsWith('atr')) return 'ATR';
  if (id.startsWith('e17') || id.startsWith('e19')) return 'EJET';
  if (id.startsWith('crj')) return 'CRJ';
  if (id.startsWith('q400') || id.startsWith('dh8')) return 'DASH8';
  return tp.manufacturer.toUpperCase() + '_' + tp.category.toUpperCase();
}

/**
 * Compute fleet family commonality efficiency curve:
 *  - Disciplined 1–2 family fleet (each >= 3 aircraft): up to `-12%` maintenance/spares (`0.88`)
 *    and lower reserve crew ratio (`0.08–0.10`).
 *  - Fragmented fleet with orphan `<3`-plane sub-fleets: up to `+18%` complexity overhead (`1.18`)
 *    and higher reserve crew ratio (`up to 0.22`).
 */
export function computeFleetCommonality(
  state: Pick<GameState, 'fleet'>,
  aircraftMap: Record<string, AircraftTypeRef>
): FleetCommonalityResult {
  const fleet = state.fleet || [];
  if (fleet.length === 0) {
    return {
      familyCounts: {},
      uniqueFamilies: 0,
      dominantFamily: null,
      fragmentedSubFleets: [],
      maintCostMult: 1.0,
      reserveCrewRatio: 0.12,
      sparesDiscountPct: 0,
    };
  }

  const familyCounts: Record<string, number> = {};
  for (let i = 0; i < fleet.length; i++) {
    const tp = aircraftMap[fleet[i].typeId];
    const fk = getFamilyKey(tp);
    familyCounts[fk] = (familyCounts[fk] || 0) + 1;
  }

  const keys = Object.keys(familyCounts);
  const uniqueFamilies = keys.length;
  let dominantFamily: string | null = null;
  let maxCount = 0;
  const fragmentedSubFleets: string[] = [];

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const c = familyCounts[k];
    if (c > maxCount) {
      maxCount = c;
      dominantFamily = k;
    }
    if (c < 3 && uniqueFamilies > 1) {
      fragmentedSubFleets.push(k);
    }
  }

  let maintMult = 1.0;
  let reserveCrewRatio = 0.12;

  if (uniqueFamilies === 1) {
    // Pure single-family fleet: reward scale up to -12%
    const scaleBonus = Math.min(0.12, fleet.length >= 3 ? 0.08 + Math.min(0.04, (fleet.length - 3) * 0.01) : 0.04);
    maintMult = 1.0 - scaleBonus;
    reserveCrewRatio = fleet.length >= 3 ? 0.08 : 0.1;
  } else if (uniqueFamilies === 2 && fragmentedSubFleets.length === 0) {
    maintMult = 0.92;
    reserveCrewRatio = 0.1;
  } else {
    // Complexity penalty for extra families beyond 2 + fragmented <3-plane sub-fleets
    const extraFamPenalty = Math.max(0, uniqueFamilies - 2) * 0.032;
    const orphanPenalty = fragmentedSubFleets.length * 0.038;
    const scaleOffset = maxCount >= 8 ? -0.04 : maxCount >= 5 ? -0.02 : 0;
    maintMult = Math.max(0.88, Math.min(1.18, 1.0 + extraFamPenalty + orphanPenalty + scaleOffset));
    reserveCrewRatio = Math.max(
      0.08,
      Math.min(0.22, 0.1 + Math.max(0, uniqueFamilies - 2) * 0.02 + fragmentedSubFleets.length * 0.018)
    );
  }

  maintMult = Math.round(maintMult * 1000) / 1000;
  reserveCrewRatio = Math.round(reserveCrewRatio * 1000) / 1000;
  const sparesDiscountPct = Math.round((1.0 - maintMult) * 100);

  return {
    familyCounts,
    uniqueFamilies,
    dominantFamily,
    fragmentedSubFleets,
    maintCostMult: maintMult,
    reserveCrewRatio,
    sparesDiscountPct,
  };
}

/**
 * Determine whether an aircraft avoids overnight layover surcharge on a route
 * thanks to its assigned operating base (`ac.baseCode`) or airline secondary bases.
 */
export function hasOperatingBaseCoverage(
  ac: Pick<Aircraft, 'baseCode'>,
  route: Pick<Route, 'from' | 'to'>,
  state: Pick<GameState, 'airline' | 'secondaryBases'>
): boolean {
  const home = state.airline.hubCode;
  if (route.from === home || route.to === home) return true;
  if (ac.baseCode && (route.from === ac.baseCode || route.to === ac.baseCode)) return true;
  const sec = state.secondaryBases || [];
  return sec.includes(route.from) || sec.includes(route.to);
}

/** Quote building or expanding an MRO Hangar bay at an airport. */
export function computeHangarBuildQuote(
  airport: AirportRef,
  bayKind: 'narrow' | 'wide',
  count = 1
): { cost: number; dailyOpCost: number; bayKind: 'narrow' | 'wide'; count: number } {
  const n = Math.max(1, Math.min(6, Math.floor(count)));
  const locMult = airport.trafficTier >= 3 ? 1.15 : airport.trafficTier === 2 ? 1.0 : 0.85;
  const perBayCost = bayKind === 'wide' ? 9_500_000 : 4_200_000;
  const perBayDaily = bayKind === 'wide' ? 4200 : 2100;
  return {
    cost: Math.round(perBayCost * n * locMult),
    dailyOpCost: Math.round(perBayDaily * n * locMult),
    bayKind,
    count: n,
  };
}

/** Check whether the airline owns an eligible MRO hangar bay for this aircraft. */
export function hasEligibleMroHangar(
  state: Pick<GameState, 'mroHangars'>,
  ac: Pick<Aircraft, 'baseCode'>,
  acType: AircraftTypeRef
): MroHangar | null {
  const hangars = state.mroHangars;
  if (!hangars) return null;
  const isWide = sizeCategory(acType) === 'wide';

  // Prefer aircraft's assigned base first
  const candidates = [ac.baseCode, ...Object.keys(hangars).filter((c) => c !== ac.baseCode)];
  for (let i = 0; i < candidates.length; i++) {
    const code = candidates[i];
    const h = code ? hangars[code] : undefined;
    if (!h) continue;
    if (isWide ? h.wideBays > 0 : h.narrowBays > 0 || h.wideBays > 0) {
      return h;
    }
  }
  return null;
}

/**
 * Quote an A-Check, C-Check, or heavy structural D-Check (`22,000 FH`).
 * Own MRO hangar reduces cost by ~30% and grounded downtime by ~40%.
 */
export function computeCheckQuote(
  ac: Aircraft,
  acType: AircraftTypeRef,
  kind: 'A' | 'C' | 'D',
  hasOwnHangar: boolean,
  commonalityMaintMult = 1.0
): { cost: number; groundedDays: number; conditionGain: number; inHouse: boolean } {
  const sc = sizeCategory(acType);
  const sizeMult = sc === 'wide' ? 2.2 : sc === 'narrow' ? 1.0 : 0.65;

  const baseCost = kind === 'D' ? 1_650_000 : kind === 'C' ? 240_000 : 28_000;
  const baseDays = kind === 'D' ? 10 : kind === 'C' ? 2 : 0;

  const hangarCostMult = hasOwnHangar ? 0.7 : 1.0;
  const hangarDaysMult = hasOwnHangar ? 0.6 : 1.0;

  const cost = Math.round(baseCost * sizeMult * hangarCostMult * commonalityMaintMult);
  const groundedDays = baseDays > 0 ? Math.max(1, Math.round(baseDays * hangarDaysMult)) : 0;
  const conditionGain = kind === 'D' ? 100 : kind === 'C' ? 100 : 14;

  return {
    cost,
    groundedDays,
    conditionGain,
    inHouse: hasOwnHangar,
  };
}
