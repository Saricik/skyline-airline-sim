/**
 * Phase 2.5 Hourly Airport Slot Coordination (IATA Level 1–3),
 * 80/20 Use-It-Or-Lose-It Compliance, Continuous MCT Connection Utility Curve,
 * Hourly Bank Congestion & Terminal/Contact-Gate Co-Investment.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { getAirportSlotLevel as getCanonicalSlotLevel } from '../data/worldData';
import type {
  AirportRef,
  HourlyBankCongestion,
  SlotLevel,
  SlotPortfolio,
} from './types';

/** Classify airport into IATA Slot Tier: 1 (Open), 2 (Facilitated), 3 (Coordinated). */
export function getAirportSlotLevel(airport: AirportRef | null | undefined): SlotLevel {
  if (!airport) return 1;
  const trafficTier: 1 | 2 | 3 =
    airport.trafficTier >= 3 ? 3 : airport.trafficTier === 2 ? 2 : 1;
  return getCanonicalSlotLevel({
    code: airport.code,
    trafficTier,
    annualPaxM: airport.annualPaxM,
  });
}

/** Hourly movement capacity derived from airport slotCap. */
export function getHourlyMovementCapacity(airport: AirportRef, extraContactGates = 0): number {
  const base = Math.max(2, Math.ceil((airport.slotCap || 16) / 2.2));
  const gateLift = Math.floor(extraContactGates * 0.45);
  return Math.max(2, base + gateLift);
}

/**
 * Compute continuous Minimum Connecting Time (MCT) connection utility.
 *
 * - MCT ranges from 45m (Tier-1 domestic) to 90m (Tier-3 international), plus +12m at remote stands.
 * - `waitMin < mct`: steep misconnect risk & negative utility penalty.
 * - `waitMin in [mct, mct + 150]`: peak business/hub transfer utility window.
 * - `waitMin in (mct + 150, 300]`: moderate decay.
 * - `waitMin > 300`: steep layover decay.
 */
export function computeMctConnectionUtility(
  waitMin: number,
  airportTier: number,
  isIntl: boolean,
  contactGate = true
): {
  mctMin: number;
  utilityDelta: number;
  misconnectRisk: number;
  band: 'illegal' | 'peak' | 'acceptable' | 'long';
} {
  const baseMct =
    airportTier >= 3
      ? isIntl
        ? 90
        : 60
      : airportTier === 2
        ? isIntl
          ? 70
          : 50
        : 45;
  const mctMin = baseMct + (contactGate ? 0 : 12);

  if (waitMin < mctMin) {
    const shortfall = mctMin - Math.max(0, waitMin);
    const misconnectRisk = Math.min(0.95, 0.25 + (shortfall / Math.max(15, mctMin)) * 0.7);
    const utilityDelta = Math.max(-2.4, -0.6 - (shortfall / 30) * 0.65);
    return {
      mctMin,
      utilityDelta: Math.round(utilityDelta * 1000) / 1000,
      misconnectRisk: Math.round(misconnectRisk * 1000) / 1000,
      band: 'illegal',
    };
  }

  if (waitMin <= mctMin + 150) {
    // Smooth peak centered around mct + 35m
    const offset = Math.abs(waitMin - (mctMin + 35));
    const utilityDelta = Math.max(0.08, 0.36 - (offset / 150) * 0.24);
    return {
      mctMin,
      utilityDelta: Math.round(utilityDelta * 1000) / 1000,
      misconnectRisk: Math.max(0.01, Math.round((0.06 - ((waitMin - mctMin) / 150) * 0.05) * 1000) / 1000),
      band: 'peak',
    };
  }

  if (waitMin <= 300) {
    const frac = (waitMin - (mctMin + 150)) / Math.max(1, 300 - (mctMin + 150));
    const utilityDelta = 0.08 - frac * 0.33;
    return {
      mctMin,
      utilityDelta: Math.round(utilityDelta * 1000) / 1000,
      misconnectRisk: 0.01,
      band: 'acceptable',
    };
  }

  const overH = (waitMin - 300) / 60;
  const utilityDelta = Math.max(-2.2, -0.25 - overH * 0.42);
  return {
    mctMin,
    utilityDelta: Math.round(utilityDelta * 1000) / 1000,
    misconnectRisk: 0.005,
    band: 'long',
  };
}

