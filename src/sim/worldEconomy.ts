/**
 * Phase 3.2 Asynchronous 7-Region Business Cycles, Secular Connectivity Drift,
 * Low-Fare Latent Demand Stimulation & Procedural World Events / 90-Day Forecast Calendar.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { pairKey } from './indexes';
import type { AirportRef } from './types';

export type MacroRegionKey = 'EU' | 'NA' | 'AS' | 'ME' | 'SA' | 'AF' | 'OC';

export const MACRO_REGIONS: readonly MacroRegionKey[] = ['EU', 'NA', 'AS', 'ME', 'SA', 'AF', 'OC'];

const ME_COUNTRIES = new Set(['AE', 'QA', 'SA', 'KW', 'OM', 'BH', 'EG', 'IL', 'JO', 'LB', 'IR', 'IQ']);

export interface RegionCycleState {
  region: MacroRegionKey;
  demandIndex: number;
  momentum: number;
  phase: 'boom' | 'steady' | 'soft';
  growthTrendAnnual: number;
}

export interface CorridorStimulation {
  pairKey: string;
  /** Current additive stimulation ratio (0..0.35 = +0%..+35%) */
  bonusRatio: number;
  daysActive: number;
  daysRemaining: number;
}

export type ProceduralEventKind =
  | 'olympics'
  | 'championship'
  | 'hajj'
  | 'tech_expo'
  | 'lunar_new_year'
  | 'engine_ad'
  | 'atc_strike'
  | 'volcanic_ash'
  | 'refinery_spike';

export interface ProceduralWorldEvent {
  id: string;
  kind: ProceduralEventKind;
  scheduled: boolean;
  region: MacroRegionKey | null;
  hubCode?: string;
  engineFamily?: string;
  startDay: number;
  durationDays: number;
  demandMult: number;
  fuelMult: number;
  delayBoost: number;
  titleKey: string;
  params: Record<string, string | number>;
}

/** Map an airport to its 7-region macro cycle bucket (`ME` separated from `AS`/`AF`). */
export function getAirportRegionMacroKey(ap: AirportRef): MacroRegionKey {
  if (ME_COUNTRIES.has(ap.country)) return 'ME';
  if (ap.region === 'EU' || ap.region === 'NA' || ap.region === 'AS' || ap.region === 'SA' || ap.region === 'AF' || ap.region === 'OC') {
    return ap.region;
  }
  return 'EU';
}

export function createInitialRegionalEconomy(): Record<MacroRegionKey, RegionCycleState> {
  const baseTrend: Record<MacroRegionKey, number> = {
    EU: 0.018,
    NA: 0.022,
    AS: 0.042,
    ME: 0.046,
    SA: 0.028,
    AF: 0.038,
    OC: 0.024,
  };
  const out = {} as Record<MacroRegionKey, RegionCycleState>;
  for (let i = 0; i < MACRO_REGIONS.length; i++) {
    const r = MACRO_REGIONS[i];
    out[r] = {
      region: r,
      demandIndex: 1.0,
      momentum: 0,
      phase: 'steady',
      growthTrendAnnual: baseTrend[r],
    };
  }
  return out;
}

/** Step all 7 regional cycles asynchronously (independent mean-reverting AR(1) shocks). */
export function stepRegionalEconomy(
  cycles: Record<MacroRegionKey, RegionCycleState>,
  rng: () => number = Math.random
): Record<MacroRegionKey, RegionCycleState> {
  const next = {} as Record<MacroRegionKey, RegionCycleState>;
  for (let i = 0; i < MACRO_REGIONS.length; i++) {
    const r = MACRO_REGIONS[i];
    const cur = cycles[r];
    const shock = (rng() - 0.5) * 0.018;
    const momentum = cur.momentum * 0.82 + shock;
    const drift = cur.growthTrendAnnual / 365;
    const meanPull = (1.0 - cur.demandIndex) * 0.028;
    const demandIndex = Math.max(0.82, Math.min(1.24, cur.demandIndex + momentum * 0.4 + drift + meanPull));
    next[r] = {
      ...cur,
      demandIndex: Math.round(demandIndex * 1000) / 1000,
      momentum: Math.round(momentum * 10000) / 10000,
      phase: demandIndex >= 1.06 ? 'boom' : demandIndex <= 0.94 ? 'soft' : 'steady',
    };
  }
  return next;
}

