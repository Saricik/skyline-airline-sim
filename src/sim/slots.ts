/**
 * Phase 2.5 Hourly Airport Slot Coordination (IATA Level 1–3),
 * 80/20 Use-It-Or-Lose-It Compliance, Continuous MCT Connection Utility Curve,
 * Hourly Bank Congestion & Terminal/Contact-Gate Co-Investment.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type {
  AirportRef,
  HourlyBankCongestion,
  SlotLevel,
  SlotPortfolio,
} from './types';

/** Authoritative IATA Level 3 Slot-Coordinated mega-hubs & constrained city airports. */
export const LEVEL_3_SLOT_AIRPORTS = new Set<string>([
  'LHR', 'LGW', 'STN', 'LTN', 'LCY', 'MAN',
  'CDG', 'ORY', 'AMS', 'FRA', 'MUC', 'DUS', 'BER', 'HAM',
  'MAD', 'BCN', 'FCO', 'MXP', 'LIN', 'LIS', 'ZRH', 'GVA', 'VIE', 'CPH', 'BRU', 'DUB', 'ATH', 'PRG', 'WAW', 'OSL', 'ARN', 'HEL',
  'IST', 'SAW', 'AYT',
  'JFK', 'LGA', 'EWR', 'DCA', 'LAX', 'SFO', 'ORD', 'ATL', 'BOS', 'MIA', 'SEA', 'YYZ', 'MEX', 'GRU',
  'DXB', 'DOH', 'AUH', 'TLV', 'CAI', 'JNB',
  'HND', 'NRT', 'ICN', 'PEK', 'PKX', 'PVG', 'SHA', 'CAN', 'HKG', 'TPE', 'SIN', 'BKK', 'KUL', 'DEL', 'BOM', 'CGK', 'MNL', 'SGN', 'SYD', 'MEL',
]);

/** Classify airport into IATA Slot Tier: 1 (Open), 2 (Facilitated), 3 (Coordinated). */
export function getAirportSlotLevel(airport: AirportRef | null | undefined): SlotLevel {
  if (!airport) return 1;
  if (airport.slotLevel === 1 || airport.slotLevel === 2 || airport.slotLevel === 3) {
    return airport.slotLevel;
  }
  if (LEVEL_3_SLOT_AIRPORTS.has(airport.code)) return 3;
  if (airport.trafficTier >= 2 || (airport.annualPaxM || 0) >= 2.5) return 2;
  return 1;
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
