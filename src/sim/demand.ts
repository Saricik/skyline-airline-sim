/**
 * Verbatim port of SkyLine demand math & multinomial logit choice model,
 * PLUS unified stateless `evaluateCorridorEconomics(...)` and multi-hub
 * 1-stop O&D transfer solver (fixing legacy `seenPairs[pk]` pair-locking
 * and adding rival 1-stop connecting hubs to the logit denominator).
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { evaluateCabinSpec, sizeCategory } from './cabin';
import { haversineKm } from './geo';
import { pairKey, type SimIndexes } from './indexes';
import { roundTripHours } from './turnaround';
import type {
  AircraftTypeRef,
  AirportRef,
  AncillaryConfig,
  CorridorBreakdown,
  CorridorEvalInput,
  CorridorEvalResult,
  DemandBreakdown,
  FfpTierDef,
  FfpTierId,
  GameState,
  ReferenceFares,
  Rival,
  RivalOnPair,
  Route,
  RouteDayStats,
  RoutePreview,
  TransferAllocationResult,
  WeatherCode,
} from './types';

export { pairKey };

const DEMAND_CACHE = new Map<string, DemandBreakdown>();

export function clearDemandCache(): void {
  DEMAND_CACHE.clear();
}

export const DEFAULT_FFP_TIERS: readonly FfpTierDef[] = [
  { id: 'none', setupCost: 0, dailyOpCost: 0, bizBoost: 0, milesRevPerMember: 0 },
  { id: 'basic', setupCost: 450000, dailyOpCost: 1200, bizBoost: 0.12, milesRevPerMember: 0.08 },
  { id: 'silver', setupCost: 1400000, dailyOpCost: 3400, bizBoost: 0.24, milesRevPerMember: 0.16 },
  { id: 'elite', setupCost: 3200000, dailyOpCost: 7500, bizBoost: 0.38, milesRevPerMember: 0.28 },
];

export const DEFAULT_METRO_GROUPS: readonly (readonly string[])[] = [
  ['IST', 'SAW'],
  ['LHR', 'LGW', 'STN', 'LTN'],
  ['CDG', 'ORY'],
  ['JFK', 'EWR', 'LGA'],
  ['HND', 'NRT'],
  ['PEK', 'PKX'],
  ['PVG', 'SHA'],
  ['DXB', 'AUH'],
  ['FCO', 'CIA'],
  ['MXP', 'LIN', 'BGY'],
];

export const DOW_BIZ_CURVE = [1.22, 1.18, 1.04, 1.2, 1.14, 0.64, 0.78] as const;
export const DOW_TOUR_CURVE = [0.86, 0.82, 0.85, 0.96, 1.26, 1.36, 1.28] as const;

export function getFfpTierObj(
  tierId: FfpTierId | string | undefined,
  tiers: readonly FfpTierDef[] = DEFAULT_FFP_TIERS
): FfpTierDef {
  for (let i = 0; i < tiers.length; i++) {
    if (tiers[i].id === tierId) return tiers[i];
  }
  return { id: 'none', setupCost: 0, dailyOpCost: 0, bizBoost: 0, milesRevPerMember: 0 };
}

export function getSeasonMult(climate: string | undefined, month: number): number {
  const m = ((month - 1) % 12 + 12) % 12;
  const med = [0.78, 0.8, 0.9, 1.04, 1.18, 1.32, 1.42, 1.44, 1.24, 1.04, 0.86, 0.92];
  const temp = [0.85, 0.86, 0.94, 1.04, 1.12, 1.2, 1.26, 1.24, 1.12, 1.02, 0.92, 1.08];
  const nord = [0.8, 0.84, 0.92, 0.98, 1.14, 1.32, 1.36, 1.26, 1.06, 0.92, 0.82, 0.98];
  const trop = [1.18, 1.16, 1.08, 0.96, 0.88, 0.84, 0.92, 0.94, 0.86, 0.96, 1.1, 1.26];
  const des = [1.16, 1.18, 1.14, 1.04, 0.9, 0.8, 0.78, 0.8, 0.92, 1.08, 1.18, 1.24];
  const south = [1.3, 1.26, 1.12, 0.98, 0.86, 0.8, 0.84, 0.86, 0.96, 1.08, 1.18, 1.32];
  const arr =
    climate === 'med'
      ? med
      : climate === 'nordic'
        ? nord
        : climate === 'trop'
          ? trop
          : climate === 'desert'
            ? des
            : climate === 'south'
              ? south
              : temp;
  return arr[m];
}

export function getHolidayMult(month: number, day: number): number {
  if ((month === 12 && day >= 18) || (month === 1 && day <= 5)) return 1.28;
  if ((month === 7 && day >= 10) || (month === 8 && day <= 25)) return 1.18;
  if (month === 4 && day <= 12) return 1.1;
  return 1.0;
}

export function getWeatherMult(
  regionWeather: Record<string, WeatherCode | string> | undefined,
  region: string
): { dem: number; delayProb: number; code: WeatherCode } {
  const w = (regionWeather?.[region] || 'clear') as WeatherCode;
  if (w === 'storm') return { dem: 0.9, delayProb: 0.34, code: 'storm' };
  if (w === 'snow') return { dem: 0.92, delayProb: 0.28, code: 'snow' };
  if (w === 'fog') return { dem: 0.95, delayProb: 0.24, code: 'fog' };
  if (w === 'rain') return { dem: 0.97, delayProb: 0.14, code: 'rain' };
  if (w === 'wind') return { dem: 0.98, delayProb: 0.11, code: 'wind' };
  return { dem: 1.0, delayProb: 0.04, code: 'clear' };
}

const RESORT_CODES = new Set<string>([
  'AYT', 'DLM', 'BJV', 'PMI', 'IBZ', 'HER', 'RHO', 'JTR', 'JMK', 'CHQ', 'KGS', 'CFU',
  'TFS', 'LPA', 'ACE', 'FUE', 'FAO', 'CUN', 'PUJ', 'MBJ', 'NAS', 'SJU', 'DPS', 'MLE', 'HKT',
  'NCE', 'MLA', 'LCA', 'PFO', 'DBV', 'SPU',
]);

const BILATERAL_COUNTRY_AFFINITY: Readonly<Record<string, number>> = {
  // Turkey <-> Western Europe diaspora & VFR/business
  DE_TR: 2.05, NL_TR: 1.9, AT_TR: 1.9, GB_TR: 1.28, CH_TR: 1.8, BE_TR: 1.6, FR_TR: 1.38,
  // Turkey <-> Gulf/ME
  AE_TR: 1.35, SA_TR: 1.3, QA_TR: 1.3,
  // India <-> Gulf / UK / SG / US diaspora & trade
  AE_IN: 2.5, IN_SA: 2.2, IN_QA: 2.0, IN_OM: 1.95, IN_KW: 1.85, BH_IN: 1.8,
  GB_IN: 1.75, IN_SG: 1.7, IN_US: 1.65,
  // UK <-> US / Spain / Ireland / Gulf
  GB_US: 2.25, ES_GB: 2.0, GB_IE: 2.1, AE_GB: 1.65, DE_GB: 1.4, FR_GB: 1.45,
  // France <-> Maghreb / US
  DZ_FR: 1.95, FR_MA: 1.95, FR_TN: 1.85, FR_US: 1.6,
  // Japan <-> Korea / Taiwan / US / Thailand
  JP_KR: 1.8, JP_TW: 1.75, JP_US: 1.75, JP_TH: 1.6,
  // Australia <-> NZ / SG / UK
  AU_NZ: 2.1, AU_SG: 1.8, AU_GB: 1.65,
  // Europe <-> Gulf / North America
  DE_US: 2.1, NL_US: 1.6, CH_US: 1.5, AE_DE: 1.45, AE_NL: 1.35,
  // North America regional
  CA_US: 1.65, MX_US: 1.65,
};

function getBilateralAffinity(a: AirportRef, b: AirportRef, distKm: number): { mult: number; isLeisureOrDiaspora: boolean } {
  const c1 = a.country || '';
  const c2 = b.country || '';
  if (c1 === c2) return { mult: 1.0, isLeisureOrDiaspora: false };
  const cpk = c1 < c2 ? `${c1}_${c2}` : `${c2}_${c1}`;
  let mult = BILATERAL_COUNTRY_AFFINITY[cpk] ?? 1.0;
  let isLeisureOrDiaspora = mult >= 1.5;

  const aResort = RESORT_CODES.has(a.code);
  const bResort = RESORT_CODES.has(b.code);
  if ((aResort || bResort) && distKm <= 5800) {
    const other = aResort ? b : a;
    if ((other.gdp || 0) >= 1.1) {
      mult = Math.max(mult, other.region === (aResort ? a.region : b.region) ? 1.95 : 1.55);
      isLeisureOrDiaspora = true;
    }
  }
  return { mult, isLeisureOrDiaspora };
}

function isMajorIntlGateway(ap: AirportRef): boolean {
  return (ap.trafficTier || 0) >= 3 && (ap.annualPaxM || 0) >= 18;
}

export function getBaseDemand(
  codeA: string,
  codeB: string,
  airports: Record<string, AirportRef>,
  cache: Map<string, DemandBreakdown> = DEMAND_CACHE
): DemandBreakdown {
  if (codeA === codeB) {
    return { bizSeg: 0, tourSeg: 0, eco: 0, biz: 0, first: 0, total: 0, distKm: 0 };
  }
  const k = pairKey(codeA, codeB);
  const cached = cache.get(k);
  if (cached) return cached;
  const a = airports[codeA];
  const b = airports[codeB];
  if (!a || !b) {
    return { bizSeg: 0, tourSeg: 0, eco: 0, biz: 0, first: 0, total: 0, distKm: 0 };
  }

  const distKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
  const popTerm = Math.pow(Math.max(0.12, a.pop) * Math.max(0.12, b.pop), 0.44);
  // Super-linear GDP/capita air-travel propensity (gdp^1.32) prevents large lower-GDP populations from dominating
  const gdpPropA = Math.pow(Math.max(0.2, a.gdp || 0.5), 1.32);
  const gdpPropB = Math.pow(Math.max(0.2, b.gdp || 0.5), 1.32);
  const gdpPropGeo = Math.sqrt(gdpPropA * gdpPropB);
  const wealth = Math.pow(Math.max(0.2, a.gdp || 0.5) * Math.max(0.2, b.gdp || 0.5), 0.62);
  const leisure = Math.pow(Math.max(0.2, a.tourism || 0.5) * Math.max(0.2, b.tourism || 0.5), 0.48);

  // Airport scale reflects real catchment connectivity & airline feed
  const paxTerm = Math.pow(Math.max(0.25, a.annualPaxM || 0.5) * Math.max(0.25, b.annualPaxM || 0.5), 0.24);

  const sameCountry = a.country === b.country ? 4.8 : 1.0;
  const sameRegion = a.region === b.region ? 1.12 : 1.0;
  const { mult: affinityMult, isLeisureOrDiaspora } = getBilateralAffinity(a, b, distKm);

  const distFactor =
    distKm < 240
      ? 0.48
      : distKm < 900
        ? 0.92 + (distKm - 240) / 2600
        : distKm < 2600
          ? 1.15 - (distKm - 900) / 9000
          : distKm < 6500
            ? Math.max(0.58, 0.96 - (distKm - 2600) / 10500)
            : Math.max(0.36, 0.59 - (distKm - 6500) / 26000);

  // Non-hub intercontinental decay: secondary/regional airports rarely sustain thick direct intercontinental O&D
  let gatewayMult = 1.0;
  if (a.region !== b.region && a.country !== b.country) {
    const majA = isMajorIntlGateway(a);
    const majB = isMajorIntlGateway(b);
    if (distKm > 2800 && (!majA || !majB) && !isLeisureOrDiaspora) {
      const minPax = Math.min(a.annualPaxM || 0, b.annualPaxM || 0);
      if (distKm > 3000) {
        gatewayMult = minPax < 5 ? 0.1 : minPax < 12 ? 0.14 : minPax < 15 ? 0.19 : 0.26;
      } else {
        gatewayMult = minPax < 12 ? 0.26 : 0.4;
      }
      if (!majA && !majB) {
        gatewayMult *= 0.45;
      }
    } else if (distKm > 1800 && (!majA && !majB) && !isLeisureOrDiaspora) {
      gatewayMult = 0.52;
    }
  }

  // Slight boost for major inter-hub long-haul trunks (e.g. IST<->LHR, LHR<->JFK, FRA<->JFK)
  const majorTrunkBoost =
    isMajorIntlGateway(a) && isMajorIntlGateway(b) && (a.annualPaxM || 0) >= 35 && (b.annualPaxM || 0) >= 35
      ? 1.08
      : 1.0;

  const raw = Math.max(
    4,
    Math.min(
      3600,
      popTerm *
        paxTerm *
        (0.68 * gdpPropGeo + 0.34 * leisure * Math.pow(gdpPropGeo, 0.45)) *
        distFactor *
        sameCountry *
        sameRegion *
        affinityMult *
        gatewayMult *
        majorTrunkBoost *
        6.8
    )
  );

  const bizShare = Math.min(
    0.5,
    Math.max(0.14, 0.15 + wealth * 0.19 + (distKm > 2500 ? 0.05 : 0) - leisure * 0.05)
  );
  const clsBiz = Math.min(0.26, Math.max(0.05, 0.035 + wealth * 0.095 + (distKm > 2800 ? 0.04 : 0)));
  const clsFirst = Math.min(
    0.07,
    Math.max(0.008, wealth > 1.0 && distKm > 2000 ? 0.014 + wealth * 0.025 : 0.008)
  );

  const res: DemandBreakdown = {
    total: Math.round(raw),
    bizSeg: Math.round(raw * bizShare),
    tourSeg: Math.round(raw * (1 - bizShare)),
    eco: Math.round(raw * (1 - clsBiz - clsFirst)),
    biz: Math.round(raw * clsBiz),
    first: Math.round(raw * clsFirst),
    distKm: Math.round(distKm),
  };
  cache.set(k, res);
  return res;
}

export function getBaseCargoDemandTon(
  codeA: string,
  codeB: string,
  airports: Record<string, AirportRef>
): number {
  if (!codeA || !codeB || codeA === codeB) return 0;
  const a = airports[codeA];
  const b = airports[codeB];
  if (!a || !b) return 0;
  const distKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
  const paxTerm = Math.pow(Math.max(0.2, a.annualPaxM || 0.3) * Math.max(0.2, b.annualPaxM || 0.3), 0.34);
  const trade = Math.pow(Math.max(0.35, a.gdp || 0.8) * Math.max(0.35, b.gdp || 0.8), 0.62);
  const distScale =
    distKm < 500
      ? 0.5
      : distKm < 2500
        ? 0.72 + (distKm - 500) / 7000
        : distKm < 9000
          ? 1.0 + (distKm - 2500) / 22000
          : 1.25;
  return Math.round(Math.max(10, Math.min(460, paxTerm * trade * distScale * 14)) * 10) / 10;
}

export function getReferenceFares(distKm: number): ReferenceFares {
  const eco = Math.round(48 + distKm * 0.115 + Math.pow(distKm / 1000, 0.85) * 14);
  return { eco, biz: Math.round(eco * 2.55), first: Math.round(eco * 4.4) };
}

export function getAncPerPax(anc: AncillaryConfig): number {
  return (
    anc.baggageFee * 0.42 +
    anc.seatFee * 0.32 +
    anc.wifiFee * 0.2 +
    (anc.cateringMode === 'paid' ? 6.5 : 0)
  );
}

export function getAncSatDelta(anc: AncillaryConfig): number {
  let p =
    Math.max(0, anc.baggageFee - 24) * 0.004 +
    Math.max(0, anc.seatFee - 12) * 0.006 +
    Math.max(0, anc.wifiFee - 10) * 0.005;
  if (anc.cateringMode === 'full') p -= 0.08;
  else if (anc.cateringMode === 'light') p -= 0.03;
  else p += 0.05;
  return -p;
}

export function segUtility(
  fare: number,
  refFare: number,
  segment: 'biz' | 'tour' | 'transfer' | string,
  timeBonus: number,
  comfort: number,
  rating: number,
  otpPct: number,
  loungeBonus: number,
  ancDelta: number,
  freq: number,
  ffpBoost = 0
): number {
  const pr = fare / Math.max(1, refFare);
  const effF = freq <= 6 ? freq : 6 + Math.sqrt(freq - 6);
  let u = 0;
  if (segment === 'biz') {
    u =
      -1.75 * (pr - 1.0) +
      (rating - 3.0) * 0.48 +
      loungeBonus +
      ffpBoost +
      (otpPct - 85) * 0.025 +
      (comfort - 1.0) * 2.2 +
      Math.min(0.85, Math.log(1 + effF) * 0.36) +
      timeBonus * 1.3;
  } else if (segment === 'tour') {
    u =
      -4.25 * (pr - 1.0) +
      (rating - 3.0) * 0.2 +
      ancDelta * 2.4 +
      (comfort - 1.0) * 0.9 +
      Math.min(0.45, Math.log(1 + effF) * 0.2) +
      timeBonus * 0.8;
  } else {
    u =
      -3.1 * (pr - 1.0) +
      (rating - 3.0) * 0.3 +
      (otpPct - 85) * 0.02 +
      Math.min(0.65, Math.log(1 + effF) * 0.3) +
      timeBonus;
  }
  return Math.max(-6, Math.min(6, u));
}

export function getEventDemandMult(
  state: GameState,
  airports: Record<string, AirportRef>,
  codeA: string,
  codeB: string
): number {
  const a = airports[codeA];
  const b = airports[codeB];
  if (!a || !b) return 1.0;
  const macroM = state.macro?.demandIndex ?? 1.0;
  let m =
    (getSeasonMult(a.climate, state.clock.month) + getSeasonMult(b.climate, state.clock.month)) *
    0.5 *
    getHolidayMult(state.clock.month, state.clock.dayOfMonth) *
    macroM;
  m *= Math.min(
    getWeatherMult(state.regionWeather, a.region).dem,
    getWeatherMult(state.regionWeather, b.region).dem
  );
  const events = state.activeEvents || [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (!ev.region || ev.region === a.region || ev.region === b.region) m *= ev.demandMult;
  }
  return m;
}

export function computeMetroCatchBoost(
  codeA: string,
  codeB: string,
  metroGroups: readonly (readonly string[])[] = DEFAULT_METRO_GROUPS
): number {
  let sibCount = 0;
  for (let i = 0; i < metroGroups.length; i++) {
    const g = metroGroups[i];
    if (g.includes(codeA)) {
      for (let j = 0; j < g.length; j++) if (g[j] !== codeA && g[j] !== codeB) sibCount++;
    }
    if (g.includes(codeB)) {
      for (let j = 0; j < g.length; j++) if (g[j] !== codeB && g[j] !== codeA) sibCount++;
    }
  }
  return 1.0 + Math.min(0.14, sibCount * 0.035);
}

/** Shared direct-corridor logit market share calculation for a single cabin class. */
export function computeClassLogitShare(params: {
  cls: 'eco' | 'biz' | 'first';
  fare: number;
  refFare: number;
  rating: number;
  otpPct: number;
  effComfort: number;
  bizBonus: number;
  tourBonus: number;
  loungeBonus: number;
  ancDelta: number;
  freq: number;
  ffpBizBoost: number;
  rivals: RivalOnPair[];
  rival1Stop?: RivalOnPair[];
  rivalPriceMult?: number;
}): {
  bizShare: number;
  tourShare: number;
  combinedShare: number;
  effRef: number;
} {
  const {
    cls,
    fare,
    refFare,
    rating,
    otpPct,
    effComfort,
    bizBonus,
    tourBonus,
    loungeBonus,
    ancDelta,
    freq,
    ffpBizBoost,
    rivals,
    rival1Stop,
    rivalPriceMult = 1.0,
  } = params;

  const bizF = cls === 'eco' ? 0.28 : 0.85;
  const effRef =
    refFare * (cls === 'eco' ? 1.0 : cls === 'biz' ? 0.9 + rating * 0.085 : 0.85 + rating * 0.11);

  const expPB = Math.exp(
    segUtility(fare, effRef, 'biz', bizBonus, effComfort, rating, otpPct, loungeBonus, ancDelta, freq, ffpBizBoost)
  );
  const expPT = Math.exp(
    segUtility(fare, effRef, 'tour', tourBonus, effComfort, rating, otpPct, 0, ancDelta, freq, 0)
  );

  let expSB = expPB + Math.exp(-0.55);
  let expST = expPT + Math.exp(-0.55);

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    const rvFare = refFare * rv.priceIndex * rivalPriceMult;
    expSB += Math.exp(
      segUtility(rvFare, refFare, 'biz', 0, rv.quality + 0.12, 3.0 + rv.quality * 1.4, 89, 0.1, 0, rv.freq || 2, 0)
    );
    expST += Math.exp(
      segUtility(rvFare, refFare, 'tour', 0, rv.quality + 0.1, 3.0 + rv.quality * 1.4, 89, 0, 0, rv.freq || 2, 0)
    );
  }

  // Optional 1-stop rival hubs compete in the same logit denominator with transfer penalty
  if (rival1Stop && rival1Stop.length > 0) {
    for (let i = 0; i < rival1Stop.length; i++) {
      const rv = rival1Stop[i];
      const rvFare = refFare * rv.priceIndex * rivalPriceMult * 0.92;
      expSB += Math.exp(
        segUtility(rvFare, refFare, 'biz', -0.95, rv.quality + 0.08, 3.0 + rv.quality * 1.4, 86, 0.08, 0, rv.freq || 1, 0)
      );
      expST += Math.exp(
        segUtility(rvFare, refFare, 'tour', -0.52, rv.quality + 0.06, 3.0 + rv.quality * 1.4, 86, 0, 0, rv.freq || 1, 0)
      );
    }
  }

  const bizShare = expPB / expSB;
  const tourShare = expPT / expST;
  const combinedShare = bizF * bizShare + (1 - bizF) * tourShare;
  return { bizShare, tourShare, combinedShare, effRef };
}

