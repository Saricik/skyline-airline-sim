import { describe, expect, it } from 'vitest';
import { AIRCRAFT_MAP, AIRCRAFT_TYPES } from '../src/data/aircraft';
import { AIRPORTS, AIRPORT_MAP } from '../src/data/worldData';
import {
  ALLIANCE_BRAND_MIN_RATING,
  assignPhysicalRivalFleet,
  computeGatewayPartnerFeed,
  createDefaultAlliances,
  joinAlliance,
  liquidateRivalFleetToUsedMarket,
  spawnStartupEntrant,
} from '../src/sim/alliances';
import {
  createInitialRegionalEconomy,
  generateUpcomingMegaEvents,
  getForecastWithinDays,
  stepRegionalEconomy,
  updateCorridorStimulation,
} from '../src/sim/worldEconomy';
import {
  computeCharterDailyAllocation,
  evaluateCorporateRfpEligibility,
  evaluatePsoCompliance,
  generateCharterOffers,
  generateCorporateRfps,
  generatePsoTenders,
} from '../src/sim/contracts';
import {
  consolidateHoldingPL,
  createMarketingCampaign,
  createSubsidiary,
  getMarketingAwarenessBoost,
  stepMarketingCampaigns,
} from '../src/sim/subsidiaries';
import {
  evaluateMultiClassCargo,
  getColdChainKitQuote,
  segmentCargoDemand,
  solveCargoHubTransshipment,
} from '../src/sim/cargo';
import {
  DEFAULT_RESTRICTION_ZONES,
  computeDetouredGreatCircle,
  evaluateAirFreedom,
} from '../src/sim/airspace';
import type { Rival } from '../src/sim/types';

function mkRival(id: string, hub: string, strategy: Rival['strategy'] = 'flag'): Rival {
  return {
    id,
    name: `Rival ${id}`,
    iata: id.slice(0, 2).toUpperCase(),
    color: '#2563eb',
    hub,
    strategy,
    priceIndex: 1.0,
    quality: 0.85,
    fleetCount: 12,
    cash: 25_000_000,
    avgLF: 78,
    weeklyProfit: 350_000,
    bankrupt: false,
    bankruptStreak: 0,
    targetRoutes: 20,
    totalPaxWeek: 12000,
    lossStreaks: {},
    routes: [
      { from: hub, to: 'IST', freq: 2, weeklyProfit: 100_000 },
      { from: hub, to: 'LHR', freq: 2, weeklyProfit: 120_000 },
    ],
    priceWars: {},
  };
}

