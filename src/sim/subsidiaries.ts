/**
 * Route & Hub Launch Marketing Campaigns / Event Sponsorships
 * & Player-Directed, AI-Operated Subsidiary AOCs (ULCC, Premium, Regional Feeder,
 * Leisure Charter, Cargo Express).
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { haversineKm } from './geo';
import { pairKey } from './indexes';
import type { AircraftTypeRef, AirportRef, Livery } from './types';

export type MarketingScope = 'route' | 'hub' | 'event_sponsorship';

export interface MarketingCampaign {
  id: string;
  scope: MarketingScope;
  target: string; // route pairKey or airportCode or eventId
  costPaid: number;
  durationDays: number;
  daysLeft: number;
  /** Peak additive brand/awareness boost (0.08..0.28) */
  awarenessBoost: number;
}

export type SubsidiaryArchetype =
  | 'ulcc'
  | 'premium'
  | 'regional_feeder'
  | 'leisure_charter'
  | 'cargo_express';

export interface SubsidiaryArchetypeSpec {
  id: SubsidiaryArchetype;
  labelEn: string;
  labelTr: string;
  descEn: string;
  descTr: string;
  setupCostUsd: number;
  unitCostMult: number;
  cabinDensityMult: number;
  yieldMult: number;
  demandElasticity: number;
  hubFeedRatio: number;
  preferredCategories: readonly string[];
  isCargo: boolean;
  maxDailyFreq: number;
}

export const SUBSIDIARY_ARCHETYPE_SPECS: Readonly<
  Record<SubsidiaryArchetype, SubsidiaryArchetypeSpec>
> = {
  ulcc: {
    id: 'ulcc',
    labelEn: 'ULCC / Budget Carrier',
    labelTr: 'ULCC / Düşük Bütçeli',
    descEn: 'High-density narrowbodies, low unit costs, high-volume leisure & VFR fares.',
    descTr: 'Yüksek yoğunluklu dar gövde, düşük birim maliyet ve fiyat odaklı yoğun talep.',
    setupCostUsd: 8_500_000,
    unitCostMult: 0.78,
    cabinDensityMult: 1.14,
    yieldMult: 0.72,
    demandElasticity: 1.28,
    hubFeedRatio: 0.1,
    preferredCategories: ['narrow'],
    isCargo: false,
    maxDailyFreq: 6,
  },
  premium: {
    id: 'premium',
    labelEn: 'Premium / Boutique Airline',
    labelTr: 'Premium / Butik Havayolu',
    descEn: 'Business-heavy yields, spacious cabins, and elevated brand feed for mainline hubs.',
    descTr: 'Yüksek Business getirisi, geniş kabin ve ana hub için nitelikli yolcu beslemesi.',
    setupCostUsd: 11_000_000,
    unitCostMult: 1.06,
    cabinDensityMult: 0.88,
    yieldMult: 1.28,
    demandElasticity: 0.86,
    hubFeedRatio: 0.18,
    preferredCategories: ['narrow', 'wide', 'regional'],
    isCargo: false,
    maxDailyFreq: 5,
  },
  regional_feeder: {
    id: 'regional_feeder',
    labelEn: 'Regional / Hub Feeder',
    labelTr: 'Bölgesel / Hub Besleyici',
    descEn: 'Connects short-runway & secondary spokes to feed parent mainline long-haul banks.',
    descTr: 'Kısa pistli bölgesel hatlardan ana hub uçuşlarına yüksek oranda bağlantı yolcusu taşır.',
    setupCostUsd: 4_500_000,
    unitCostMult: 0.86,
    cabinDensityMult: 1.0,
    yieldMult: 0.96,
    demandElasticity: 1.04,
    hubFeedRatio: 0.28,
    preferredCategories: ['regional', 'narrow'],
    isCargo: false,
    maxDailyFreq: 6,
  },
  leisure_charter: {
    id: 'leisure_charter',
    labelEn: 'Leisure / Holiday Charter',
    labelTr: 'Tatil / Charter Havayolu',
    descEn: 'Targets tourism-heavy holiday corridors with packaged capacity and strong seasonal peaks.',
    descTr: 'Turizm odaklı tatil koridorlarında yüksek doluluk ve paket sefer ekonomisi sunar.',
    setupCostUsd: 6_500_000,
    unitCostMult: 0.82,
    cabinDensityMult: 1.08,
    yieldMult: 0.82,
    demandElasticity: 1.2,
    hubFeedRatio: 0.08,
    preferredCategories: ['narrow', 'wide'],
    isCargo: false,
    maxDailyFreq: 4,
  },
  cargo_express: {
    id: 'cargo_express',
    labelEn: 'Cargo Express AOC',
    labelTr: 'Özel Kargo Express AOC',
    descEn: 'Dedicated freighter arm capturing belly-overflow & high-yield industrial corridors.',
    descTr: 'Sanayi ve e-ticaret koridorlarında yüksek getirili özel kargo operasyonları yürütür.',
    setupCostUsd: 7_000_000,
    unitCostMult: 0.84,
    cabinDensityMult: 1.0,
    yieldMult: 1.18,
    demandElasticity: 0.72,
    hubFeedRatio: 0,
    preferredCategories: ['cargo'],
    isCargo: true,
    maxDailyFreq: 4,
  },
};