/** Create an empty 24-hour slot portfolio for an airport. */
export function createSlotPortfolio(airport: AirportRef): SlotPortfolio {
  return {
    airportCode: airport.code,
    slotLevel: getAirportSlotLevel(airport),
    ownedHourly: new Array<number>(24).fill(0),
    usedHourly: new Array<number>(24).fill(0),
    leasedCostPerSlot: getSlotLeasePrice(airport, 12),
    compliant8020: true,
    weeklyUtilization: 1,
    atRiskHours: [],
  };
}

/** Peak-hour multiplier for Level 3 / Level 2 slot lease pricing. */
export function getHourlyPeakFactor(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if ((h >= 7 && h <= 10) || (h >= 16 && h <= 20)) return 1.65;
  if ((h >= 11 && h <= 15) || (h >= 21 && h <= 22)) return 1.15;
  return 0.6;
}

/** Monthly lease price per daily slot pair at a given UTC hour. */
export function getSlotLeasePrice(airport: AirportRef, hour: number): number {
  const level = getAirportSlotLevel(airport);
  if (level === 1) return 0;
  const base = level === 3 ? 28000 : 8500;
  const tierMult = Math.max(0.7, (airport.annualPaxM || 10) / 40);
  return Math.round(base * Math.min(2.2, tierMult) * getHourlyPeakFactor(hour));
}

/** Quote terminal/contact-gate co-investment cost at a secondary hub or home airport. */
export function computeTerminalCoInvestQuote(
  airport: AirportRef,
  extraGates: number
): { ok: boolean; extraGates: number; cost: number; monthlyUpkeep: number } {
  const n = Math.max(1, Math.min(20, Math.floor(extraGates)));
  const perGate = airport.trafficTier >= 3 ? 4_500_000 : airport.trafficTier === 2 ? 2_400_000 : 1_200_000;
  const cost = Math.round(perGate * n * (n >= 5 ? 0.92 : 1.0));
  const monthlyUpkeep = Math.round(n * (airport.trafficTier >= 3 ? 32000 : 18000));
  return { ok: true, extraGates: n, cost, monthlyUpkeep };
}

/**
 * Evaluate IATA 80/20 use-it-or-lose-it compliance across a portfolio's 24 hourly buckets.
 * Each owned slot represents 7 weekly movements; must operate >= 80% per hour to retain rights.
 */
export function evaluateSlotCompliance8020(portfolio: SlotPortfolio): SlotPortfolio {
  const atRiskHours: number[] = [];
  let totalOwned = 0;
  let totalUsed = 0;

  for (let h = 0; h < 24; h++) {
    const owned = Math.max(0, portfolio.ownedHourly[h] || 0);
    const used = Math.max(0, portfolio.usedHourly[h] || 0);
    if (owned > 0) {
      totalOwned += owned * 7;
      totalUsed += Math.min(owned * 7, used);
      const ratio = used / (owned * 7);
      if (ratio < 0.8) {
        atRiskHours.push(h);
      }
    }
  }

  const weeklyUtilization =
    totalOwned > 0 ? Math.round((totalUsed / totalOwned) * 1000) / 1000 : 1;
  const compliant8020 = portfolio.slotLevel < 3 || atRiskHours.length === 0;

  return {
    ...portfolio,
    weeklyUtilization,
    compliant8020,
    atRiskHours,
  };
}

/**
 * Compute hourly bank congestion & delay probability from 24-hour movement counts.
 * Tightly banked waves spike peak occupancy & delay risk; rolling hubs smooth utilization.
 */