/**
 * Unified stateless corridor economics evaluator.
 * Used identically by `simulateDay` (expected clearing), `estimateRouteProfitRange`,
 * `previewRoute`, and `scanOpportunities` — replacing the legacy mismatch heuristic.
 */
export function evaluateCorridorEconomics(input: CorridorEvalInput): CorridorEvalResult {
  const {
    fromAp,
    toAp,
    distKm,
    aircraftType: tp,
    engine: eng,
    cabin: cab,
    freq: rawFreq,
    rivals,
    rating,
    otpPct = 92,
    fuelPrice,
    macroDemandIndex,
    eventDemandMult,
    dowBizMult = 1.0,
    dowTourMult = 1.0,
    metroCatchBoost = 1.0,
    loungeBonus = 0,
    ffpBizBoost = 0,
    baseAncPerPax,
    ancSatDelta,
    gateA,
    gateB,
    opsCharges: opsCh,
    dirPricingMult = 1.0,
    dirFuelMult = 1.0,
    dirMaintMult = 1.0,
    maintBudgetMult = 1.0,
    salMult = 1.0,
    groundTier = 'standard',
    hasRival1Stop,
  } = input;

  const f = rawFreq || 1;
  const sc = sizeCategory(tp);
  const airports: Record<string, AirportRef> = { [fromAp.code]: fromAp, [toAp.code]: toAp };
  const base = getBaseDemand(fromAp.code, toAp.code, airports);
  const ref = getReferenceFares(distKm);
  const fares = input.fares ?? ref;
  const evCab = evaluateCabinSpec(tp, cab, distKm);

  const capEco = Math.round(evCab.cabin.eco * f * 2);
  const capBiz = Math.round(evCab.cabin.biz * f * 2);
  const capFirst = Math.round(evCab.cabin.first * f * 2);
  const capTot = capEco + capBiz + capFirst;

  const legH = distKm / tp.speedKmh + 0.42;
  const fuelCost =
    (distKm * 2 * tp.fuelBurnPerKm + 2 * (tp.climbFuelL || 600)) *
    evCab.fuelWeightMult *
    (eng.fuelMult || 1.0) *
    fuelPrice *
    dirFuelMult *
    f;
  const sizeMult = sc === 'wide' ? 1.75 : sc === 'narrow' ? 1.0 : 0.65;
  const ghFeeMult = groundTier === 'self' ? 0.68 : groundTier === 'economy' ? 0.88 : 1.0;
  const apBase =
    ((fromAp.landingFee + fromAp.slotFee) * opsCh.feeModA +
      (toAp.landingFee + toAp.slotFee) * opsCh.feeModB) *
    sizeMult *
    ghFeeMult *
    f;
  const crewCost = legH * 2 * f * tp.crewPerFh * salMult;
  const maintCost = legH * 2 * f * tp.maintPerFh * maintBudgetMult * dirMaintMult * (eng.maintMult || 1.0);
  const routeGateMode = gateA === 'remote' || gateB === 'remote' ? 'remote' : 'contact';
  const hShare = Math.min(1, (roundTripHours(distKm, tp, evCab.cabin, groundTier, routeGateMode) * f) / 14);
  const leaseAlloc = (tp.monthlyLease / 30) * hShare;
  const amenityCost = tp.isFreighter ? 0 : evCab.dailyAmenityCost * hShare;

  const tonCap = (tp.cargoTon || 3.0) * 2 * f;
  const cargoDemandTon = getBaseCargoDemandTon(fromAp.code, toAp.code, airports);
  let cargoLoad = 0.7;
  let cargoRev = 0;
  let cargoRevMax = 0;

  if (tp.isFreighter) {
    const fTrade = Math.min(1.85, Math.pow(fromAp.gdp * toAp.gdp, 0.55));
    const cargoMacro = 0.72 + 0.28 * macroDemandIndex;
    const baseCargoPool = cargoDemandTon * cargoMacro * (1 / (1 + rivals.length * 0.28));
    const maxUtil = Math.min(
      0.92,
      Math.max(0.45, 0.42 + fTrade * 0.28 + (rivals.length === 0 ? 0.06 : -Math.min(0.1, rivals.length * 0.02)))
    );
    cargoLoad = Math.min(maxUtil, baseCargoPool / Math.max(1, tonCap));
    const freightYield = (0.26 + distKm * 0.00034) * (0.62 + fTrade * 0.22) * cargoMacro;
    cargoRev = Math.round(tonCap * 1000 * cargoLoad * freightYield);
    cargoRevMax = Math.round(tonCap * 1000 * freightYield);
  } else {
    const tradeF = Math.min(1.8, Math.pow(fromAp.gdp * toAp.gdp, 0.55));
    cargoLoad = Math.min(1.0, 0.42 + tradeF * 0.34);
    const bellyYield = (0.28 + distKm * 0.00048) * macroDemandIndex;
    cargoRev = Math.round(tonCap * 1000 * cargoLoad * bellyYield);
    cargoRevMax = Math.round(tonCap * 1000 * bellyYield);
  }

  const ancPer = tp.isFreighter ? 0 : baseAncPerPax * 0.45 + evCab.ancillaryPerPax;
  const fullRevPot = tp.isFreighter
    ? cargoRevMax
    : capEco * fares.eco + capBiz * fares.biz + capFirst * fares.first + cargoRev + capTot * ancPer;
  const effComfort = Math.max(0.68, Math.min(1.28, evCab.comfortMult + opsCh.remoteComfortDelta));

  const classShares = { eco: 0, biz: 0, first: 0 };

  function calcScenario(
    demMult: number,
    priceMult: number,
    rivalPriceMult: number,
    captureShares: boolean
  ): CorridorBreakdown {
    if (tp.isFreighter) {
      const fRev = Math.round(cargoRev * (0.75 + 0.25 * demMult) * priceMult);
      const fApCost = Math.round(apBase);
      const fCost = fuelCost + fApCost + opsCh.atcCost + opsCh.deicingCost + crewCost + maintCost + leaseAlloc;
      const fLf = Math.min(100, Math.round(cargoLoad * (0.78 + 0.22 * demMult) * 100));
      return {
        ecoRev: 0,
        premRev: 0,
        cargoRev: fRev,
        ancRev: 0,
        fuelCost: Math.round(fuelCost),
        airportCost: fApCost,
        atcCost: opsCh.atcCost,
        deicingCost: opsCh.deicingCost,
        curfewCost: 0,
        crewCost: Math.round(crewCost),
        maintCost: Math.round(maintCost),
        amenityCost: 0,
        leaseAlloc: Math.round(leaseAlloc),
        delayCompCost: 0,
        profit: Math.round(fRev - fCost),
        pax: 0,
        ecoPax: 0,
        bizPax: 0,
        firstPax: 0,
        cargoTonCarried: Math.round(tonCap * (fLf / 100) * 10) / 10,
        lf: fLf,
        breakEvenLF: cargoRevMax > 0 ? Math.min(100, Math.round((fCost / cargoRevMax) * 100)) : 0,
        marketSharePct: rivals.length === 0 ? 100 : Math.round((1 / (1 + rivals.length * 0.28)) * 100),
      };
    }

    const classes: readonly ('eco' | 'biz' | 'first')[] = ['eco', 'biz', 'first'];
    const caps = { eco: capEco, biz: capBiz, first: capFirst };
    const boardedByCls = { eco: 0, biz: 0, first: 0 };
    let marketDemTotal = 0;

    for (let i = 0; i < classes.length; i++) {
      const cls = classes[i];
      const bizF = cls === 'eco' ? 0.28 : 0.85;
      const dowM = bizF * dowBizMult + (1 - bizF) * dowTourMult;
      const dem = Math.round(base[cls] * eventDemandMult * dowM * metroCatchBoost * 2 * demMult);
      marketDemTotal += dem;
      if (caps[cls] <= 0 || dem <= 0) continue;

      const sRes = computeClassLogitShare({
        cls,
        fare: fares[cls] * priceMult,
        refFare: ref[cls],
        rating,
        otpPct,
        effComfort,
        bizBonus: evCab.bizBonus,
        tourBonus: evCab.tourBonus,
        loungeBonus,
        ancDelta: ancSatDelta,
        freq: f,
        ffpBizBoost,
        rivals,
        rival1Stop: hasRival1Stop,
        rivalPriceMult,
      });

      if (captureShares) {
        classShares[cls] = Math.round(sRes.combinedShare * 1000) / 1000;
      }

      const wB = Math.round(dem * bizF * sRes.bizShare);
      const wT = Math.round(dem * (1 - bizF) * sRes.tourShare);
      boardedByCls[cls] = Math.min(caps[cls], wB + wT);
    }

    const eP = boardedByCls.eco;
    const bP = boardedByCls.biz;
    const fP = boardedByCls.first;
    const totP = eP + bP + fP;
    const ecoRev = Math.round(eP * fares.eco * priceMult * dirPricingMult);
    const premRev = Math.round((bP * fares.biz + fP * fares.first) * priceMult * dirPricingMult);
    const cRev = Math.round(cargoRev * demMult);
    const ancRev = Math.round((eP * ancPer + (bP + fP) * ancPer * 0.65));
    const tax = totP * ((fromAp.taxPerPax + toAp.taxPerPax) * 0.35);
    const apCost = Math.round(apBase + tax);
    const cater = Math.round(totP * evCab.caterCostPerPax);
    const cost =
      fuelCost + apCost + opsCh.atcCost + opsCh.deicingCost + crewCost + maintCost + cater + amenityCost + leaseAlloc;
    const sharePct = marketDemTotal > 0 ? Math.min(100, Math.round((totP / marketDemTotal) * 100)) : 0;

    return {
      ecoRev,
      premRev,
      cargoRev: cRev,
      ancRev,
      fuelCost: Math.round(fuelCost),
      airportCost: apCost,
      atcCost: opsCh.atcCost,
      deicingCost: opsCh.deicingCost,
      curfewCost: 0,
      crewCost: Math.round(crewCost),
      maintCost: Math.round(maintCost + cater),
      amenityCost: Math.round(amenityCost),
      leaseAlloc: Math.round(leaseAlloc),
      delayCompCost: 0,
      profit: Math.round(ecoRev + premRev + cRev + ancRev - cost),
      pax: totP,
      ecoPax: eP,
      bizPax: bP,
      firstPax: fP,
      lf: capTot > 0 ? Math.min(100, Math.round((totP / capTot) * 100)) : 0,
      breakEvenLF: fullRevPot > 0 ? Math.min(100, Math.round((cost / fullRevPot) * 100)) : 0,
      marketSharePct: sharePct,
    };
  }

  // Vary macro/seasonal demand and rival pricing bounds through the EXACT SAME logit kernel
  const pess = calcScenario(0.72, 0.9, 0.9, false);
  const exp = calcScenario(1.0, 1.0, 1.0, true);
  const opt = calcScenario(1.28, 1.1, 1.1, false);

  return {
    distKm,
    baseDemand: {
      total: base.total * 2,
      bizSeg: base.bizSeg * 2,
      tourSeg: base.tourSeg * 2,
      eco: base.eco * 2,
      biz: base.biz * 2,
      first: base.first * 2,
      distKm: base.distKm,
    },
    refFares: ref,
    rivals,
    cabinEval: evCab,
    engine: eng,
    isCargo: !!tp.isFreighter,
    cargoTon: tp.cargoTon || 0,
    cargoDemandTon,
    gateA,
    gateB,
    opsCharges: opsCh,
    pessimistic: pess.profit,
    expected: exp.profit,
    optimistic: opt.profit,
    pessimisticBreakdown: pess,
    breakdown: exp,
    optimisticBreakdown: opt,
    fitsRange: distKm <= tp.rangeKm,
    fitsRunway: Math.min(fromAp.runwayM, toAp.runwayM) >= tp.minRunwayM,
    marketSharePct: exp.marketSharePct ?? 0,
    classShares,
  };
}