export interface SubsidiaryAutonomy {
  autoFleet: boolean;
  autoFreq: boolean;
  autoPricing: boolean;
}

export interface SubsidiaryRoute {
  id: string;
  from: string;
  to: string;
  distKm: number;
  dailyFreq: number;
  avgFareUsd: number;
  dailyPax: number;
  loadFactorPct: number;
  dailyRev: number;
  dailyCost: number;
  dailyNet: number;
}

export interface SubsidiaryAircraft {
  id: string;
  typeId: string;
  name: string;
  leased: boolean;
  monthlyCost: number;
  assignedRouteId?: string;
}

export interface AirlineSubsidiary {
  id: string;
  name: string;
  iata: string;
  archetype: SubsidiaryArchetype;
  aocCountry: string;
  hubCode: string;
  livery: Livery;
  logoId?: string;
  /** Cost multiplier vs. mainline parent (e.g. ULCC 0.78, regional 0.86) */
  unitCostMult: number;
  /** Default cabin density multiplier (e.g. ULCC 1.14) */
  cabinDensityMult: number;
  capitalUsd: number;
  cashUsd: number;
  autonomy: SubsidiaryAutonomy;
  routes: SubsidiaryRoute[];
  fleet: SubsidiaryAircraft[];
  dailyHubFeederPax: number;
  weeklyNetProfit: number;
  totalDividendsPaid: number;
  /** Legacy compatibility fields */
  capitalInjected: number;
  cash: number;
  dailyRevenue: number;
  dailyCost: number;
  active: boolean;
  /** Internal weekly dividend accumulator */
  _weekNetAccum?: number;
  _weekDays?: number;
  _seq?: number;
}

export interface SubsidiaryTickResult {
  dailyRev: number;
  dailyCost: number;
  dailyNet: number;
  dailyHubFeederPax: number;
  dividendPaid: number;
  leasedCount: number;
  retiredCount: number;
}

export function quoteMarketingCampaign(
  scope: MarketingScope,
  durationDays = 30
): { cost: number; awarenessBoost: number; durationDays: number } {
  const days = Math.max(14, Math.min(180, Math.round(durationDays)));
  const dailyRate =
    scope === 'event_sponsorship' ? 18000 : scope === 'hub' ? 12000 : 4500;
  const awarenessBoost =
    scope === 'event_sponsorship' ? 0.28 : scope === 'hub' ? 0.22 : 0.16;
  return {
    cost: Math.round(dailyRate * days),
    awarenessBoost,
    durationDays: days,
  };
}