export function computeHourlyBankCongestion(
  airport: AirportRef,
  playerHourlyDeps: Uint16Array,
  rivalDailyDeps = 0,
  extraContactGates = 0
): HourlyBankCongestion {
  const hourlyMovements = new Uint16Array(24);
  const hourlyCapacity = getHourlyMovementCapacity(airport, extraContactGates);

  // Typical diurnal bank shape for background rival movements
  const diurnal = [
    0.012, 0.01, 0.008, 0.008, 0.015, 0.032, 0.058, 0.072, 0.068, 0.056, 0.048, 0.046,
    0.052, 0.058, 0.054, 0.056, 0.066, 0.072, 0.068, 0.056, 0.042, 0.028, 0.018, 0.012,
  ];
  const hourlyOccupancyPct = new Array<number>(24);
  const hourlyDelayProb = new Array<number>(24);

  let peakHour = 7;
  let peakOccupancyPct = 0;

  for (let h = 0; h < 24; h++) {
    const rivalMov = Math.round(rivalDailyDeps * diurnal[h]);
    const totalMov = (playerHourlyDeps[h] || 0) + rivalMov;
    hourlyMovements[h] = Math.min(65535, totalMov);
    const occPct = Math.min(140, Math.round((totalMov / hourlyCapacity) * 100));
    hourlyOccupancyPct[h] = occPct;
    // Delay probability rises steeply past 75% hourly bank saturation
    const delayProb =
      occPct <= 60
        ? 0.02
        : occPct <= 85
          ? 0.02 + ((occPct - 60) / 25) * 0.1
          : Math.min(0.65, 0.12 + ((occPct - 85) / 35) * 0.38);
    hourlyDelayProb[h] = Math.round(delayProb * 1000) / 1000;

    if (occPct > peakOccupancyPct) {
      peakOccupancyPct = occPct;
      peakHour = h;
    }
  }

  return {
    hourlyMovements,
    hourlyCapacity,
    hourlyOccupancyPct,
    hourlyDelayProb,
    peakHour,
    peakOccupancyPct,
  };
}

export interface HourlySlotAvailability {
  capacity: number;
  incumbentUsed: number;
  freePoolRemaining: number;
  secondaryMarketAvailable: number;
  poolLeasePriceUsd: number;
  secondaryPriceUsd: number;
  isPeakHour: boolean;
  congested: boolean;
}

export interface SlotReclamationResult {
  portfolio: SlotPortfolio;
  reclaimedTotal: number;
  reclaimedByHour: number[];
  warningHours: number[];
  currentWeek: number;
}

const MAJOR_SLOT_CONSTRAINED_HUBS: ReadonlySet<string> = new Set([
  'LHR', 'HND', 'JFK', 'FRA', 'AMS', 'IST', 'CDG', 'DXB', 'SIN', 'ORD', 'ATL',
  'MAD', 'FCO', 'MUC', 'ZRH', 'ORY', 'LCY', 'NRT', 'PEK', 'PVG', 'ICN', 'SYD',
  'HKG', 'DOH', 'LAX', 'SFO', 'EWR', 'LGA', 'LGW', 'BCN', 'LIS', 'DUB', 'VIE',
]);

/** Secondary/reliever airports that remain affordable & open compared to congested primaries. */
const SECONDARY_OPEN_AIRPORTS: ReadonlySet<string> = new Set([
  'STN', 'LTN', 'SAW', 'BGY', 'CIA', 'HHN', 'BVA', 'CRL', 'NYO', 'GRO', 'REU',
]);

/**
 * Realistic IATA hourly slot availability model.
 * - At Level-3 hubs during peak hours (06–10, 16–20), incumbent carriers consume 88%–100%
 *   of runway/slot capacity leaving only 0–2 free pool slots, while secondary market pairs
 *   trade between $350K and $2.4M depending on hub tier and peak demand.
 * - Off-peak night windows (22–05) and Level-1/2 or secondary airports (STN, LTN, SAW, BGY)
 *   stay open and affordable.
 */