/**
 * Unified fare preview powered by the exact same `segUtility` logit kernel.
 */
export function previewCorridorFares(
  input: CorridorEvalInput,
  customFares?: Partial<ReferenceFares>,
  existingCap?: { eco: number; biz: number; first: number } | null
): RoutePreview {
  const ref = getReferenceFares(input.distKm);
  const fares: ReferenceFares = {
    eco: Math.max(20, Math.round(customFares?.eco ?? input.fares?.eco ?? ref.eco)),
    biz: Math.max(60, Math.round(customFares?.biz ?? input.fares?.biz ?? ref.biz)),
    first: Math.max(120, Math.round(customFares?.first ?? input.fares?.first ?? ref.first)),
  };

  const ev = evaluateCorridorEconomics({ ...input, fares });
  let eco = ev.breakdown.ecoPax ?? 0;
  let biz = ev.breakdown.bizPax ?? 0;
  let first = ev.breakdown.firstPax ?? 0;

  // If no seats were limited by aircraft override, compute uncapped logit demand for fare elasticity preview
  const airports: Record<string, AirportRef> = {
    [input.fromAp.code]: input.fromAp,
    [input.toAp.code]: input.toAp,
  };
  const base = getBaseDemand(input.fromAp.code, input.toAp.code, airports);
  const evCab = ev.cabinEval;
  const effComfort = Math.max(0.68, Math.min(1.28, evCab.comfortMult + input.opsCharges.remoteComfortDelta));

  if (!existingCap && !ev.isCargo) {
    const shareEco = computeClassLogitShare({
      cls: 'eco',
      fare: fares.eco,
      refFare: ref.eco,
      rating: input.rating,
      otpPct: input.otpPct ?? 92,
      effComfort,
      bizBonus: evCab.bizBonus,
      tourBonus: evCab.tourBonus,
      loungeBonus: input.loungeBonus ?? 0,
      ancDelta: input.ancSatDelta,
      freq: input.freq || 1,
      ffpBizBoost: input.ffpBizBoost ?? 0,
      rivals: input.rivals,
      rival1Stop: input.hasRival1Stop,
    });
    const shareBiz = computeClassLogitShare({
      cls: 'biz',
      fare: fares.biz,
      refFare: ref.biz,
      rating: input.rating,
      otpPct: input.otpPct ?? 92,
      effComfort,
      bizBonus: evCab.bizBonus,
      tourBonus: evCab.tourBonus,
      loungeBonus: input.loungeBonus ?? 0,
      ancDelta: input.ancSatDelta,
      freq: input.freq || 1,
      ffpBizBoost: input.ffpBizBoost ?? 0,
      rivals: input.rivals,
      rival1Stop: input.hasRival1Stop,
    });
    const shareFirst = computeClassLogitShare({
      cls: 'first',
      fare: fares.first,
      refFare: ref.first,
      rating: input.rating,
      otpPct: input.otpPct ?? 92,
      effComfort,
      bizBonus: evCab.bizBonus,
      tourBonus: evCab.tourBonus,
      loungeBonus: input.loungeBonus ?? 0,
      ancDelta: input.ancSatDelta,
      freq: input.freq || 1,
      ffpBizBoost: input.ffpBizBoost ?? 0,
      rivals: input.rivals,
      rival1Stop: input.hasRival1Stop,
    });
    eco = Math.round(base.eco * 2 * input.eventDemandMult * (input.metroCatchBoost ?? 1) * shareEco.combinedShare);
    biz = Math.round(base.biz * 2 * input.eventDemandMult * (input.metroCatchBoost ?? 1) * shareBiz.combinedShare);
    first = Math.round(base.first * 2 * input.eventDemandMult * (input.metroCatchBoost ?? 1) * shareFirst.combinedShare);
  } else if (existingCap) {
    eco = Math.min(existingCap.eco, eco);
    biz = Math.min(existingCap.biz, biz);
    first = Math.min(existingCap.first, first);
  }

  return {
    distKm: ev.distKm,
    baseDemand: ev.baseDemand,
    refFares: ref,
    rivals: ev.rivals,
    estPax: { eco, biz, first, total: eco + biz + first },
    estRev: eco * fares.eco + biz * fares.biz + first * fares.first,
    marketSharePct: ev.marketSharePct,
  };
}