export function createMarketingCampaign(params: {
  id: string;
  scope: MarketingScope;
  target: string;
  durationDays?: number;
}): MarketingCampaign {
  const q = quoteMarketingCampaign(params.scope, params.durationDays);
  return {
    id: params.id,
    scope: params.scope,
    target: params.target,
    costPaid: q.cost,
    durationDays: q.durationDays,
    daysLeft: q.durationDays,
    awarenessBoost: q.awarenessBoost,
  };
}

export function stepMarketingCampaigns(campaigns: MarketingCampaign[]): MarketingCampaign[] {
  const active: MarketingCampaign[] = [];
  for (let i = 0; i < campaigns.length; i++) {
    const c = campaigns[i];
    const nextDays = c.daysLeft - 1;
    if (nextDays > 0) active.push({ ...c, daysLeft: nextDays });
  }
  return active;
}

/**
 * Compute demand awareness ramp-up boost for a route given active marketing campaigns
 * (helps penetrate foreign markets where local incumbents enjoy loyalty).
 */
export function getMarketingAwarenessBoost(
  campaigns: MarketingCampaign[],
  fromCode: string,
  toCode: string
): number {
  const pk = pairKey(fromCode, toCode);
  let boost = 0;
  for (let i = 0; i < campaigns.length; i++) {
    const c = campaigns[i];
    if (c.daysLeft <= 0) continue;
    const match =
      (c.scope === 'route' && c.target === pk) ||
      (c.scope === 'hub' && (c.target === fromCode || c.target === toCode)) ||
      c.scope === 'event_sponsorship';
    if (match) {
      const progress = 1 - c.daysLeft / Math.max(1, c.durationDays);
      const envelope =
        progress < 0.25 ? progress / 0.25 : progress > 0.8 ? (1 - progress) / 0.2 : 1.0;
      boost += c.awarenessBoost * Math.max(0.25, envelope);
    }
  }
  return Math.round((1 + Math.min(0.4, boost)) * 1000) / 1000;
}

export function getSubsidiarySetupCost(archetype: SubsidiaryArchetype): number {
  return SUBSIDIARY_ARCHETYPE_SPECS[archetype]?.setupCostUsd ?? 4_500_000;
}

export function createSubsidiary(params: {
  id: string;
  name: string;
  iata: string;
  archetype: SubsidiaryArchetype;
  aocCountry: string;
  hubCode: string;
  livery: Livery;
  logoId?: string;
  capitalInjected?: number;
  capitalUsd?: number;
  autonomy?: Partial<SubsidiaryAutonomy>;
}): AirlineSubsidiary {
  const spec = SUBSIDIARY_ARCHETYPE_SPECS[params.archetype] ?? SUBSIDIARY_ARCHETYPE_SPECS.regional_feeder;
  const minCap = spec.setupCostUsd;
  const capital = Math.max(minCap, params.capitalUsd ?? params.capitalInjected ?? minCap);

  return {
    id: params.id,
    name: params.name.trim(),
    iata: params.iata.toUpperCase().slice(0, 2),
    archetype: spec.id,
    aocCountry: params.aocCountry,
    hubCode: params.hubCode.toUpperCase(),
    livery: params.livery,
    logoId: params.logoId,
    unitCostMult: spec.unitCostMult,
    cabinDensityMult: spec.cabinDensityMult,
    capitalUsd: capital,
    cashUsd: capital,
    autonomy: {
      autoFleet: params.autonomy?.autoFleet ?? true,
      autoFreq: params.autonomy?.autoFreq ?? true,
      autoPricing: params.autonomy?.autoPricing ?? true,
    },
    routes: [],
    fleet: [],
    dailyHubFeederPax: 0,
    weeklyNetProfit: 0,
    totalDividendsPaid: 0,
    capitalInjected: capital,
    cash: capital,
    dailyRevenue: 0,
    dailyCost: 0,
    active: true,
    _weekNetAccum: 0,
    _weekDays: 0,
    _seq: 0,
  };
}

