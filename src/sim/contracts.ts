/**
 * Phase 3.3a Commercial Contracts:
 *  - PSO / EAS Regional Lifeline Subsidy Tenders (12–24m, <1,500m remote airports)
 *  - Seasonal Tour-Operator Charter Blocks (20%–60% fixed-margin seats at leisure sun airports)
 *  - Corporate B2B Travel RFPs at financial hubs (>=2x/day, lounge, >=86% OTP)
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { pairKey } from './indexes';
import type { AirportRef } from './types';

export interface PsoTender {
  id: string;
  from: string;
  to: string;
  subsidyPerFlightUsd: number;
  minWeeklyFreq: number;
  minOtpPct: number;
  termMonths: 12 | 18 | 24;
  expiresInDays: number;
  awardedToPlayer: boolean;
  remainingDays: number;
  slaBreaches: number;
}

export interface CharterBlockOffer {
  id: string;
  hub: string;
  leisureAirport: string;
  seatAllocationPct: number; // 20..60
  fixedFarePerSeatUsd: number;
  seasonDays: number;
  active: boolean;
  remainingDays: number;
}

export interface CorporateRfp {
  id: string;
  corpName: string;
  hubCode: string;
  minDailyFreq: number;
  minOtpPct: number;
  requiresLounge: boolean;
  guaranteedBizPaxPerDay: number;
  premiumFareUsd: number;
  termDays: number;
  active: boolean;
  remainingDays: number;
}

export const LEISURE_SUN_AIRPORTS = new Set<string>([
  'AYT', 'PMI', 'DLM', 'BJV', 'HER', 'RHO', 'JTR', 'CUN', 'HRG', 'SSH', 'IBZ', 'TFS', 'LPA', 'PUJ', 'MBJ', 'GZP',
]);

export const FINANCIAL_HUB_AIRPORTS = new Set<string>([
  'LHR', 'JFK', 'FRA', 'SIN', 'HND', 'ZRH', 'HKG', 'CDG', 'ORD', 'DXB', 'ICN', 'AMS', 'BOS', 'SFO',
]);

const CORP_NAMES = [
  'Helios Capital',
  'Meridian Banking Group',
  'Nordic Semi Corp',
  'Aether Pharmaceuticals',
  'Vanguard Logistics Ltd',
  'Pacific Sovereign Fund',
];

/** Generate PSO/EAS regional lifeline subsidy tenders for thin <1,500m airports. */
export function generatePsoTenders(
  airports: AirportRef[],
  hubCode: string,
  count = 6,
  rng: () => number = Math.random
): PsoTender[] {
  const hub = airports.find((a) => a.code === hubCode) || airports[0];
  if (!hub) return [];
  const remotes = airports.filter(
    (a) => a.code !== hub.code && a.country === hub.country && a.runwayM <= 1500 && a.trafficTier === 1
  );
  const pool = remotes.length >= count ? remotes : airports.filter((a) => a.code !== hub.code && a.runwayM <= 1500);
  const tenders: PsoTender[] = [];
  const used = new Set<string>();
  const terms: readonly (12 | 18 | 24)[] = [12, 18, 24];

  for (let i = 0; i < pool.length && tenders.length < count; i++) {
    const idx = Math.floor(rng() * pool.length);
    const ap = pool[idx];
    const pk = pairKey(hub.code, ap.code);
    if (used.has(pk)) continue;
    used.add(pk);
    const termMonths = terms[Math.floor(rng() * terms.length)];
    tenders.push({
      id: `pso_${hub.code}_${ap.code}_${i}`,
      from: hub.code,
      to: ap.code,
      subsidyPerFlightUsd: Math.round((3200 + rng() * 3800) / 100) * 100,
      minWeeklyFreq: 4 + Math.floor(rng() * 4), // 4..7/wk
      minOtpPct: 82 + Math.floor(rng() * 5), // 82..86%
      termMonths,
      expiresInDays: 30,
      awardedToPlayer: false,
      remainingDays: termMonths * 30,
      slaBreaches: 0,
    });
  }
  return tenders;
}