/** Internal mutable per-route daily leg accumulator used by `simulateDay` and `solveMultiHubTransfers`. */
export interface LegDailyStats {
  route: Route;
  capEco: number;
  capBiz: number;
  capFirst: number;
  remEco: number;
  remBiz: number;
  remFirst: number;
  freq: number;
  cargoTonCap: number;
  freighterTonCap: number;
  cargoTonCarried: number;
  cargoRevMax: number;
  isCargoOnly: boolean;
  waves: Record<string, boolean>;
  avgComfort: number;
  avgComfortScore: number;
  avgBizBonus: number;
  avgTourBonus: number;
  avgAncPerPax: number;
  avgCaterCost: number;
  avgCond: number;
  directPax: number;
  connectPax: number;
  bizSegPax: number;
  tourSegPax: number;
  ecoPax: number;
  bizPax: number;
  firstPax: number;
  ecoRev: number;
  premRev: number;
  cargoRev: number;
  ticketRev: number;
  ancillaryRev: number;
  fuelCost: number;
  airportCost: number;
  atcCost: number;
  deicingCost: number;
  curfewCost: number;
  crewCost: number;
  maintCost: number;
  amenityCost: number;
  leaseAlloc: number;
  delayCompCost: number;
  marketDemTotal: number;
  avgDelayMin: number;
  otpPct: number;
  gateComfortDelta: number;
  gateWeight: number;
}