describe('Phase 3 Wave A — Pure Living World Modules (Steps 3.1–3.5)', () => {
  it('Alliances: 3 global alliances, rating/OTP-gated gateway feed, physicalized rival fleet & startup entrant', () => {
    const rivals = [mkRival('rv1', 'FRA', 'flag'), mkRival('rv2', 'SIN', 'hub_connector'), mkRival('rv3', 'DUB', 'ulcc')];
    let alliances = createDefaultAlliances(rivals);
    expect(alliances.length).toBe(3);

    const joined = joinAlliance(alliances, alliances[0].id, 4.1, 88, 1);
    expect(joined.ok).toBe(true);
    alliances = joined.alliances;

    // Qualified player (>= 3.8★ and >= 82% OTP) receives gateway feed
    const qualified = computeGatewayPartnerFeed({
      playerStations: new Set(['IST', 'FRA']),
      playerRating: ALLIANCE_BRAND_MIN_RATING + 0.3,
      playerOtpPct: 90,
      partnerships: {},
      rivals,
      alliances,
    });
    expect(qualified.totalFeedMultiplier).toBeGreaterThan(1.0);
    expect(qualified.blockedLowRating).toBe(false);

    // Unqualified player (< 3.8★) is blocked from alliance feed
    const blocked = computeGatewayPartnerFeed({
      playerStations: new Set(['IST', 'FRA']),
      playerRating: 3.1,
      playerOtpPct: 90,
      partnerships: {},
      rivals,
      alliances,
    });
    expect(blocked.blockedLowRating).toBe(true);

    // Physicalized rival fleet respects archetype and runway
    const fleet = assignPhysicalRivalFleet(rivals[2], AIRCRAFT_TYPES as any, AIRPORT_MAP as any);
    expect(fleet.length).toBeGreaterThan(0);
    let nextId = 1;
    const used = liquidateRivalFleetToUsedMarket(rivals[2].name, fleet, AIRCRAFT_MAP as any, (p) => `${p}_${nextId++}`);
    expect(used.length).toBeGreaterThan(0);

    const entrant = spawnStartupEntrant({
      id: 'startup_1',
      hubCode: 'BCN',
      targetAirports: ['LHR', 'CDG', 'FCO', 'AMS', 'MAD'],
      strategy: 'ulcc',
    });
    expect(entrant.id.length).toBeGreaterThan(0);
    expect(entrant.cash).toBeGreaterThan(0);
  });

  it('World Economy: 7-region cycles, low-fare latent demand stimulation (+15%..+35%), and 90-day mega-event forecast', () => {
    const eco = createInitialRegionalEconomy();
    expect(Object.keys(eco).length).toBe(7);
    const nextEco = stepRegionalEconomy(eco);
    expect(Object.keys(nextEco).length).toBe(7);

    // Low fare (< 0.78× refFare) stimulates demand over 60-90 days
    let stimMap: Record<string, any> = {};
    for (let d = 0; d < 75; d++) {
      const updated = updateCorridorStimulation(stimMap, 'IST', 'BCN', 140, 220, true);
      stimMap[updated.pairKey] = updated;
    }
    expect(stimMap['BCN_IST'].bonusRatio).toBeGreaterThanOrEqual(0.15);
    expect(stimMap['BCN_IST'].bonusRatio).toBeLessThanOrEqual(0.35);

    const megaEvents = generateUpcomingMegaEvents(1, 2026);
    const upcoming90 = getForecastWithinDays(megaEvents, 1, 90);
    expect(megaEvents.length).toBeGreaterThan(0);
    expect(Array.isArray(upcoming90)).toBe(true);
  });

  it('Contracts & Subsidiaries: PSO <1500m, Charter blocks, Corporate RFPs, marketing & holding consolidation', () => {
    const psoTenders = generatePsoTenders(AIRPORTS as any, 'IST');
    expect(psoTenders.length).toBeGreaterThan(0);
    const psoRes = evaluatePsoCompliance(psoTenders[0], 7, 92);
    expect(typeof psoRes.compliant).toBe('boolean');

    const charters = generateCharterOffers('IST', AIRPORT_MAP as any, 4);
    expect(charters.length).toBeGreaterThan(0);
    const chAlloc = computeCharterDailyAllocation({ ...charters[0], active: true, remainingDays: 30 }, 180);
    expect(chAlloc.blockedSeats).toBeGreaterThan(0);
    expect(chAlloc.blockedSeats).toBeLessThanOrEqual(180);

    const rfps = generateCorporateRfps(AIRPORTS as any, 1);
    expect(rfps.length).toBeGreaterThan(0);
    const rfpOk = evaluateCorporateRfpEligibility(rfps[0], 3, 91, true);
    expect(rfpOk.eligible).toBe(true);
    const rfpBad = evaluateCorporateRfpEligibility(rfps[0], 1, 78, false);
    expect(rfpBad.eligible).toBe(false);

    // Marketing campaign + Holding P&L consolidation
    const camp = createMarketingCampaign({
      id: 'mk1',
      scope: 'route',
      target: 'IST_LHR',
      durationDays: 30,
    });
    expect(getMarketingAwarenessBoost([camp], 'IST', 'LHR')).toBeGreaterThan(0);
    const stepped = stepMarketingCampaigns([camp]);
    expect(stepped[0].daysLeft).toBe(29);

    const sub = createSubsidiary({
      id: 'sub1',
      name: 'Anadolu Feeder',
      iata: 'AF',
      hubCode: 'ESB',
      aocCountry: 'TR',
      archetype: 'regional_feeder',
      livery: { primary: '#0369a1', secondary: '#f59e0b', pattern: 'stripe' },
    });
    sub.active = true;
    sub.dailyRevenue = 120_000;
    sub.dailyCost = 78_000;
    const cons = consolidateHoldingPL(400_000, 300_000, [sub]);
    expect(cons.netProfit).toBe(142_000);
    expect(cons.subsidiaryNet).toBe(42_000);
  });

  it('Cargo: General / Express / Cold-Chain ULD gating, tariff elasticity, and night-wave hub transshipment', () => {
    const demand = segmentCargoDemand(100, AIRPORT_MAP.IST as any, AIRPORT_MAP.JFK as any, 8026);
    expect(demand.generalTon + demand.expressTon + demand.coldChainTon).toBeCloseTo(100, 1);

    expect(getColdChainKitQuote(true).cost).toBeGreaterThan(getColdChainKitQuote(false).cost);

    const noKit = evaluateMultiClassCargo({
      demand,
      capacityTon: 80,
      distKm: 3500,
      freq: 2,
      hasColdChainKit: false,
    });
    const withKit = evaluateMultiClassCargo({
      demand,
      capacityTon: 80,
      distKm: 3500,
      freq: 2,
      hasColdChainKit: true,
    });
    expect(noKit.carried.coldChainTon).toBe(0);
    expect(noKit.coldChainBlocked).toBe(true);
    expect(withKit.carried.coldChainTon).toBeGreaterThan(0);
    expect(withKit.revenueUsd.total).toBeGreaterThan(noKit.revenueUsd.total);

    const trans = solveCargoHubTransshipment({
      legs: [
        { routeId: 'c1', from: 'IST', to: 'LHR', distKm: 2487, remTonCap: 40, wave: 'night', avgRatePerKg: 2.1, hasColdChainKit: true },
        { routeId: 'c2', from: 'IST', to: 'DXB', distKm: 3000, remTonCap: 50, wave: 'night', avgRatePerKg: 2.6, hasColdChainKit: true },
      ],
      airports: AIRPORT_MAP as any,
      baseCargoDemandFn: () => 25,
    });
    expect(trans.totalTransshippedTon).toBeGreaterThan(0);
  });

  it('Airspace: 1st–4th vs EU Open Skies vs 5th-Freedom vs Sandbox & restriction zone detour (+8%..+25%)', () => {
    // 1st–4th home country open
    expect(
      evaluateAirFreedom({
        homeCountry: 'TR',
        fromAp: AIRPORT_MAP.IST as any,
        toAp: AIRPORT_MAP.JFK as any,
      }).allowed
    ).toBe(true);

    // US domestic cabotage blocked for TR airline unless sandbox
    expect(
      evaluateAirFreedom({
        homeCountry: 'TR',
        fromAp: AIRPORT_MAP.JFK as any,
        toAp: AIRPORT_MAP.LAX as any,
      }).allowed
    ).toBe(false);
    expect(
      evaluateAirFreedom({
        homeCountry: 'TR',
        fromAp: AIRPORT_MAP.JFK as any,
        toAp: AIRPORT_MAP.LAX as any,
        openSkiesSandbox: true,
      }).allowed
    ).toBe(true);

    // EU Single Aviation Market allows intra-EU for EU carrier
    expect(
      evaluateAirFreedom({
        homeCountry: 'DE',
        fromAp: AIRPORT_MAP.CDG as any,
        toAp: AIRPORT_MAP.MAD as any,
      }).allowed
    ).toBe(true);

    // Restriction zone detour arc adds distance & fuel penalty cleanly
    const detour = computeDetouredGreatCircle(
      AIRPORT_MAP.LHR as any,
      AIRPORT_MAP.HND as any,
      DEFAULT_RESTRICTION_ZONES.filter((z) => z.active)
    );
    expect(detour.effectiveDistKm).toBeGreaterThanOrEqual(detour.directDistKm);
    expect(detour.waypoints.length).toBeGreaterThanOrEqual(2);
  });

  it('Historical Starting Eras (1970/1995/2010/2026) and JSON Mod Pack Validator', async () => {
    const { HISTORICAL_ERAS, isAircraftAvailableInYear } = await import('../src/data/eras/eras');
    const { validateModManifest, exportCabinPresetJson, importCabinPresetJson } = await import('../src/mods/modLoader');

    expect(HISTORICAL_ERAS.length).toBe(4);
    expect(isAircraftAvailableInYear(AIRCRAFT_MAP.a359, 1970)).toBe(false);
    expect(isAircraftAvailableInYear(AIRCRAFT_MAP.a359, 2026)).toBe(true);
    expect(isAircraftAvailableInYear(AIRCRAFT_MAP.b752, 1995)).toBe(true);
    expect(isAircraftAvailableInYear(AIRCRAFT_MAP.b752, 2026)).toBe(false);

    const validMod = validateModManifest({
      schemaVersion: 1,
      id: 'test-pack',
      name: 'Test Mod Pack',
      version: '1.0.0',
      author: 'Verifier',
    });
    expect(validMod.ok).toBe(true);

    const badMod = validateModManifest({ name: 'Missing ID' });
    expect(badMod.ok).toBe(false);

    const presetJson = exportCabinPresetJson(
      'ULCC 186Y',
      'a320neo',
      { eco: 186, biz: 0, first: 0 }
    );
    const parsedPreset = importCabinPresetJson(presetJson);
    expect(parsedPreset.ok).toBe(true);
    expect(parsedPreset.preset?.aircraftTypeId).toBe('a320neo');
  });
});