export function getHourlySlotAvailability(
  airport: AirportRef,
  hour: number,
  incumbentHourlyMovements = 0,
  playerOwnedAtHour = 0
): HourlySlotAvailability {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const level = getAirportSlotLevel(airport);
  const capacity = getHourlyMovementCapacity(airport);
  const code = (airport.code || '').toUpperCase();
  const isSecondaryOpen = SECONDARY_OPEN_AIRPORTS.has(code);
  const isMajorHub = MAJOR_SLOT_CONSTRAINED_HUBS.has(code);
  const isPeakHour = (h >= 6 && h <= 10) || (h >= 16 && h <= 20);
  const isOffPeakNight = h >= 22 || h <= 5;

  // Deterministic per-airport/hour baseline incumbent share
  let hash = 0;
  for (let i = 0; i < code.length; i++) hash = (hash * 31 + code.charCodeAt(i)) | 0;
  const jitter = ((Math.abs(hash + h * 17) % 100) / 100); // 0..0.99

  let targetIncumbentRatio: number;
  if (isSecondaryOpen) {
    targetIncumbentRatio = isPeakHour ? 0.56 + jitter * 0.16 : isOffPeakNight ? 0.14 + jitter * 0.12 : 0.36 + jitter * 0.14;
  } else if (level === 3 && (isMajorHub || airport.annualPaxM >= 35)) {
    if (isPeakHour) {
      // Peak hours consume 88%–100% of capacity
      targetIncumbentRatio = 0.88 + jitter * 0.12;
    } else if (isOffPeakNight) {
      targetIncumbentRatio = 0.22 + jitter * 0.18;
    } else {
      targetIncumbentRatio = 0.62 + jitter * 0.2;
    }
  } else if (level === 3) {
    targetIncumbentRatio = isPeakHour ? 0.74 + jitter * 0.18 : isOffPeakNight ? 0.18 + jitter * 0.15 : 0.48 + jitter * 0.18;
  } else if (level === 2) {
    targetIncumbentRatio = isPeakHour ? 0.52 + jitter * 0.18 : isOffPeakNight ? 0.12 + jitter * 0.1 : 0.32 + jitter * 0.16;
  } else {
    targetIncumbentRatio = isPeakHour ? 0.32 + jitter * 0.14 : isOffPeakNight ? 0.06 + jitter * 0.08 : 0.18 + jitter * 0.12;
  }

  const baselineIncumbent = Math.round(capacity * targetIncumbentRatio);
  let incumbentUsed = Math.min(capacity, Math.max(Math.max(0, incumbentHourlyMovements), baselineIncumbent));

  const playerOwned = Math.max(0, Math.floor(playerOwnedAtHour || 0));
  let freePoolRemaining = Math.max(0, capacity - incumbentUsed - playerOwned);

  // Enforce strict realistic 0–2 free pool slots during Level-3 peak hours at major hubs
  if (level === 3 && !isSecondaryOpen && isMajorHub && isPeakHour && freePoolRemaining > 2) {
    const capFree = Math.min(2, freePoolRemaining);
    incumbentUsed = Math.max(incumbentUsed, capacity - playerOwned - capFree);
    freePoolRemaining = capFree;
  }

  const congested = (incumbentUsed + playerOwned) / Math.max(1, capacity) >= 0.85 || freePoolRemaining <= 1;

  // Pool lease price (monthly)
  const poolLeasePriceUsd = isSecondaryOpen
    ? Math.round(getSlotLeasePrice(airport, h) * 0.42)
    : getSlotLeasePrice(airport, h);

  // Secondary market availability & pricing ($350K–$2.4M at constrained hubs)
  const secondaryMarketAvailable =
    level === 3 && !isSecondaryOpen
      ? isPeakHour
        ? Math.max(1, Math.min(4, Math.round(1 + (1 - jitter) * 3)))
        : Math.max(2, Math.min(6, Math.round(2 + (1 - jitter) * 4)))
      : level === 2
        ? 4
        : 6;

  let secondaryPriceUsd = 0;
  if (level === 3 && !isSecondaryOpen) {
    const paxFactor = Math.max(0.35, Math.min(1.0, (airport.annualPaxM || 20) / 88));
    const peakFactor = isPeakHour ? 1.0 : isOffPeakNight ? 0.35 : 0.62;
    const scarcityBonus = freePoolRemaining === 0 ? 1.18 : freePoolRemaining === 1 ? 1.05 : 0.92;
    const raw = (350_000 + paxFactor * 1_650_000) * peakFactor * scarcityBonus;
    secondaryPriceUsd = Math.round(Math.max(350_000, Math.min(2_400_000, raw)));
  } else if (isSecondaryOpen || level === 2) {
    secondaryPriceUsd = isPeakHour ? 160_000 : isOffPeakNight ? 55_000 : 95_000;
  } else {
    secondaryPriceUsd = 0;
  }

  return {
    capacity,
    incumbentUsed,
    freePoolRemaining,
    secondaryMarketAvailable,
    poolLeasePriceUsd,
    secondaryPriceUsd,
    isPeakHour,
    congested,
  };
}