export interface SpokeEdge {
  to: string;
  routeId: string;
}

interface RivalHubEdge {
  rv: Rival;
  to: string;
  freq: number;
  distKm: number;
}

/**
 * Find rival 1-stop connecting itineraries for an O&D pair within 1.48× circuity.
 * Bounded to top 6 competitors to keep logit clearing O(1) per O&D pair.
 */
export function findRival1StopItineraries(
  fromCode: string,
  toCode: string,
  dDist: number,
  rivalAdj: Map<string, RivalHubEdge[]>,
  airports: Record<string, AirportRef>,
  maxCount = 6
): { rv: Rival; hub: string; totalDist: number; minFreq: number; priceIndex: number }[] {
  const fromEdges = rivalAdj.get(fromCode);
  const toEdges = rivalAdj.get(toCode);
  if (!fromEdges?.length || !toEdges?.length || dDist <= 0) return [];

  const maxDist = dDist * 1.48;
  // Map rivalId -> edge list from `toCode` for O(1) join by hub/rival
  const toByRival = new Map<string, RivalHubEdge[]>();
  for (let i = 0; i < toEdges.length; i++) {
    const e = toEdges[i];
    if (e.rv.bankrupt) continue;
    let list = toByRival.get(e.rv.id);
    if (!list) {
      list = [];
      toByRival.set(e.rv.id, list);
    }
    list.push(e);
  }

  const found: { rv: Rival; hub: string; totalDist: number; minFreq: number; priceIndex: number }[] = [];
  const seenRvHub = new Set<string>();
  const a = airports[fromCode];
  const b = airports[toCode];
  if (!a || !b) return [];

  for (let i = 0; i < fromEdges.length; i++) {
    const e1 = fromEdges[i];
    if (e1.rv.bankrupt || e1.to === toCode) continue;
    const matchList = toByRival.get(e1.rv.id);
    if (!matchList) continue;
    for (let j = 0; j < matchList.length; j++) {
      const e2 = matchList[j];
      if (e2.to !== e1.to) continue;
      const totalDist = e1.distKm + e2.distKm;
      if (totalDist > maxDist) continue;
      const key = `${e1.rv.id}|${e1.to}`;
      if (seenRvHub.has(key)) continue;
      seenRvHub.add(key);
      const pk1 = pairKey(fromCode, e1.to);
      const pk2 = pairKey(e1.to, toCode);
      const pw1 = e1.rv.priceWars?.[pk1];
      const pw2 = e1.rv.priceWars?.[pk2];
      const avgDisc = ((pw1?.discount || 0) + (pw2?.discount || 0)) * 0.5;
      found.push({
        rv: e1.rv,
        hub: e1.to,
        totalDist,
        minFreq: Math.min(e1.freq, e2.freq),
        priceIndex: e1.rv.priceIndex * (1 - avgDisc),
      });
    }
  }

  if (found.length > maxCount) {
    found.sort((x, y) => x.totalDist - y.totalDist || y.rv.quality - x.rv.quality);
    found.length = maxCount;
  }
  return found;
}