export function getRegionalDemandMult(
  cycles: Record<MacroRegionKey, RegionCycleState>,
  fromAp: AirportRef,
  toAp: AirportRef
): number {
  const rA = cycles[getAirportRegionMacroKey(fromAp)]?.demandIndex ?? 1.0;
  const rB = cycles[getAirportRegionMacroKey(toAp)]?.demandIndex ?? 1.0;
  return Math.round(((rA + rB) * 0.5) * 1000) / 1000;
}

/**
 * Secular connectivity-driven tourism/trade growth: sustained airline service gently
 * boosts secondary airport `tourism` and `gdp` over multi-year horizons.
 */
export function applyConnectivityGrowth(
  ap: AirportRef,
  dailyDepartures: number,
  daysElapsed = 30
): { tourismDelta: number; gdpDelta: number } {
  if (dailyDepartures <= 0 || daysElapsed <= 0) return { tourismDelta: 0, gdpDelta: 0 };
  const scale = Math.min(1.0, Math.sqrt(dailyDepartures) / 10) * (daysElapsed / 365);
  // Secondary/emerging airports grow noticeably faster when newly connected
  const tierFactor = ap.trafficTier === 1 ? 1.4 : ap.trafficTier === 2 ? 1.0 : 0.35;
  const tourismDelta = Math.round(0.018 * scale * tierFactor * 10000) / 10000;
  const gdpDelta = Math.round(0.011 * scale * tierFactor * 10000) / 10000;
  return { tourismDelta, gdpDelta };
}

/**
 * Low-Fare Latent Demand Stimulation:
 * Aggressive ULCC pricing (`fare < 0.78 * refFare`) or opening an unserved corridor
 * stimulates `+15%..+35%` additional leisure traffic ramping up over 60–90 days.
 */
export function updateCorridorStimulation(
  current: Record<string, CorridorStimulation>,
  from: string,
  to: string,
  ecoFare: number,
  refEcoFare: number,
  wasUnserved: boolean
): CorridorStimulation {
  const pk = pairKey(from, to);
  const priceRatio = ecoFare / Math.max(1, refEcoFare);
  const ulccActive = priceRatio < 0.78;
  const existing = current[pk];

  const targetBonus = ulccActive
    ? Math.min(0.35, 0.15 + Math.max(0, 0.78 - priceRatio) * 0.9)
    : wasUnserved
      ? 0.15
      : 0;

  if (!existing && targetBonus <= 0) {
    return { pairKey: pk, bonusRatio: 0, daysActive: 0, daysRemaining: 0 };
  }

  const prevBonus = existing?.bonusRatio ?? 0;
  const prevDays = existing?.daysActive ?? 0;

  let nextBonus = prevBonus;
  let nextDaysActive = prevDays;
  let nextDaysRem = existing?.daysRemaining ?? (targetBonus > 0 ? 75 : 0);

  if (targetBonus > 0) {
    // Ramp up smoothly over ~60 days toward targetBonus
    nextBonus = Math.min(targetBonus, prevBonus + targetBonus / 60);
    nextDaysActive += 1;
    nextDaysRem = Math.max(60, Math.min(90, nextDaysRem));
  } else {
    nextDaysRem = Math.max(0, nextDaysRem - 1);
    nextBonus = Math.max(0, prevBonus - 0.006);
  }

  const updated: CorridorStimulation = {
    pairKey: pk,
    bonusRatio: Math.round(nextBonus * 10000) / 10000,
    daysActive: nextDaysActive,
    daysRemaining: nextDaysRem,
  };
  current[pk] = updated;
  return updated;
}

export function getStimulationMultiplier(
  map: Record<string, CorridorStimulation>,
  from: string,
  to: string
): number {
  const entry = map[pairKey(from, to)];
  return entry ? 1 + entry.bonusRatio : 1.0;
}