export function evaluatePsoCompliance(
  tender: PsoTender,
  weeklyFreqOperated: number,
  otpPct: number
): { compliant: boolean; payoutUsd: number } {
  const compliant = weeklyFreqOperated >= tender.minWeeklyFreq && otpPct >= tender.minOtpPct;
  const dailyFlights = weeklyFreqOperated / 7;
  return {
    compliant,
    payoutUsd: compliant ? Math.round(dailyFlights * tender.subsidyPerFlightUsd) : 0,
  };
}

/** Generate seasonal tour-operator charter block offers (20%–60% fixed-margin seats). */
export function generateCharterOffers(
  hubCode: string,
  airports: Record<string, AirportRef>,
  count = 4,
  rng: () => number = Math.random
): CharterBlockOffer[] {
  const targets = Array.from(LEISURE_SUN_AIRPORTS).filter((c) => c !== hubCode && !!airports[c]);
  const offers: CharterBlockOffer[] = [];
  for (let i = 0; i < Math.min(count, targets.length); i++) {
    const dest = targets[Math.floor(rng() * targets.length)];
    const pct = 20 + Math.floor(rng() * 5) * 10; // 20, 30, 40, 50, 60
    offers.push({
      id: `chr_${hubCode}_${dest}_${i}`,
      hub: hubCode,
      leisureAirport: dest,
      seatAllocationPct: pct,
      fixedFarePerSeatUsd: Math.round(135 + rng() * 140),
      seasonDays: 90 + Math.floor(rng() * 4) * 30,
      active: false,
      remainingDays: 0,
    });
  }
  return offers;
}

export function computeCharterDailyAllocation(
  offer: CharterBlockOffer,
  totalSeatCapacity: number
): { blockedSeats: number; guaranteedRevenueUsd: number } {
  if (!offer.active || totalSeatCapacity <= 0) return { blockedSeats: 0, guaranteedRevenueUsd: 0 };
  const blockedSeats = Math.round((totalSeatCapacity * offer.seatAllocationPct) / 100);
  return {
    blockedSeats,
    guaranteedRevenueUsd: blockedSeats * offer.fixedFarePerSeatUsd,
  };
}

/** Generate Corporate B2B Travel RFPs at major financial hubs. */
export function generateCorporateRfps(
  hubCode: string,
  count = 3,
  rng: () => number = Math.random
): CorporateRfp[] {
  const effectiveHub = FINANCIAL_HUB_AIRPORTS.has(hubCode) ? hubCode : Array.from(FINANCIAL_HUB_AIRPORTS)[0];
  const out: CorporateRfp[] = [];
  for (let i = 0; i < count; i++) {
    const corpName = CORP_NAMES[i % CORP_NAMES.length];
    out.push({
      id: `rfp_${effectiveHub}_${i}`,
      corpName,
      hubCode: effectiveHub,
      minDailyFreq: 2,
      minOtpPct: 86,
      requiresLounge: true,
      guaranteedBizPaxPerDay: 8 + Math.floor(rng() * 14),
      premiumFareUsd: Math.round(480 + rng() * 620),
      termDays: 180,
      active: false,
      remainingDays: 0,
    });
  }
  return out;
}

export function evaluateCorporateRfpEligibility(
  rfp: CorporateRfp,
  dailyFreqAtHub: number,
  otpPct: number,
  hasLoungeAtHub: boolean
): { eligible: boolean; missing: ('freq' | 'otp' | 'lounge')[] } {
  const missing: ('freq' | 'otp' | 'lounge')[] = [];
  if (dailyFreqAtHub < rfp.minDailyFreq) missing.push('freq');
  if (otpPct < rfp.minOtpPct) missing.push('otp');
  if (rfp.requiresLounge && !hasLoungeAtHub) missing.push('lounge');
  return { eligible: missing.length === 0, missing };
}

export function computeCorporateDailyBonus(
  rfp: CorporateRfp,
  eligible: boolean
): { bizPax: number; revenueUsd: number } {
  if (!rfp.active || !eligible) return { bizPax: 0, revenueUsd: 0 };
  return {
    bizPax: rfp.guaranteedBizPaxPerDay,
    revenueUsd: rfp.guaranteedBizPaxPerDay * rfp.premiumFareUsd,
  };
}