/** Build O(1) adjacency map for rival 1-stop connecting hubs (only hubs with >= 2 spokes). */
export function buildRivalHubAdjacency(
  rivals: Rival[],
  airports: Record<string, AirportRef>
): Map<string, RivalHubEdge[]> {
  const byAirport = new Map<string, RivalHubEdge[]>();
  const spokeCount = new Map<string, number>();

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    if (rv.bankrupt) continue;
    const rts = rv.routes || [];
    for (let j = 0; j < rts.length; j++) {
      const rt = rts[j];
      spokeCount.set(`${rv.id}|${rt.from}`, (spokeCount.get(`${rv.id}|${rt.from}`) || 0) + 1);
      spokeCount.set(`${rv.id}|${rt.to}`, (spokeCount.get(`${rv.id}|${rt.to}`) || 0) + 1);
    }
  }

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    if (rv.bankrupt) continue;
    const rts = rv.routes || [];
    for (let j = 0; j < rts.length; j++) {
      const rt = rts[j];
      const a = airports[rt.from];
      const b = airports[rt.to];
      if (!a || !b) continue;
      const d = haversineKm(a.lat, a.lon, b.lat, b.lon);
      const f = rt.freq || 1;
      // Edge from non-hub spoke -> rival hub (for hub-and-spoke lookup)
      if ((spokeCount.get(`${rv.id}|${rt.to}`) || 0) >= 2) {
        let l1 = byAirport.get(rt.from);
        if (!l1) {
          l1 = [];
          byAirport.set(rt.from, l1);
        }
        l1.push({ rv, to: rt.to, freq: f, distKm: d });
      }
      if ((spokeCount.get(`${rv.id}|${rt.from}`) || 0) >= 2) {
        let l2 = byAirport.get(rt.to);
        if (!l2) {
          l2 = [];
          byAirport.set(rt.to, l2);
        }
        l2.push({ rv, to: rt.from, freq: f, distKm: d });
      }
    }
  }

  return byAirport;
}