/** Generate upcoming scheduled mega-events visible 90 days ahead in the Forecast Calendar. */
export function generateUpcomingMegaEvents(
  currentDay: number,
  horizonDays = 90,
  rng: () => number = Math.random
): ProceduralWorldEvent[] {
  const templates: {
    kind: ProceduralEventKind;
    region: MacroRegionKey;
    hubCode: string;
    durationDays: number;
    demandMult: number;
    titleKey: string;
  }[] = [
    { kind: 'olympics', region: 'EU', hubCode: 'CDG', durationDays: 16, demandMult: 1.48, titleKey: 'evOlympics' },
    { kind: 'championship', region: 'EU', hubCode: 'FRA', durationDays: 14, demandMult: 1.32, titleKey: 'evChampionship' },
    { kind: 'hajj', region: 'ME', hubCode: 'JED', durationDays: 21, demandMult: 1.65, titleKey: 'evHajj' },
    { kind: 'tech_expo', region: 'AS', hubCode: 'SIN', durationDays: 7, demandMult: 1.28, titleKey: 'evTechExpo' },
    { kind: 'tech_expo', region: 'NA', hubCode: 'LAS', durationDays: 6, demandMult: 1.34, titleKey: 'evTechExpo' },
    { kind: 'lunar_new_year', region: 'AS', hubCode: 'PEK', durationDays: 14, demandMult: 1.46, titleKey: 'evLunarNewYear' },
  ];

  const events: ProceduralWorldEvent[] = [];
  const count = Math.max(2, Math.min(4, Math.round(horizonDays / 28)));
  for (let i = 0; i < count; i++) {
    const t = templates[Math.floor(rng() * templates.length)];
    const offset = 10 + Math.floor(rng() * Math.max(10, horizonDays - 15));
    events.push({
      id: `mega_${currentDay}_${i}_${t.kind}`,
      kind: t.kind,
      scheduled: true,
      region: t.region,
      hubCode: t.hubCode,
      startDay: currentDay + offset,
      durationDays: t.durationDays,
      demandMult: t.demandMult,
      fuelMult: 1.0,
      delayBoost: 0.04,
      titleKey: t.titleKey,
      params: { hub: t.hubCode, days: t.durationDays },
    });
  }
  events.sort((a, b) => a.startDay - b.startDay);
  return events;
}

/** Generate an unscheduled operational shock (engine AD, ATC strike, volcanic ash, refinery spike). */
export function generateOperationalShock(
  currentDay: number,
  rng: () => number = Math.random
): ProceduralWorldEvent {
  const pool: Omit<ProceduralWorldEvent, 'id' | 'startDay'>[] = [
    {
      kind: 'engine_ad',
      scheduled: false,
      region: null,
      engineFamily: 'PW1100G',
      durationDays: 14,
      demandMult: 1.0,
      fuelMult: 1.0,
      delayBoost: 0.14,
      titleKey: 'evEngineAd',
      params: { engine: 'PW1100G' },
    },
    {
      kind: 'atc_strike',
      scheduled: false,
      region: 'EU',
      durationDays: 4,
      demandMult: 0.92,
      fuelMult: 1.0,
      delayBoost: 0.28,
      titleKey: 'evAtcStrike',
      params: { region: 'EU' },
    },
    {
      kind: 'volcanic_ash',
      scheduled: false,
      region: 'EU',
      durationDays: 6,
      demandMult: 0.86,
      fuelMult: 1.03,
      delayBoost: 0.25,
      titleKey: 'evVolcanicAsh',
      params: { region: 'EU' },
    },
    {
      kind: 'refinery_spike',
      scheduled: false,
      region: null,
      durationDays: 10,
      demandMult: 0.97,
      fuelMult: 1.22,
      delayBoost: 0,
      titleKey: 'evRefinerySpike',
      params: { pct: 22 },
    },
  ];
  const pick = pool[Math.floor(rng() * pool.length)];
  return {
    ...pick,
    id: `shock_${currentDay}_${pick.kind}`,
    startDay: currentDay,
  };
}

export function getForecastWithinDays(
  events: ProceduralWorldEvent[],
  currentDay: number,
  horizonDays = 90
): ProceduralWorldEvent[] {
  return events
    .filter((ev) => ev.startDay >= currentDay && ev.startDay <= currentDay + horizonDays)
    .sort((a, b) => a.startDay - b.startDay);
}