function estimateReferenceFareUsd(
  distKm: number,
  archetype: SubsidiaryArchetype,
  fromAp: AirportRef,
  toAp: AirportRef
): number {
  const spec = SUBSIDIARY_ARCHETYPE_SPECS[archetype];
  const gdpFactor = Math.max(0.75, Math.min(1.3, ((fromAp.gdp || 1) + (toAp.gdp || 1)) / 2));
  if (spec.isCargo) {
    // Equivalent USD per ton-like unit for display/metrics
    const perTon = (420 + distKm * 0.42) * gdpFactor * spec.yieldMult;
    return Math.round(perTon);
  }
  const baseEco = 44 + distKm * 0.088 + (distKm > 3500 ? 68 : 0);
  return Math.max(32, Math.round(baseEco * (0.85 + gdpFactor * 0.15) * spec.yieldMult));
}

function estimateDailyRouteDemand(
  fromAp: AirportRef,
  toAp: AirportRef,
  distKm: number,
  archetype: SubsidiaryArchetype,
  macroDemandIndex: number
): number {
  const spec = SUBSIDIARY_ARCHETYPE_SPECS[archetype];
  const popGeom = Math.sqrt(Math.max(0.25, (fromAp.pop || 1) * (toAp.pop || 1)));
  const paxGeom = Math.sqrt(Math.max(0.4, (fromAp.annualPaxM || 1) * (toAp.annualPaxM || 1)));
  const gdpAvg = Math.max(0.4, ((fromAp.gdp || 1) + (toAp.gdp || 1)) / 2);
  const tourAvg = Math.max(0.5, ((fromAp.tourism || 1) + (toAp.tourism || 1)) / 2);

  if (spec.isCargo) {
    // Daily freight demand in metric tons
    const rawTons = (popGeom * 2.1 + paxGeom * 0.65) * Math.pow(gdpAvg, 0.85) * macroDemandIndex;
    const distMod = distKm < 350 ? 0.55 : distKm > 9500 ? 0.72 : 1.0;
    return Math.max(12, Math.min(280, rawTons * distMod));
  }

  const leisureAff =
    archetype === 'leisure_charter' ? tourAvg * 1.25 : archetype === 'ulcc' ? 0.85 + tourAvg * 0.35 : 1.0;
  const bizAff = archetype === 'premium' ? gdpAvg * 1.25 : 1.0;
  const distDecay =
    distKm < 220
      ? 0.62
      : distKm <= 2200
        ? 1.08
        : distKm <= 5500
          ? 0.86
          : 0.64;

  const base = (popGeom * 42 + paxGeom * 14) * Math.pow(gdpAvg, 0.55) * leisureAff * bizAff * distDecay;
  return Math.max(60, Math.min(1800, base * macroDemandIndex));
}

