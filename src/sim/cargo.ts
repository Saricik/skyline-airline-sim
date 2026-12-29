/**
 * Phase 3.4 Multi-Class Cargo Operations:
 *  - General Freight, Express / E-Commerce, Cold-Chain Pharma/Perishables
 *  - Optional Climate-Controlled ULD Kit refit requirement for Cold-Chain
 *  - Per-class tariff elasticity ($/kg)
 *  - 1-Stop Cargo Hub Transshipment across night-wave freighter banks
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { haversineKm } from './geo';
import type { AirportRef, WaveId } from './types';

export type CargoClass = 'general' | 'express' | 'cold_chain';

export interface CargoClassSplit {
  generalTon: number;
  expressTon: number;
  coldChainTon: number;
  totalTon: number;
}

export interface CargoTariffsPerKg {
  general: number;
  express: number;
  cold_chain: number;
}

export interface CargoKitQuote {
  cost: number;
  downtimeDays: number;
  weightPenaltyKg: number;
}

export interface MultiClassCargoEval {
  carried: CargoClassSplit;
  revenueUsd: {
    general: number;
    express: number;
    cold_chain: number;
    total: number;
  };
  loadPct: number;
  spilledTon: number;
  coldChainBlocked: boolean;
}

export interface CargoLegNode {
  routeId: string;
  from: string;
  to: string;
  distKm: number;
  remTonCap: number;
  wave: WaveId;
  hasColdChainKit: boolean;
  avgRatePerKg: number;
}

export interface CargoTransshipmentResult {
  totalTransshippedTon: number;
  totalRevenueUsd: number;
  pairsCleared: number;
  hubTonnes: Record<string, number>;
}

/** Reference cargo yields ($/kg) scaled by distance. */
export function getReferenceCargoTariffs(distKm: number): CargoTariffsPerKg {
  const baseGeneral = Math.round((0.32 + distKm * 0.00038) * 100) / 100;
  return {
    general: baseGeneral,
    express: Math.round(baseGeneral * 1.72 * 100) / 100,
    cold_chain: Math.round(baseGeneral * 2.15 * 100) / 100,
  };
}

/** Segment base cargo demand (tonnes) into General, Express/E-Commerce, and Cold-Chain. */
export function segmentCargoDemand(
  baseCargoTon: number,
  fromAp: AirportRef,
  toAp: AirportRef,
  distKm: number
): CargoClassSplit {
  const gdpAvg = ((fromAp.gdp || 0.8) + (toAp.gdp || 0.8)) * 0.5;
  const expressShare = Math.min(0.42, Math.max(0.16, 0.18 + gdpAvg * 0.12));
  const coldShare = Math.min(0.26, Math.max(0.08, distKm > 2500 ? 0.16 + gdpAvg * 0.04 : 0.1));
  const genShare = Math.max(0.32, 1 - expressShare - coldShare);

  const generalTon = Math.round(baseCargoTon * genShare * 10) / 10;
  const expressTon = Math.round(baseCargoTon * expressShare * 10) / 10;
  const coldChainTon = Math.round(baseCargoTon * coldShare * 10) / 10;

  return {
    generalTon,
    expressTon,
    coldChainTon,
    totalTon: Math.round((generalTon + expressTon + coldChainTon) * 10) / 10,
  };
}

/** Quote optional Climate-Controlled ULD Kit refit to carry Cold-Chain Pharma/Perishables. */
export function getColdChainKitQuote(isWidebody: boolean): CargoKitQuote {
  return {
    cost: isWidebody ? 1_450_000 : 620_000,
    downtimeDays: isWidebody ? 4 : 2,
    weightPenaltyKg: isWidebody ? 1100 : 480,
  };
}

/**
 * Evaluate multi-class cargo demand clearing with per-class tariff elasticity ($/kg),
 * frequency sensitivity for Express, and Cold-Chain ULD Kit gating.
 */
