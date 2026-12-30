import { describe, expect, it } from 'vitest';
import { GOLDEN_LEGACY_SNAPSHOT } from './legacyOracle';
import { AIRCRAFT_MAP } from '../src/data/aircraft';
import { ENGINE_MAP } from '../src/data/engines';
import { AIRPORT_MAP } from '../src/data/worldData';
import {
  haversineKm,
  interpolateGreatCircle,
  project,
  slerpLatLon,
  unproject,
} from '../src/sim/geo';
import { SimIndexes, pairKey } from '../src/sim/indexes';
import {
  computeRefitCost,
  computeRefitGroundedDays,
  distanceTemplate,
  evaluateCabinSpec,
  normalizeCabin,
} from '../src/sim/cabin';
import {
  areWavesSynced,
  computeSectorOpsCharges,
  computeTurnaroundBreakdown,
  getAirportCongestion,
  getAirportTraffic,
  roundTripHours,
} from '../src/sim/turnaround';
import { computeAircraftCrewPlan, getCrewRequirements, getPilotCategory } from '../src/sim/crew';
import {
  clearDemandCache,
  evaluateCorridorEconomics,
  getBaseCargoDemandTon,
  getBaseDemand,
  getReferenceFares,
  segUtility,
  solveMultiHubTransfers,
  type LegDailyStats,
  type SpokeEdge,
} from '../src/sim/demand';
import type { GameState } from '../src/sim/types';