function selectCompatibleAircraft(
  archetype: SubsidiaryArchetype,
  distKm: number,
  minRunwayM: number,
  dailyDemand: number,
  aircraftCatalog: readonly AircraftTypeRef[],
  currentYear: number
): AircraftTypeRef | null {
  const spec = SUBSIDIARY_ARCHETYPE_SPECS[archetype];
  const reqRange = distKm * 1.12;
  const candidates: Array<{ ac: AircraftTypeRef; score: number }> = [];

  for (let i = 0; i < aircraftCatalog.length; i++) {
    const ac = aircraftCatalog[i];
    if (Boolean(ac.isFreighter) !== spec.isCargo) continue;
    if ((ac.rangeKm || 0) < reqRange) continue;
    if ((ac.minRunwayM || 0) > minRunwayM) continue;
    if (ac.inProductionFrom && ac.inProductionFrom > currentYear) continue;
    if (ac.inProductionTo && ac.inProductionTo < currentYear - 18) continue;

    const catBonus = spec.preferredCategories.includes(ac.category) ? 1.0 : 0.45;
    const distCatFit =
      !spec.isCargo && distKm < 2500 && ac.category === 'wide'
        ? 0.55
        : !spec.isCargo && distKm > 4800 && ac.category === 'narrow'
          ? 0.72
          : 1.0;
    const cap = spec.isCargo
      ? ac.cargoTon || 24
      : Math.round((ac.maxSeats || 120) * spec.cabinDensityMult);

    // Target roughly 1x–4x daily trips filling demand cleanly
    const idealCap = spec.isCargo
      ? Math.max(12, Math.min(105, dailyDemand / 1.4))
      : Math.max(55, Math.min(340, dailyDemand / (distKm > 4500 ? 1.2 : 2.8)));
    const sizeFit = 1 / (1 + Math.abs(Math.log(Math.max(1, cap) / Math.max(1, idealCap))));
    const effScore = 1 / Math.max(0.6, (ac.fuelBurnPerKm || 3) / Math.max(15, cap));
    const modernBonus = ac.inProductionFrom && ac.inProductionFrom >= 2010 ? 1.18 : 1.0;

    candidates.push({
      ac,
      score: catBonus * distCatFit * sizeFit * (0.7 + Math.min(0.6, effScore * 0.08)) * modernBonus,
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].ac;
}

/**
 * Assign a new player-directed route to a subsidiary AOC.
 */
export function addSubsidiaryRoute(
  sub: AirlineSubsidiary,
  fromCode: string,
  toCode: string,
  airports: Record<string, AirportRef>
): { ok: boolean; reason?: string; route?: SubsidiaryRoute } {
  const from = (fromCode || '').toUpperCase();
  const to = (toCode || '').toUpperCase();
  if (!from || !to || from === to) {
    return { ok: false, reason: 'invalidRoute' };
  }
  const apFrom = airports[from];
  const apTo = airports[to];
  if (!apFrom || !apTo) {
    return { ok: false, reason: 'airportNotFound' };
  }
  const pk = pairKey(from, to);
  const exists = sub.routes.some((r) => pairKey(r.from, r.to) === pk);
  if (exists) {
    return { ok: false, reason: 'duplicateRoute' };
  }

  const distKm = Math.max(80, Math.round(haversineKm(apFrom.lat, apFrom.lon, apTo.lat, apTo.lon)));
  sub._seq = (sub._seq || 0) + 1;
  const route: SubsidiaryRoute = {
    id: `${sub.id}_rt_${sub._seq}`,
    from,
    to,
    distKm,
    dailyFreq: 1,
    avgFareUsd: estimateReferenceFareUsd(distKm, sub.archetype, apFrom, apTo),
    dailyPax: 0,
    loadFactorPct: 0,
    dailyRev: 0,
    dailyCost: 0,
    dailyNet: 0,
  };
  sub.routes.push(route);
  return { ok: true, route };
}

/**
 * Remove a route from a subsidiary AOC and unassign any aircraft flying it.
 */
export function removeSubsidiaryRoute(
  sub: AirlineSubsidiary,
  routeId: string
): { ok: boolean; removed?: SubsidiaryRoute } {
  const idx = sub.routes.findIndex((r) => r.id === routeId);
  if (idx < 0) return { ok: false };
  const [removed] = sub.routes.splice(idx, 1);
  for (let i = 0; i < sub.fleet.length; i++) {
    if (sub.fleet[i].assignedRouteId === routeId) {
      sub.fleet[i].assignedRouteId = undefined;
    }
  }
  return { ok: true, removed };
}

/**
 * Autonomous daily AI operator for a subsidiary AOC:
 * - Acquires/leases right-sized compatible aircraft for assigned routes
 * - Optimizes daily frequency (1x..6x/day) and fares
 * - Simulates daily revenue, costs, profit, load factor, and hub feeder passengers
 * - Transfers weekly positive dividends to parent holding airline
 */
export function tickSubsidiaryAI(
  sub: AirlineSubsidiary,
  airports: Record<string, AirportRef>,
  aircraftCatalog: readonly AircraftTypeRef[],
  day: number,
  macroDemandIndex = 1.0,
  currentYear = 2026
): SubsidiaryTickResult {
  if (!sub.active) {
    return {
      dailyRev: 0,
      dailyCost: 0,
      dailyNet: 0,
      dailyHubFeederPax: 0,
      dividendPaid: 0,
      leasedCount: 0,
      retiredCount: 0,
    };
  }

  // Ensure new fields exist on legacy loaded saves
  sub.routes = sub.routes || [];
  sub.fleet = sub.fleet || [];
  sub.autonomy = sub.autonomy || { autoFleet: true, autoFreq: true, autoPricing: true };
  if (typeof sub.cashUsd !== 'number') sub.cashUsd = sub.cash ?? 0;
  if (typeof sub.capitalUsd !== 'number') sub.capitalUsd = sub.capitalInjected ?? sub.cashUsd;

  const spec = SUBSIDIARY_ARCHETYPE_SPECS[sub.archetype] ?? SUBSIDIARY_ARCHETYPE_SPECS.regional_feeder;
  const acById = new Map<string, AircraftTypeRef>();
  for (let i = 0; i < aircraftCatalog.length; i++) {
    acById.set(aircraftCatalog[i].id, aircraftCatalog[i]);
  }

  let leasedCount = 0;
  let retiredCount = 0;
  let totalRev = 0;
  let totalCost = 0;
  let totalHubFeederPax = 0;

  // Release idle leased aircraft if autoFleet is enabled and route was removed
  const activeRouteIds = new Set(sub.routes.map((r) => r.id));
  if (sub.autonomy.autoFleet) {
    for (let i = sub.fleet.length - 1; i >= 0; i--) {
      const f = sub.fleet[i];
      if (f.assignedRouteId && !activeRouteIds.has(f.assignedRouteId)) {
        f.assignedRouteId = undefined;
      }
      if (!f.assignedRouteId && f.leased) {
        sub.fleet.splice(i, 1);
        retiredCount += 1;
      }
    }
  }

  for (let i = 0; i < sub.routes.length; i++) {
    const rt = sub.routes[i];
    const apFrom = airports[rt.from];
    const apTo = airports[rt.to];
    if (!apFrom || !apTo) continue;

    const minRunway = Math.min(apFrom.runwayM || 2200, apTo.runwayM || 2200);
    const dailyDemand = estimateDailyRouteDemand(apFrom, apTo, rt.distKm, sub.archetype, macroDemandIndex);

    // Find assigned aircraft or acquire one if autoFleet is active
    let assignedAc = sub.fleet.find((f) => f.assignedRouteId === rt.id);
    if (!assignedAc && sub.autonomy.autoFleet) {
      // Reuse any idle owned aircraft first if compatible
      const idleOwned = sub.fleet.find((f) => {
        if (f.assignedRouteId) return false;
        const tp = acById.get(f.typeId);
        return (
          tp &&
          Boolean(tp.isFreighter) === spec.isCargo &&
          tp.rangeKm >= rt.distKm * 1.12 &&
          tp.minRunwayM <= minRunway
        );
      });
      if (idleOwned) {
        idleOwned.assignedRouteId = rt.id;
        assignedAc = idleOwned;
      } else {
        const chosen = selectCompatibleAircraft(
          sub.archetype,
          rt.distKm,
          minRunway,
          dailyDemand,
          aircraftCatalog,
          currentYear
        );
        if (chosen) {
          const monthlyCost = Math.round((chosen.monthlyLease || 240000) * (0.94 + spec.unitCostMult * 0.06));
          const shouldBuy = sub.cashUsd > (chosen.listPrice || 45_000_000) * 1.8 && sub.fleet.length < 4;
          sub._seq = (sub._seq || 0) + 1;
          const acRec: SubsidiaryAircraft = {
            id: `${sub.id}_ac_${sub._seq}`,
            typeId: chosen.id,
            name: chosen.name,
            leased: !shouldBuy,
            monthlyCost: shouldBuy ? Math.round(monthlyCost * 0.12) : monthlyCost,
            assignedRouteId: rt.id,
          };
          if (shouldBuy) {
            sub.cashUsd -= Math.round((chosen.listPrice || 45_000_000) * 0.85);
          }
          sub.fleet.push(acRec);
          assignedAc = acRec;
          leasedCount += 1;
        }
      }
    }

    if (!assignedAc) {
      rt.dailyPax = 0;
      rt.loadFactorPct = 0;
      rt.dailyRev = 0;
      rt.dailyCost = 0;
      rt.dailyNet = 0;
      continue;
    }

    const acType = acById.get(assignedAc.typeId);
    if (!acType) continue;

    const unitCap = spec.isCargo
      ? acType.cargoTon || 24
      : Math.max(40, Math.round((acType.maxSeats || 120) * spec.cabinDensityMult));
    const speedKmh = Math.max(420, acType.speedKmh || 800);
    const rtHours = 2 * (rt.distKm / speedKmh + 0.42 + (acType.turnaroundMin || 36) / 60);
    const maxPhysFreq = Math.max(1, Math.min(spec.maxDailyFreq, Math.floor(17.5 / Math.max(1.2, rtHours))));

    const refFare = estimateReferenceFareUsd(rt.distKm, sub.archetype, apFrom, apTo);
    if (sub.autonomy.autoFreq) {
      const targetFreq = Math.max(1, Math.round(dailyDemand / Math.max(1, unitCap * 1.65)));
      rt.dailyFreq = Math.max(1, Math.min(maxPhysFreq, targetFreq));
    } else {
      rt.dailyFreq = Math.max(1, Math.min(6, Math.round(rt.dailyFreq || 1)));
    }

    if (sub.autonomy.autoPricing) {
      // Price up slightly when demand exceeds offered seats, discount when excess capacity exists
      const offeredRoundTrip = unitCap * rt.dailyFreq * 2;
      const ratio = dailyDemand / Math.max(1, offeredRoundTrip);
      const dynMult = Math.max(0.82, Math.min(1.22, 0.88 + ratio * 0.24));
      rt.avgFareUsd = Math.max(spec.isCargo ? 220 : 29, Math.round(refFare * dynMult));
    } else if (!rt.avgFareUsd || rt.avgFareUsd <= 0) {
      rt.avgFareUsd = refFare;
    }

    const priceRatio = rt.avgFareUsd / Math.max(1, refFare);
    const priceDemandMult = Math.max(0.35, Math.min(1.45, Math.pow(priceRatio, -1.15 * spec.demandElasticity)));
    // Slight deterministic daily fluctuation so telemetry feels alive
    const wave = 1 + Math.sin(day * 0.27 + i * 1.9 + sub.id.length) * 0.05;
    const effectiveDemand = dailyDemand * priceDemandMult * wave;
    const offeredCap = unitCap * rt.dailyFreq * 2;
    const rawLF = effectiveDemand / Math.max(1, offeredCap);
    const loadFactor = Math.max(0.32, Math.min(0.95, rawLF * 0.92));
    const carried = Math.round(offeredCap * loadFactor);

    const ancillaryPerUnit = spec.isCargo ? 0 : sub.archetype === 'ulcc' ? 28 : sub.archetype === 'leisure_charter' ? 18 : 14;
    const dailyRev = Math.round(carried * (rt.avgFareUsd + ancillaryPerUnit));

    const sectors = rt.dailyFreq * 2;
    const fuelPrice = 0.88;
    const fuelCost = sectors * ((rt.distKm * (acType.fuelBurnPerKm || 2.8) + (acType.climbFuelL || 600)) * fuelPrice);
    const airportFees = sectors * (((apFrom.landingFee || 450) + (apTo.landingFee || 450)) * 0.55);
    const flightHours = sectors * (rt.distKm / speedKmh + 0.35);
    const crewMaint = flightHours * ((acType.crewPerFh || 850) + (acType.maintPerFh || 780));
    const leaseDaily = assignedAc.monthlyCost / 30;
    const opCost = (fuelCost + airportFees + crewMaint) * spec.unitCostMult + leaseDaily;
    const dailyCost = Math.round(opCost);
    const dailyNet = dailyRev - dailyCost;

    rt.dailyPax = carried;
    rt.loadFactorPct = Math.round(loadFactor * 100);
    rt.dailyRev = dailyRev;
    rt.dailyCost = dailyCost;
    rt.dailyNet = dailyNet;

    totalRev += dailyRev;
    totalCost += dailyCost;

    // Hub feeder pax connecting onto parent airline network
    if (!spec.isCargo && (rt.from === sub.hubCode || rt.to === sub.hubCode)) {
      totalHubFeederPax += Math.round(carried * spec.hubFeedRatio);
    }
  }

  // Charge idle owned aircraft daily fixed overhead
  for (let i = 0; i < sub.fleet.length; i++) {
    const f = sub.fleet[i];
    if (!f.assignedRouteId) {
      totalCost += Math.round(f.monthlyCost / 30);
    }
  }

  const dailyNet = totalRev - totalCost;
  sub.dailyRevenue = totalRev;
  sub.dailyCost = totalCost;
  sub.dailyHubFeederPax = totalHubFeederPax;
  sub.cashUsd = Math.round(sub.cashUsd + dailyNet);
  sub.cash = sub.cashUsd;

  sub._weekNetAccum = (sub._weekNetAccum || 0) + dailyNet;
  sub._weekDays = (sub._weekDays || 0) + 1;

  let dividendPaid = 0;
  if (day > 0 && (day % 7 === 0 || sub._weekDays >= 7)) {
    const wkNet = Math.round(sub._weekNetAccum);
    sub.weeklyNetProfit = wkNet;
    sub._weekNetAccum = 0;
    sub._weekDays = 0;

    // Transfer 35% of positive weekly profit as dividend when reserve cushion >= 25% of capital
    const minReserve = Math.round(sub.capitalUsd * 0.25);
    if (wkNet > 0 && sub.cashUsd > minReserve) {
      const targetDiv = Math.round(wkNet * 0.35);
      dividendPaid = Math.min(targetDiv, Math.max(0, sub.cashUsd - minReserve));
      if (dividendPaid > 0) {
        sub.cashUsd -= dividendPaid;
        sub.cash = sub.cashUsd;
        sub.totalDividendsPaid = Math.round((sub.totalDividendsPaid || 0) + dividendPaid);
      }
    }
  }

  return {
    dailyRev: totalRev,
    dailyCost: totalCost,
    dailyNet,
    dailyHubFeederPax: totalHubFeederPax,
    dividendPaid,
    leasedCount,
    retiredCount,
  };
}

/** Consolidate parent airline and all active subsidiaries into a Holding Group P&L. */
export function consolidateHoldingPL(
  parentRev: number,
  parentCost: number,
  subsidiaries: AirlineSubsidiary[]
): {
  totalRev: number;
  totalCost: number;
  netProfit: number;
  subsidiaryNet: number;
  subsidiaryCount: number;
} {
  let subRev = 0;
  let subCost = 0;
  let count = 0;
  for (let i = 0; i < subsidiaries.length; i++) {
    const s = subsidiaries[i];
    if (!s.active) continue;
    subRev += s.dailyRevenue;
    subCost += s.dailyCost;
    count += 1;
  }
  const totalRev = Math.round(parentRev + subRev);
  const totalCost = Math.round(parentCost + subCost);
  return {
    totalRev,
    totalCost,
    netProfit: totalRev - totalCost,
    subsidiaryNet: Math.round(subRev - subCost),
    subsidiaryCount: count,
  };
}