export function evaluateMultiClassCargo(params: {
  demand: CargoClassSplit;
  capacityTon: number;
  distKm: number;
  freq: number;
  tariffs?: Partial<CargoTariffsPerKg>;
  hasColdChainKit: boolean;
  rivalsCount?: number;
}): MultiClassCargoEval {
  const ref = getReferenceCargoTariffs(params.distKm);
  const tGen = Math.max(0.1, params.tariffs?.general ?? ref.general);
  const tExp = Math.max(0.15, params.tariffs?.express ?? ref.express);
  const tCold = Math.max(0.2, params.tariffs?.cold_chain ?? ref.cold_chain);

  const compShare = 1 / (1 + (params.rivalsCount || 0) * 0.28);
  const freqBoostExp = Math.min(1.35, 0.8 + Math.log(1 + Math.max(0.5, params.freq)) * 0.25);

  const elast = (fare: number, refFare: number, beta: number) =>
    Math.max(0.12, Math.min(1.55, Math.pow(refFare / Math.max(0.05, fare), beta)));

  const dGen = params.demand.generalTon * compShare * elast(tGen, ref.general, 1.9);
  const dExp = params.demand.expressTon * compShare * freqBoostExp * elast(tExp, ref.express, 1.25);
  const dCold = params.hasColdChainKit
    ? params.demand.coldChainTon * compShare * elast(tCold, ref.cold_chain, 0.95)
    : 0;

  // Allocate highest-yield Cold-Chain & Express first when capacity constrained
  let rem = Math.max(0, params.capacityTon);
  const cCold = Math.min(rem, dCold);
  rem -= cCold;
  const cExp = Math.min(rem, dExp);
  rem -= cExp;
  const cGen = Math.min(rem, dGen);
  rem -= cGen;

  const carriedTotal = cGen + cExp + cCold;
  const rGen = Math.round(cGen * 1000 * tGen);
  const rExp = Math.round(cExp * 1000 * tExp);
  const rCold = Math.round(cCold * 1000 * tCold);

  return {
    carried: {
      generalTon: Math.round(cGen * 10) / 10,
      expressTon: Math.round(cExp * 10) / 10,
      coldChainTon: Math.round(cCold * 10) / 10,
      totalTon: Math.round(carriedTotal * 10) / 10,
    },
    revenueUsd: {
      general: rGen,
      express: rExp,
      cold_chain: rCold,
      total: rGen + rExp + rCold,
    },
    loadPct: params.capacityTon > 0 ? Math.min(100, Math.round((carriedTotal / params.capacityTon) * 100)) : 0,
    spilledTon: Math.max(0, Math.round((dGen + dExp + dCold - carriedTotal) * 10) / 10),
    coldChainBlocked: !params.hasColdChainKit && params.demand.coldChainTon > 0,
  };
}

/**
 * 1-Stop Cargo Hub Transshipment solver across freighter networks.
 * Rewards night-wave hub banks (express parcel sortation windows).
 */
export function solveCargoHubTransshipment(params: {
  legs: CargoLegNode[];
  airports: Record<string, AirportRef>;
  baseCargoDemandFn: (from: string, to: string) => number;
}): CargoTransshipmentResult {
  const { legs, airports, baseCargoDemandFn } = params;
  const adj = new Map<string, CargoLegNode[]>();

  for (let i = 0; i < legs.length; i++) {
    const l = legs[i];
    if (l.remTonCap <= 0) continue;
    let listA = adj.get(l.from);
    if (!listA) {
      listA = [];
      adj.set(l.from, listA);
    }
    listA.push(l);
    let listB = adj.get(l.to);
    if (!listB) {
      listB = [];
      adj.set(l.to, listB);
    }
    listB.push({ ...l, from: l.to, to: l.from });
  }

  let totalTransshippedTon = 0;
  let totalRevenueUsd = 0;
  let pairsCleared = 0;
  const hubTonnes: Record<string, number> = {};
  const seen = new Set<string>();

  for (const [hubCode, spokes] of adj.entries()) {
    if (spokes.length < 2) continue;
    for (let i = 0; i < spokes.length; i++) {
      for (let j = i + 1; j < spokes.length; j++) {
        const s1 = spokes[i];
        const s2 = spokes[j];
        if (s1.to === s2.to) continue;
        const pk = s1.to < s2.to ? `${s1.to}_${s2.to}` : `${s2.to}_${s1.to}`;
        if (seen.has(pk)) continue;
        const ap1 = airports[s1.to];
        const ap2 = airports[s2.to];
        if (!ap1 || !ap2) continue;
        const directDist = haversineKm(ap1.lat, ap1.lon, ap2.lat, ap2.lon);
        const totalDist = s1.distKm + s2.distKm;
        if (totalDist > directDist * 1.55) continue;

        const bot = Math.min(s1.remTonCap, s2.remTonCap);
        if (bot <= 0) continue;
        seen.add(pk);
        pairsCleared += 1;

        const nightSortBonus = s1.wave === 'night' && s2.wave === 'night' ? 1.32 : s1.wave === s2.wave ? 1.12 : 0.85;
        const poolTon = baseCargoDemandFn(s1.to, s2.to) * 0.24 * nightSortBonus;
        const carried = Math.min(bot, Math.round(poolTon * 10) / 10);
        if (carried <= 0) continue;

        s1.remTonCap -= carried;
        s2.remTonCap -= carried;
        const throughRate = ((s1.avgRatePerKg + s2.avgRatePerKg) * 0.5) * 0.88;
        const rev = Math.round(carried * 1000 * throughRate);

        totalTransshippedTon += carried;
        totalRevenueUsd += rev;
        hubTonnes[hubCode] = Math.round(((hubTonnes[hubCode] || 0) + carried) * 10) / 10;
      }
    }
  }

  return {
    totalTransshippedTon: Math.round(totalTransshippedTon * 10) / 10,
    totalRevenueUsd,
    pairsCleared,
    hubTonnes,
  };
}