/**
 * Multi-hub 1-stop O&D transfer solver.
 * Fixes legacy `seenPairs[pk]` pair-locking bug:
 *  - Collects ALL viable player 1-stop itineraries across ALL hubs with positive capacity.
 *  - Includes rival 1-stop connecting hubs inside the unified multinomial logit denominator.
 *  - Weights each itinerary by circuity/elapsed-time penalty and wave-sync transfer timing.
 *  - Clears all viable player hubs for each O&D pair together simultaneously.
 */
export function solveMultiHubTransfers(params: {
  state: GameState;
  indexes: SimIndexes;
  airports: Record<string, AirportRef>;
  adj: Record<string, SpokeEdge[]>;
  legStats: Record<string, LegDailyStats>;
  rating: number;
  baseAncPerPax: number;
  ancDelta: number;
  partnerTransferBoost: number;
  dirPricingMult: number;
  areWavesSyncedFn: (a: Record<string, boolean>, b: Record<string, boolean>) => boolean;
}): TransferAllocationResult {
  const {
    state,
    indexes,
    airports,
    adj,
    legStats,
    rating,
    baseAncPerPax,
    ancDelta,
    partnerTransferBoost,
    dirPricingMult,
    areWavesSyncedFn,
  } = params;

  const hubCodes = Object.keys(adj).filter((c) => adj[c].length >= 2);
  if (hubCodes.length === 0) {
    return { uniqueTransferPax: 0, hubTransfers: {}, pairsCleared: 0 };
  }

  interface CandidateItin {
    hubCode: string;
    r1: Route;
    r2: Route;
    ls1: LegDailyStats;
    ls2: LegDailyStats;
    tDist: number;
    detourRatio: number;
    waveSyncMult: number;
    timePenalty: number;
  }

  // Group ALL viable player 1-stop itineraries by O&D pair (NO pair-locking!)
  const pairItins = new Map<string, { from: string; to: string; dDist: number; itins: CandidateItin[] }>();

  // Estimate hub scale to avoid quadratic blowup on mega 100+ spoke hubs
  let estPairs = 0;
  for (let h = 0; h < hubCodes.length; h++) {
    const len = adj[hubCodes[h]].length;
    estPairs += (len * (len - 1)) / 2;
  }
  const minGravityDemand = estPairs > 600 ? 35 : 0;

  for (let h = 0; h < hubCodes.length; h++) {
    const hc = hubCodes[h];
    const spokes = adj[hc];
    for (let i = 0; i < spokes.length; i++) {
      for (let j = i + 1; j < spokes.length; j++) {
        const sA = spokes[i];
        const sB = spokes[j];
        if (sA.to === sB.to) continue;
        // Skip pairs already served non-stop by the player
        if (indexes.findRouteByPair(sA.to, sB.to)) continue;
        const apA = airports[sA.to];
        const apB = airports[sB.to];
        if (!apA || !apB) continue;

        const r1 = indexes.getRoute(sA.routeId);
        const r2 = indexes.getRoute(sB.routeId);
        if (!r1 || !r2) continue;

        const ls1 = legStats[r1.id];
        const ls2 = legStats[r2.id];
        if (!ls1 || !ls2) continue;
        // Skip hubs that have ZERO remaining seat capacity on either leg!
        if (
          Math.min(ls1.remEco, ls2.remEco) <= 0 &&
          Math.min(ls1.remBiz, ls2.remBiz) <= 0 &&
          Math.min(ls1.remFirst, ls2.remFirst) <= 0
        ) {
          continue;
        }

        const dDist = haversineKm(apA.lat, apA.lon, apB.lat, apB.lon);
        const tDist = r1.distKm + r2.distKm;
        if (tDist > dDist * 1.48) continue;

        if (minGravityDemand > 0) {
          const baseCheck = getBaseDemand(sA.to, sB.to, airports);
          if (baseCheck.total < minGravityDemand) continue;
        }

        const pk = pairKey(sA.to, sB.to);
        const waveSyncMult = areWavesSyncedFn(ls1.waves, ls2.waves) ? 1.28 : 0.9;
        const detourRatio = tDist / Math.max(1, dDist);
        // Elapsed travel time / MCT transfer wait penalty: shorter detour & synced wave beat longer/unsynced hubs
        const timePenalty = (detourRatio - 1.0) * -1.4 + (waveSyncMult > 1.0 ? 0.22 : -0.28);

        let entry = pairItins.get(pk);
        if (!entry) {
          entry = {
            from: sA.to < sB.to ? sA.to : sB.to,
            to: sA.to < sB.to ? sB.to : sA.to,
            dDist,
            itins: [],
          };
          pairItins.set(pk, entry);
        }
        entry.itins.push({
          hubCode: hc,
          r1,
          r2,
          ls1,
          ls2,
          tDist,
          detourRatio,
          waveSyncMult,
          timePenalty,
        });
      }
    }
  }

  // Build rival 1-stop hub adjacency once
  const rivalAdj = buildRivalHubAdjacency(state.rivals || [], airports);

  let uniqueTransferPax = 0;
  const hubTransfers: Record<string, number> = {};
  let pairsCleared = 0;

  const classes: readonly ('eco' | 'biz' | 'first')[] = ['eco', 'biz', 'first'];
  const remKeyMap = { eco: 'remEco', biz: 'remBiz', first: 'remFirst' } as const;
  const paxKeyMap = { eco: 'ecoPax', biz: 'bizPax', first: 'firstPax' } as const;

  for (const [, entry] of pairItins.entries()) {
    const { from, to, dDist, itins } = entry;
    const base = getBaseDemand(from, to, airports);
    const evM = getEventDemandMult(state, airports, from, to);
    const ref = getReferenceFares(dDist);
    const directRivals = indexes.getRivalsOnPair(from, to);
    const rival1Stops = findRival1StopItineraries(from, to, dDist, rivalAdj, airports, 6);
    pairsCleared += 1;

    for (let ci = 0; ci < classes.length; ci++) {
      const cls = classes[ci];
      const ck = remKeyMap[cls];
      const pk = paxKeyMap[cls];

      // Filter to player itineraries that STILL have bottleneck seats in this class
      const viable: { it: CandidateItin; bot: number; through: number; expU: number }[] = [];
      let expS = Math.exp(-0.45);

      for (let k = 0; k < itins.length; k++) {
        const it = itins[k];
        const bot = Math.min(it.ls1[ck], it.ls2[ck]);
        if (bot <= 0) continue;
        const through = Math.round((it.r1.fares[cls] + it.r2.fares[cls]) * 0.78);
        const segPenalty = (cls === 'biz' ? -0.85 : -0.58) + it.timePenalty;
        const u = segUtility(
          through,
          ref[cls],
          'transfer',
          segPenalty,
          (it.ls1.avgComfort + it.ls2.avgComfort) * 0.5,
          rating,
          Math.min(it.ls1.otpPct, it.ls2.otpPct),
          0,
          ancDelta,
          Math.min(it.ls1.freq, it.ls2.freq),
          0
        );
        const expU = Math.exp(u);
        viable.push({ it, bot, through, expU });
        expS += expU;
      }

      if (viable.length === 0) continue;

      // Add direct non-stop competitors
      for (let r = 0; r < directRivals.length; r++) {
        const rv = directRivals[r];
        expS += Math.exp(
          segUtility(ref[cls] * rv.priceIndex, ref[cls], 'tour', 0, rv.quality + 0.1, 3.0 + rv.quality * 1.4, 89, 0, 0, rv.freq || 2, 0)
        );
      }

      // Add rival 1-stop connecting hubs into the SAME logit denominator
      for (let r = 0; r < rival1Stops.length; r++) {
        const r1s = rival1Stops[r];
        const detourPen = (r1s.totalDist / Math.max(1, dDist) - 1.0) * -1.4;
        const rvTimeBonus = (cls === 'biz' ? -0.9 : -0.62) + detourPen;
        expS += Math.exp(
          segUtility(
            ref[cls] * r1s.priceIndex * 0.94,
            ref[cls],
            'transfer',
            rvTimeBonus,
            r1s.rv.quality + 0.08,
            3.0 + r1s.rv.quality * 1.4,
            86,
            0,
            0,
            r1s.minFreq,
            0
          )
        );
      }

      const marketPool = base[cls] * evM * 2 * partnerTransferBoost;

      for (let k = 0; k < viable.length; k++) {
        const v = viable[k];
        const it = v.it;
        const curBot = Math.min(it.ls1[ck], it.ls2[ck]);
        if (curBot <= 0) continue;
        const desired = Math.round(marketPool * it.waveSyncMult * (v.expU / expS));
        const bd = Math.min(curBot, desired);
        if (bd <= 0) continue;

        it.ls1[ck] -= bd;
        it.ls2[ck] -= bd;
        it.ls1.connectPax += bd;
        it.ls2.connectPax += bd;
        it.ls1[pk] += bd;
        it.ls2[pk] += bd;
        uniqueTransferPax += bd;
        hubTransfers[it.hubCode] = (hubTransfers[it.hubCode] || 0) + bd;

        const w1 = it.r1.distKm / it.tDist;
        const w2 = 1 - w1;
        const rvT = bd * v.through * dirPricingMult;
        it.ls1.ticketRev += rvT * w1;
        it.ls2.ticketRev += rvT * w2;
        if (cls === 'eco') {
          it.ls1.ecoRev += rvT * w1;
          it.ls2.ecoRev += rvT * w2;
        } else {
          it.ls1.premRev += rvT * w1;
          it.ls2.premRev += rvT * w2;
        }
        const ancAvg = baseAncPerPax * 0.4 + (it.ls1.avgAncPerPax + it.ls2.avgAncPerPax) * 0.5;
        it.ls1.ancillaryRev += bd * ancAvg * 0.75 * w1;
        it.ls2.ancillaryRev += bd * ancAvg * 0.75 * w2;

        if (it.ls1.avgDelayMin > 25 || it.ls2.avgDelayMin > 25) {
          const comp = bd * Math.min(0.45, Math.max(it.ls1.avgDelayMin, it.ls2.avgDelayMin) / 110) * 180;
          it.ls1.delayCompCost += comp * 0.5;
          it.ls2.delayCompCost += comp * 0.5;
        }
      }
    }
  }

  return { uniqueTransferPax, hubTransfers, pairsCleared };
}