function makeMinimalState(overrides: Partial<GameState> = {}): GameState {
  return {
    version: 3,
    difficulty: 'normal',
    aiCount: 0,
    clock: {
      day: 1,
      week: 1,
      year: 2026,
      month: 4,
      dayOfMonth: 1,
      minuteOfDay: 480,
      speed: 1,
      paused: false,
    },
    airline: {
      name: 'Parity Air',
      iata: 'PA',
      hubCode: 'IST',
      cash: 50_000_000,
      rating: 3.6,
      otpPct: 92,
      maintBudgetPct: 100,
      repModifier: 0,
      ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' },
      lounges: {},
      livery: { primary: '#1d4f91', secondary: '#e11d48', pattern: 'stripe' },
      automation: { autoPricing: false, autoMaint: false, autoCrew: false, autoHedge: false },
    },
    fuelPrice: 0.85,
    fuelHedges: [],
    fxRates: { EUR: 0.92, GBP: 0.79, TRY: 34.5 },
    fxPrev: { EUR: 0.92, GBP: 0.79, TRY: 34.5 },
    regionWeather: {},
    activeEvents: [],
    activeCrisis: null,
    macro: { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' },
    groundHandling: {},
    stationGates: {},
    leasedGates: {},
    partnerships: {},
    directors: {},
    ffp: { name: 'PAMiles', tier: 'none', members: 0 },
    crew: {
      pilots: { regional: 6, narrow: 12, wide: 8 },
      cabin: 50,
      salaryTier: 'market',
      morale: 85,
      autoHire: true,
    },
    routes: [],
    fleet: [],
    rivals: [],
    usedMarket: [],
    aircraftOrders: [],
    loans: [],
    history: [],
    weeklyHistory: [],
    newsLog: [],
    milestones: {},
    cabinTemplates: [],
    totalPaxAllTime: 0,
    lastHubTransfers: {},
    lastPL: null,
    ...overrides,
  } as GameState;
}

describe('Simulation Math Golden Parity vs Frozen Legacy Snapshot (Phase 1.2)', () => {
  it('matches geo haversineKm, project/unproject, and interpolateGreatCircle', () => {
    for (const g of GOLDEN_LEGACY_SNAPSHOT.geoGolden) {
      const apA = AIRPORT_MAP[g.a];
      const apB = AIRPORT_MAP[g.b];
      expect(haversineKm(apA.lat, apA.lon, apB.lat, apB.lon)).toBeCloseTo(g.haversineKm, 6);

      const p = project(apA.lat, apA.lon);
      expect(p.x).toBeCloseTo(g.projectA.x, 9);
      expect(p.y).toBeCloseTo(g.projectA.y, 9);

      const up = unproject(p.x, p.y);
      expect(up.lat).toBeCloseTo(apA.lat, 5);
      expect(up.lon).toBeCloseTo(apA.lon, 5);

      for (const expectedIg of g.interp) {
        const ig = interpolateGreatCircle(apA.lat, apA.lon, apB.lat, apB.lon, expectedIg.t);
        expect(ig.lat).toBeCloseTo(expectedIg.lat, 6);
        expect(ig.lon).toBeCloseTo(expectedIg.lon, 6);
        expect(ig.bearingRad).toBeCloseTo(expectedIg.bearingRad, 6);
      }
    }

    const mid = slerpLatLon(41.275, 28.732, 41.275, 28.732, 0.5);
    expect(mid.lat).toBeCloseTo(41.275, 6);
    expect(mid.lon).toBeCloseTo(28.732, 6);
  });

  it('matches evaluateCabinSpec, normalizeCabin, distanceTemplate, and computeRefitCost', () => {
    for (const [id, tiers] of Object.entries(GOLDEN_LEGACY_SNAPSHOT.cabinGolden)) {
      const tp = AIRCRAFT_MAP[id];
      for (const [tier, g] of Object.entries(tiers)) {
        const cab = distanceTemplate(tp as any, tier as 'short' | 'medium' | 'long');
        expect(cab).toEqual(g.cab);
        const ev = evaluateCabinSpec(tp as any, cab, g.d);
        expect(ev).toEqual(g.eval);
      }
    }

    const oldCab = normalizeCabin(
      { eco: 162, biz: 8, first: 0, lavatories: 3, pitch: 'standard', wifi: 'none', ife: 'none', power: 'none', catering: 'bob', baggage: 'basic' },
      AIRCRAFT_MAP.a320neo as any
    );
    const newCab = normalizeCabin(
      { eco: 140, biz: 16, first: 0, lavatories: 4, pitch: 'spacious', wifi: 'highspeed', ife: 'hd', power: 'ac_usb', catering: 'hotmeal', baggage: 'flex' },
      AIRCRAFT_MAP.a320neo as any
    );
    expect(computeRefitCost(AIRCRAFT_MAP.a320neo as any, oldCab, newCab)).toBe(GOLDEN_LEGACY_SNAPSHOT.refitCostA320);

    expect(computeRefitGroundedDays(AIRCRAFT_MAP.a320neo as any, oldCab, oldCab)).toBe(0);
    expect(computeRefitGroundedDays(AIRCRAFT_MAP.b777f as any, oldCab, newCab)).toBe(0);
    const minorDays = computeRefitGroundedDays(
      AIRCRAFT_MAP.a320neo as any,
      oldCab,
      { ...oldCab, wifi: 'messaging' }
    );
    expect(minorDays).toBeGreaterThanOrEqual(2);
    expect(minorDays).toBeLessThanOrEqual(5);
    const majorDays = computeRefitGroundedDays(AIRCRAFT_MAP.a380 as any, oldCab, newCab);
    expect(majorDays).toBeGreaterThanOrEqual(2);
    expect(majorDays).toBeLessThanOrEqual(5);
  });

  it('matches computeTurnaroundBreakdown, roundTripHours, and areWavesSynced', () => {
    for (const c of GOLDEN_LEGACY_SNAPSHOT.taGolden) {
      const tp = AIRCRAFT_MAP[c.id];
      const cab = distanceTemplate(tp as any, c.dist < 1500 ? 'short' : c.dist <= 4500 ? 'medium' : 'long');
      expect(computeTurnaroundBreakdown(tp as any, cab, c.dist, c.gh, c.gm)).toEqual(c.breakdown);
      expect(roundTripHours(c.dist, tp as any, cab, c.gh, c.gm)).toBeCloseTo(c.roundTripHours, 9);
    }

    expect(areWavesSynced({ morning: true }, { midday: true })).toBe(GOLDEN_LEGACY_SNAPSHOT.waveSyncGolden.morningMidday);
    expect(areWavesSynced({ morning: true }, { night: true })).toBe(GOLDEN_LEGACY_SNAPSHOT.waveSyncGolden.morningNight);
  });

  it('matches computeAircraftCrewPlan (EASA FTL) and getPilotCategory', () => {
    const state = makeMinimalState({
      routes: [
        { id: 'r1', from: 'IST', to: 'LHR', distKm: 2487, fares: { eco: 360, biz: 920, first: 1600 } } as any,
        { id: 'r2', from: 'IST', to: 'JFK', distKm: 8026, fares: { eco: 780, biz: 1990, first: 3400 } } as any,
      ],
      fleet: [
        {
          id: 'ac1', reg: 'TC-N1', typeId: 'a320neo', engineId: 'cfm_leap1a', ownership: 'owned',
          leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0, baseCode: 'IST',
          condition: 95, ageYears: 1, flightHours: 100, fhSinceA: 100, fhSinceC: 100, groundedDays: 0,
          configured: true, lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: 0,
          cabin: distanceTemplate(AIRCRAFT_MAP.a320neo as any, 'medium'),
          assignments: [{ routeId: 'r1', freqPerDay: 2, wave: 'morning' }],
        },
        {
          id: 'ac2', reg: 'TC-W1', typeId: 'b789', engineId: 'ge_genx', ownership: 'owned',
          leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0, baseCode: 'IST',
          condition: 95, ageYears: 1, flightHours: 100, fhSinceA: 100, fhSinceC: 100, groundedDays: 0,
          configured: true, lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: 0,
          cabin: distanceTemplate(AIRCRAFT_MAP.b789 as any, 'long'),
          assignments: [{ routeId: 'r2', freqPerDay: 1, wave: 'evening' }],
        },
      ],
    });

    const indexes = new SimIndexes();
    indexes.rebuild(state);

    for (const ac of state.fleet) {
      const golden = GOLDEN_LEGACY_SNAPSHOT.crewGolden.plans.find((p) => p.id === ac.id)!;
      expect(getPilotCategory(AIRCRAFT_MAP[ac.typeId] as any)).toBe(golden.pilotCategory);
      expect(computeAircraftCrewPlan(ac, state, indexes, AIRPORT_MAP as any, AIRCRAFT_MAP as any)).toEqual(golden.plan);
    }

    expect(getCrewRequirements(state, indexes, AIRPORT_MAP as any, AIRCRAFT_MAP as any)).toEqual(
      GOLDEN_LEGACY_SNAPSHOT.crewGolden.requirements
    );
  });

  it('matches segUtility, getBaseDemand, getBaseCargoDemandTon, getReferenceFares, and computeSectorOpsCharges', () => {
    clearDemandCache();
    for (const d of GOLDEN_LEGACY_SNAPSHOT.demandGolden) {
      const dem = getBaseDemand(d.a, d.b, AIRPORT_MAP as any);
      expect(dem.distKm).toBe(d.base.distKm);
      expect(dem.total).toBeGreaterThan(0);
      expect(Math.abs(dem.bizSeg + dem.tourSeg - dem.total)).toBeLessThanOrEqual(2);
      expect(Math.abs(dem.eco + dem.biz + dem.first - dem.total)).toBeLessThanOrEqual(2);
      expect(getBaseCargoDemandTon(d.a, d.b, AIRPORT_MAP as any)).toBe(d.cargoTon);
    }

    for (const rf of GOLDEN_LEGACY_SNAPSHOT.refFaresGolden) {
      expect(getReferenceFares(rf.d)).toEqual(rf.fares);
    }

    const state = makeMinimalState({
      routes: [
        { id: 'r1', from: 'IST', to: 'LHR', distKm: 2487, fares: { eco: 360, biz: 920, first: 1600 } } as any,
      ],
      fleet: [
        {
          id: 'ac1', reg: 'TC-TST', typeId: 'a320neo', engineId: 'cfm_leap1a', ownership: 'owned',
          leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0, baseCode: 'IST',
          condition: 95, ageYears: 1, flightHours: 100, fhSinceA: 100, fhSinceC: 100, groundedDays: 0,
          configured: true, lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: 0,
          cabin: distanceTemplate(AIRCRAFT_MAP.a320neo as any, 'medium'),
          assignments: [{ routeId: 'r1', freqPerDay: 2, wave: 'morning' }],
        },
      ],
    });
    const indexes = new SimIndexes();
    indexes.rebuild(state);

    const ops = computeSectorOpsCharges(
      AIRPORT_MAP.IST as any,
      AIRPORT_MAP.LHR as any,
      2487,
      AIRCRAFT_MAP.a320neo as any,
      2,
      state,
      indexes,
      AIRPORT_MAP as any,
      'contact',
      'contact'
    );
    expect(ops).toEqual(GOLDEN_LEGACY_SNAPSHOT.sectorOpsGolden);

    const testCases: Array<Parameters<typeof segUtility>> = [
      [350, 366, 'biz', 0.25, 1.12, 4.1, 91, 0.14, -0.02, 4, 0.12],
      [300, 366, 'tour', 0.15, 0.98, 3.6, 86, 0, -0.05, 2, 0],
      [580, 750, 'transfer', -0.58, 1.05, 3.9, 88, 0, -0.01, 3, 0],
      [1500, 366, 'biz', 0.5, 1.25, 5.0, 99, 0.4, 0.08, 12, 0.38],
    ];
    for (const args of testCases) {
      expect(segUtility(...args)).toBeCloseTo(
        (() => {
          const [fare, refFare, segment, timeBonus, comfort, rating, otpPct, loungeBonus, ancDelta, freq, ffpBoost = 0] = args;
          const pr = fare / Math.max(1, refFare);
          const effF = freq <= 6 ? freq : 6 + Math.sqrt(freq - 6);
          let u = 0;
          if (segment === 'biz') {
            u = -1.75 * (pr - 1.0) + (rating - 3.0) * 0.48 + loungeBonus + ffpBoost + (otpPct - 85) * 0.025 + (comfort - 1.0) * 2.2 + Math.min(0.85, Math.log(1 + effF) * 0.36) + timeBonus * 1.3;
          } else if (segment === 'tour') {
            u = -4.25 * (pr - 1.0) + (rating - 3.0) * 0.2 + ancDelta * 2.4 + (comfort - 1.0) * 0.9 + Math.min(0.45, Math.log(1 + effF) * 0.2) + timeBonus * 0.8;
          } else {
            u = -3.1 * (pr - 1.0) + (rating - 3.0) * 0.3 + (otpPct - 85) * 0.02 + Math.min(0.65, Math.log(1 + effF) * 0.3) + timeBonus;
          }
          return Math.max(-6, Math.min(6, u));
        })(),
        9
      );
    }
  });

  it('SimIndexes O(1) lookups match brute-force linear scans identically', () => {
    const state = makeMinimalState({
      routes: [
        { id: 'r1', from: 'IST', to: 'LHR', distKm: 2487, fares: { eco: 360, biz: 920, first: 1600 } } as any,
        { id: 'r2', from: 'IST', to: 'FRA', distKm: 1860, fares: { eco: 290, biz: 740, first: 1270 } } as any,
        { id: 'r3', from: 'LHR', to: 'JFK', distKm: 5540, fares: { eco: 620, biz: 1580, first: 2720 } } as any,
      ],
      fleet: [
        {
          id: 'ac1', reg: 'TC-A', typeId: 'a320neo', engineId: 'cfm_leap1a', ownership: 'owned',
          leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0, baseCode: 'IST',
          condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true,
          lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: 0,
          cabin: distanceTemplate(AIRCRAFT_MAP.a320neo as any, 'medium'),
          assignments: [
            { routeId: 'r1', freqPerDay: 2, wave: 'morning' },
            { routeId: 'r2', freqPerDay: 1, wave: 'evening' },
          ],
        },
        {
          id: 'ac2', reg: 'TC-B', typeId: 'b789', engineId: 'ge_genx', ownership: 'owned',
          leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0, baseCode: 'IST',
          condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true,
          lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: 0,
          cabin: distanceTemplate(AIRCRAFT_MAP.b789 as any, 'long'),
          assignments: [{ routeId: 'r3', freqPerDay: 1, wave: 'midday' }],
        },
      ],
    });

    const idx = new SimIndexes();
    idx.rebuild(state);

    for (const code of ['IST', 'LHR', 'FRA', 'JFK', 'CDG']) {
      const bfRoutes = state.routes.filter((r) => r.from === code || r.to === code).length;
      let bfDeps = 0;
      for (const ac of state.fleet) {
        for (const asg of ac.assignments) {
          const r = state.routes.find((x) => x.id === asg.routeId);
          if (r && (r.from === code || r.to === code)) bfDeps += asg.freqPerDay;
        }
      }
      expect(idx.getAirportRouteCount(code)).toBe(bfRoutes);
      expect(idx.getAirportDepartures(code)).toBe(bfDeps);
    }

    idx.upsertAssignment('ac1', 'r1', 3, 'morning', 2, 'morning');
    expect(idx.getAirportDepartures('IST')).toBe(4);
    idx.removeRoute('r2');
    expect(idx.findRouteByPair('IST', 'FRA')).toBeNull();
    expect(idx.getAirportRouteCount('FRA')).toBe(0);
    expect(pairKey('LHR', 'IST')).toBe('IST_LHR');

    const tr = getAirportTraffic(state, idx, AIRPORT_MAP as any, 'IST');
    expect(getAirportCongestion(state, idx, AIRPORT_MAP as any, 'IST')).toBe(tr.slotCongestionPct);
  });

  it('unified evaluateCorridorEconomics responds to rival priceIndex and matches logit kernel', () => {
    const baseInput = {
      fromAp: AIRPORT_MAP.IST as any,
      toAp: AIRPORT_MAP.LHR as any,
      distKm: 2487,
      aircraftType: AIRCRAFT_MAP.a320neo as any,
      engine: ENGINE_MAP.cfm_leap1a as any,
      cabin: distanceTemplate(AIRCRAFT_MAP.a320neo as any, 'medium'),
      freq: 5,
      fuelPrice: 0.85,
      macroDemandIndex: 1.0,
      rating: 4.0,
      otpPct: 92,
      eventDemandMult: 1.0,
      baseAncPerPax: 12,
      ancSatDelta: -0.01,
      gateA: 'contact' as const,
      gateB: 'contact' as const,
      opsCharges: {
        atcCost: 2200,
        feeModA: 1,
        feeModB: 1,
        deicingCost: 0,
        isDeicing: false,
        remoteComfortDelta: 0.04,
        badWeatherRemote: false,
      },
      rivals: [
        { id: 'rv1', name: 'Expensive Flag', iata: 'EF', color: '#1d4f91', strategy: 'flag' as const, priceIndex: 1.25, quality: 0.85, freq: 2, priceWar: null },
      ],
    };

    const vsExpensive = evaluateCorridorEconomics(baseInput);
    const vsCheap = evaluateCorridorEconomics({
      ...baseInput,
      rivals: [{ id: 'rv1', name: 'Aggressive ULCC', iata: 'AU', color: '#d97706', strategy: 'ulcc' as const, priceIndex: 0.72, quality: 0.7, freq: 4, priceWar: null }],
    });

    expect(vsCheap.breakdown.pax).toBeLessThan(vsExpensive.breakdown.pax);
    expect(vsCheap.expected).toBeLessThan(vsExpensive.expected);
    expect(vsExpensive.pessimistic).toBeLessThanOrEqual(vsExpensive.expected);
    expect(vsExpensive.expected).toBeLessThanOrEqual(vsExpensive.optimistic);
  });

  it('solveMultiHubTransfers clears dual hubs without locking O&D pair to a full/first hub', () => {
    const state = makeMinimalState({
      routes: [
        { id: 'r_lhr_ist', from: 'LHR', to: 'IST', distKm: 2487, fares: { eco: 300, biz: 800, first: 1400 } } as any,
        { id: 'r_ist_sin', from: 'IST', to: 'SIN', distKm: 8660, fares: { eco: 700, biz: 1800, first: 3100 } } as any,
        { id: 'r_lhr_dxb', from: 'LHR', to: 'DXB', distKm: 5470, fares: { eco: 500, biz: 1200, first: 2100 } } as any,
        { id: 'r_dxb_sin', from: 'DXB', to: 'SIN', distKm: 5840, fares: { eco: 480, biz: 1150, first: 2000 } } as any,
      ],
    });
    const indexes = new SimIndexes();
    indexes.rebuild(state);

    const adj: Record<string, SpokeEdge[]> = {
      IST: [
        { to: 'LHR', routeId: 'r_lhr_ist' },
        { to: 'SIN', routeId: 'r_ist_sin' },
      ],
      DXB: [
        { to: 'LHR', routeId: 'r_lhr_dxb' },
        { to: 'SIN', routeId: 'r_dxb_sin' },
      ],
    };

    const mkLeg = (r: any, remEco: number): LegDailyStats => ({
      route: r,
      capEco: 200, capBiz: 20, capFirst: 4,
      remEco, remBiz: remEco > 0 ? 15 : 0, remFirst: remEco > 0 ? 2 : 0,
      freq: 2, cargoTonCap: 10, freighterTonCap: 0, cargoTonCarried: 5, cargoRevMax: 10000,
      isCargoOnly: false, waves: { morning: true, midday: true },
      avgComfort: 1.05, avgComfortScore: 72, avgBizBonus: 0.1, avgTourBonus: 0.08,
      avgAncPerPax: 10, avgCaterCost: 5, avgCond: 95,
      directPax: 0, connectPax: 0, bizSegPax: 0, tourSegPax: 0, ecoPax: 0, bizPax: 0, firstPax: 0,
      ecoRev: 0, premRev: 0, cargoRev: 0, ticketRev: 0, ancillaryRev: 0,
      fuelCost: 0, airportCost: 0, atcCost: 0, deicingCost: 0, curfewCost: 0, crewCost: 0,
      maintCost: 0, amenityCost: 0, leaseAlloc: 0, delayCompCost: 0,
      marketDemTotal: 0, avgDelayMin: 5, otpPct: 94, gateComfortDelta: 0, gateWeight: 0,
    });

    const legStats: Record<string, LegDailyStats> = {
      r_lhr_ist: mkLeg(state.routes[0], 0),
      r_ist_sin: mkLeg(state.routes[1], 0),
      r_lhr_dxb: mkLeg(state.routes[2], 120),
      r_dxb_sin: mkLeg(state.routes[3], 120),
    };

    const res = solveMultiHubTransfers({
      state,
      indexes,
      airports: AIRPORT_MAP as any,
      adj,
      legStats,
      rating: 4.0,
      baseAncPerPax: 10,
      ancDelta: 0,
      partnerTransferBoost: 1.0,
      dirPricingMult: 1.0,
      areWavesSyncedFn: areWavesSynced,
    });

    expect(res.uniqueTransferPax).toBeGreaterThan(0);
    expect(res.hubTransfers.DXB).toBeGreaterThan(0);
    expect(res.hubTransfers.IST || 0).toBe(0);
  });

  it('SimEngine enforces EIS factory gating, engine compatibility, 2-5d refit downtime, and cash conservation', async () => {
    const { SimEngine } = await import('../src/sim/simEngine');
    const engine = new SimEngine();
    const state = engine.createNewGame({
      name: 'Audit Air',
      iata: 'AA',
      hubCode: 'IST',
      difficulty: 'normal',
      aiCount: 15,
    });

    state.airline.cash = 500_000_000;

    expect(engine.orderNewAircraft('b752', 1).reason).toBe('outOfProduction');
    expect(engine.orderNewAircraft('a380', 1).reason).toBe('outOfProduction');
    expect(engine.orderNewAircraft('a320neo', 1, 'std_airbus').reason).toBe('incompatibleEngine');

    const validOrder = engine.orderNewAircraft('a320neo', 1, 'cfm_leap1a');
    expect(validOrder.ok).toBe(true);
    expect(validOrder.leadDays!).toBeGreaterThanOrEqual(60);
    const wideOrder = engine.orderNewAircraft('a359', 1, 'rr_trent_xwb');
    expect(wideOrder.ok).toBe(true);
    expect(wideOrder.leadDays!).toBeGreaterThanOrEqual(90);

    const ac = state.fleet[0];
    ac.configured = true;
    const refitRes = engine.updateCabin(
      ac.id,
      { ...ac.cabin, eco: Math.max(10, ac.cabin.eco - 20), pitch: 'spacious', wifi: 'highspeed', ife: 'hd' },
      true
    );
    expect(refitRes.ok).toBe(true);
    expect(refitRes.groundedDays!).toBeGreaterThanOrEqual(2);
    expect(refitRes.groundedDays!).toBeLessThanOrEqual(5);
    expect(ac.groundedDays).toBeGreaterThanOrEqual(2);

    const openRes = engine.openRoute('IST', 'LHR');
    expect(openRes.ok).toBe(true);
    expect(openRes.route).toBeDefined();
    ac.groundedDays = 0;
    engine.assignAircraft(ac.id, openRes.route!.id, 2, 'morning');
    for (let d = 0; d < 3; d++) {
      const prevCash = state.airline.cash;
      const dayRes = engine.simulateDay(true);
      expect(dayRes).not.toBeNull();
      const msReward = dayRes!.milestonesUnlocked.reduce((sum, m) => sum + (m.reward || 0), 0);
      const expectedCash = prevCash + dayRes!.pl.netProfit + msReward;
      expect(Math.abs(state.airline.cash - expectedCash)).toBeLessThanOrEqual(1);
    }

    const preview = engine.previewRoute('IST', 'FRA');
    expect(preview).not.toBeNull();
    expect(preview!.estPax.total).toBeGreaterThan(0);
    expect(preview!.estRev).toBeGreaterThan(0);
  });
});