/**
 * Enforce IATA 80/20 "Use-It-Or-Lose-It" slot reclamation over a 4-week rolling window.
 * If a Level-3 hourly slot bucket stays below 80% utilization for 4 consecutive weeks,
 * unused excess slots are reclaimed by the coordinator.
 */
export function reclaimUnusedSlots8020(
  portfolio: SlotPortfolio,
  currentWeek: number
): SlotReclamationResult {
  const ownedHourly = portfolio.ownedHourly.slice();
  const usedHourly = portfolio.usedHourly.slice();
  const lowUtilWeeksByHour =
    portfolio.lowUtilWeeksByHour && portfolio.lowUtilWeeksByHour.length === 24
      ? portfolio.lowUtilWeeksByHour.slice()
      : new Array<number>(24).fill(0);
  const reclaimedByHour = new Array<number>(24).fill(0);
  const warningHours: number[] = [];
  let reclaimedTotal = 0;

  if (portfolio.slotLevel < 3) {
    for (let h = 0; h < 24; h++) lowUtilWeeksByHour[h] = 0;
    return {
      portfolio: evaluateSlotCompliance8020({
        ...portfolio,
        ownedHourly,
        usedHourly,
        lowUtilWeeksByHour,
      }),
      reclaimedTotal: 0,
      reclaimedByHour,
      warningHours,
      currentWeek,
    };
  }

  for (let h = 0; h < 24; h++) {
    const owned = Math.max(0, ownedHourly[h] || 0);
    if (owned <= 0) {
      lowUtilWeeksByHour[h] = 0;
      continue;
    }
    const used = Math.max(0, usedHourly[h] || 0);
    const ratio = used / (owned * 7);

    if (ratio < 0.8) {
      lowUtilWeeksByHour[h] += 1;
      if (lowUtilWeeksByHour[h] >= 4) {
        // Keep only the minimum slots supported by 80% usage of actual operations
        const minNeeded = used > 0 ? Math.ceil(used / (7 * 0.8)) : 0;
        const reclaimCount = Math.max(1, owned - minNeeded);
        const actualReclaim = Math.min(owned, reclaimCount);
        ownedHourly[h] = Math.max(0, owned - actualReclaim);
        reclaimedByHour[h] = actualReclaim;
        reclaimedTotal += actualReclaim;
        lowUtilWeeksByHour[h] = 0;
      } else {
        warningHours.push(h);
      }
    } else {
      lowUtilWeeksByHour[h] = 0;
    }
  }

  const updated = evaluateSlotCompliance8020({
    ...portfolio,
    ownedHourly,
    usedHourly,
    lowUtilWeeksByHour,
    reclaimedTotal: (portfolio.reclaimedTotal || 0) + reclaimedTotal,
  });

  return {
    portfolio: updated,
    reclaimedTotal,
    reclaimedByHour,
    warningHours,
    currentWeek,
  };
}