/** Utility helper to convert accumulated `LegDailyStats` into finalized `RouteDayStats`. */
export function finalizeRouteDayStats(
  ls: LegDailyStats,
  baseAncPerPax: number,
  fares: ReferenceFares
): { stats: RouteDayStats; opCost: number; rev: number; cargoLoadPct: number; beLF: number; routeLF: number } {
  const pax = ls.directPax + ls.connectPax;
  const cap = ls.capEco + ls.capBiz + ls.capFirst;
  const cc = ls.isCargoOnly ? 0 : pax * (ls.avgCaterCost || 5);
  const opCost =
    ls.fuelCost +
    ls.airportCost +
    ls.atcCost +
    ls.deicingCost +
    ls.curfewCost +
    ls.crewCost +
    ls.maintCost +
    ls.amenityCost +
    cc +
    ls.delayCompCost +
    ls.leaseAlloc;
  const rev = ls.ticketRev + ls.cargoRev + ls.ancillaryRev;
  const effAnc = baseAncPerPax * 0.45 + (ls.avgAncPerPax || 5);
  const cargoLoadPct = ls.cargoTonCap > 0 ? Math.min(100, Math.round((ls.cargoTonCarried / ls.cargoTonCap) * 100)) : 0;
  const fullRevPot = ls.isCargoOnly
    ? ls.cargoRevMax
    : ls.capEco * fares.eco + ls.capBiz * fares.biz + ls.capFirst * fares.first + ls.cargoRev + cap * effAnc;
  const beLF = fullRevPot > 0 ? Math.min(100, Math.round((opCost / fullRevPot) * 100)) : 0;
  const routeLF = cap > 0 ? Math.min(100, Math.round((pax / cap) * 100)) : cargoLoadPct;

  const stats: RouteDayStats = {
    directPax: ls.directPax,
    connectPax: ls.connectPax,
    bizSegPax: ls.bizSegPax,
    tourSegPax: ls.tourSegPax,
    ecoPax: ls.ecoPax,
    bizPax: ls.bizPax,
    firstPax: ls.firstPax,
    capacity: cap,
    loadFactor: routeLF,
    breakEvenLF: beLF,
    isCargoOnly: ls.isCargoOnly,
    cargoTonCap: Math.round(ls.cargoTonCap * 10) / 10,
    cargoTonCarried: Math.round(ls.cargoTonCarried * 10) / 10,
    cargoLoadPct,
    ecoRev: Math.round(ls.ecoRev),
    premRev: Math.round(ls.premRev),
    cargoRev: Math.round(ls.cargoRev),
    ancillaryRev: Math.round(ls.ancillaryRev),
    ticketRev: Math.round(ls.ticketRev),
    fuelCost: Math.round(ls.fuelCost),
    airportCost: Math.round(ls.airportCost),
    atcCost: Math.round(ls.atcCost),
    deicingCost: Math.round(ls.deicingCost),
    curfewCost: Math.round(ls.curfewCost),
    crewCost: Math.round(ls.crewCost),
    maintCost: Math.round(ls.maintCost + cc),
    amenityCost: Math.round(ls.amenityCost),
    leaseAlloc: Math.round(ls.leaseAlloc),
    delayCompCost: Math.round(ls.delayCompCost),
    crewMaintCost: Math.round(ls.crewCost + ls.maintCost + cc),
    avgComfortScore: ls.avgComfortScore || 65,
    profit: Math.round(rev - opCost),
    marketShare: ls.marketDemTotal > 0 ? Math.min(100, Math.round((ls.directPax / ls.marketDemTotal) * 100)) : 0,
    otpPct: ls.otpPct,
    avgDelayMin: ls.avgDelayMin,
  };

  return { stats, opCost, rev, cargoLoadPct, beLF, routeLF };
}
