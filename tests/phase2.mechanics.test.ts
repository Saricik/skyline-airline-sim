import { describe, expect, it } from 'vitest';
import { AIRCRAFT_MAP } from '../src/data/aircraft';
import { ENGINE_MAP } from '../src/data/engines';
import { AIRPORT_MAP } from '../src/data/worldData';
import {
  computeMarketLeakageBreakdown,
  evaluateCatchmentItineraryChoice,
  getHsrCompetition,
} from '../src/sim/itinerary';
import {
  computeHourlyBankCongestion,
  computeMctConnectionUtility,
  createSlotPortfolio,
  evaluateSlotCompliance8020,
  getAirportSlotLevel,
} from '../src/sim/slots';
import {
  buildTriangleRotation,
  buildWPatternRotation,
  compileRotationLegs,
  validateRotation,
} from '../src/sim/rotations';
import {
  D_CHECK_INTERVAL_FH,
  computeCheckQuote,
  computeFleetCommonality,
} from '../src/sim/mro';
import {
  DRY_LEASE_DISCOUNTS,
  computeBondTerms,
  computeDryLeaseMonthly,
  computeFinancialStatements,
  computeLeaseBuyoutQuote,
  computeRmPolicyEffects,
} from '../src/sim/accounting';
import {
  computeOemStanding,
  computeTakeoffPerformance,
  getP2FConversionQuote,
} from '../src/sim/performance';
import { computeRefitGroundedDays, distanceTemplate } from '../src/sim/cabin';
import type { Aircraft, GameState, RivalOnPair } from '../src/sim/types';

function mkAc(id: string, typeId: string, overrides: Partial<Aircraft> = {}): Aircraft {
  const tp = AIRCRAFT_MAP[typeId];
  return {
    id,
    reg: `TC-${id.toUpperCase()}`,
    typeId,
    engineId: tp.compatibleEngines[0],
    ownership: 'owned',
    purchasePrice: tp.listPrice,
    leaseMonthly: 0,
    wetWeekly: 0,
    wetDaysLeft: 0,
    baseCode: 'IST',
    ageYears: 2,
    condition: 90,
    flightHours: 2400,
    fhSinceA: 120,
    fhSinceC: 800,
    groundedDays: 0,
    cabin: distanceTemplate(tp as any, 'medium'),
    configured: true,
    assignments: [],
    lastDutyHours: 0,
    lastCrewMode: 'ok',
    lastDelayMin: 0,
    weeklyMaintDay: 0,
    ...overrides,
  };
}

function mkState(fleet: Aircraft[] = [], overrides: Partial<GameState> = {}): GameState {
  return {
    version: 3,
    difficulty: 'normal',
    aiCount: 0,
    clock: { day: 30, week: 5, year: 2026, month: 4, dayOfMonth: 30, minuteOfDay: 480, speed: 1, paused: false },
    airline: {
      name: 'Phase2 Air',
      iata: 'P2',
      hubCode: 'IST',
      cash: 80_000_000,
      rating: 4.2,
      creditRating: 'AA',
      otpPct: 92,
      maintBudgetPct: 100,
      repModifier: 0,
      ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' },
      lounges: {},
      livery: { primary: '#1d4f91', secondary: '#e11d48', pattern: 'stripe' },
      automation: { autoPricing: false, autoMaint: false, autoCrew: false, autoHedge: false },
    },
    fuelPrice: 0.85,
    baseFuelPrice: 0.85,
    fuelHedges: [],
    fxRates: {},
    fxPrev: {},
    regionWeather: {},
    activeEvents: [],
    activeCrisis: null,
    macro: { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' },
    groundHandling: {},
    stationGates: {},
    leasedGates: {},
    partnerships: {},
    directors: {},
    ffp: { name: 'P2M', tier: 'none', members: 0 },
    crew: { pilots: { regional: 8, narrow: 16, wide: 8 }, cabin: 60, salaryTier: 'market', morale: 85, autoHire: true },
    routes: [],
    fleet,
    rivals: [],
    usedMarket: [],
    aircraftOrders: [],
    loans: [],
    history: [
      { day: 29, rev: 1_200_000, cost: 900_000, profit: 300_000, cash: 79_700_000, pax: 3200, bizPax: 600, tourPax: 2600, transferPax: 200, avgLF: 80, otpPct: 92, fuelPrice: 0.85, macroIndex: 1.0 },
      { day: 30, rev: 1_250_000, cost: 920_000, profit: 330_000, cash: 80_000_000, pax: 3300, bizPax: 620, tourPax: 2680, transferPax: 220, avgLF: 82, otpPct: 93, fuelPrice: 0.85, macroIndex: 1.0 },
    ],
    weeklyHistory: [],
    newsLog: [],
    milestones: {},
    cabinTemplates: [],
    lastUsedRefreshDay: 0,
    crisisCooldown: 0,
    quickStartDismissed: true,
    totalPaxAllTime: 0,
    lastHubTransfers: {},
    lastPL: null,
    ...overrides,
  } as unknown as GameState;
}

describe('Phase 2 Wave A — Pure Simulation Mechanics Kernels', () => {
  it('Geographic catchment self-routing & HSR competition divert rail-parallel corridors, not islands', () => {
    // High-speed rail exists on CDG-BRU, MAD-BCN, IST-ESB
    expect(getHsrCompetition(AIRPORT_MAP.CDG as any, AIRPORT_MAP.BRU as any, 265)).not.toBeNull();
    expect(getHsrCompetition(AIRPORT_MAP.MAD as any, AIRPORT_MAP.BCN as any, 505)).not.toBeNull();
    expect(getHsrCompetition(AIRPORT_MAP.IST as any, AIRPORT_MAP.ESB as any, 355)).not.toBeNull();

    // Water/island crossings should NOT suffer HSR diversion
    expect(getHsrCompetition(AIRPORT_MAP.ATH as any, AIRPORT_MAP.JTR as any, 220)).toBeNull();
    expect(getHsrCompetition(AIRPORT_MAP.LHR as any, AIRPORT_MAP.DUB as any, 450)).toBeNull();

    const cheapRival: RivalOnPair = {
      id: 'rv1', name: 'Rival', iata: 'RV', color: '#333', strategy: 'ulcc',
      priceIndex: 0.8, quality: 0.72, freq: 3, priceWar: null,
    };

    const hsrChoice = evaluateCatchmentItineraryChoice({
      fromAp: AIRPORT_MAP.CDG as any,
      toAp: AIRPORT_MAP.BRU as any,
      airports: AIRPORT_MAP as any,
      playerFareUsd: 140,
      playerComfort: 1.0,
      playerFreq: 2,
      rivals: [cheapRival],
      siblingOffers: [],
      segment: 'tour',
    });
    expect(hsrChoice.hsrShare).toBeGreaterThan(0);

    const siblingChoice = evaluateCatchmentItineraryChoice({
      fromAp: AIRPORT_MAP.IST as any,
      toAp: AIRPORT_MAP.LHR as any,
      airports: AIRPORT_MAP as any,
      playerFareUsd: 420,
      playerComfort: 1.0,
      playerFreq: 2,
      rivals: [],
      siblingOffers: [{ airportFrom: 'SAW', airportTo: 'STN', fareUsd: 190, freq: 3, comfort: 0.9 }],
      segment: 'tour',
    });
    expect(siblingChoice.siblingShare).toBeGreaterThan(0);

    const islandChoice = evaluateCatchmentItineraryChoice({
      fromAp: AIRPORT_MAP.ATH as any,
      toAp: AIRPORT_MAP.JTR as any,
      airports: AIRPORT_MAP as any,
      playerFareUsd: 110,
      playerComfort: 1.0,
      playerFreq: 2,
      rivals: [],
      segment: 'tour',
    });
    expect(islandChoice.hsrShare).toBe(0);
  });

  it('MarketLeakageBreakdown obeys exact conservation: sum(captured) + sum(leaked) === totalAddressableMarket', () => {
    const cases = [
      { totalAddressableMarket: 1000, directLocal: 320, ownHubFeed: 110, allianceFeed: 40, contractBlock: 30, rivalDirectWeight: 0.35, rival1StopWeight: 0.15, siblingWeight: 0.12, hsrWeight: 0.2 },
      { totalAddressableMarket: 733, directLocal: 19, ownHubFeed: 0, rivalDirectWeight: 0.1, rival1StopWeight: 0.2, siblingWeight: 0.3, hsrWeight: 0.4 },
      { totalAddressableMarket: 500, directLocal: 600, ownHubFeed: 50, rivalDirectWeight: 0.5, rival1StopWeight: 0.5, siblingWeight: 0, hsrWeight: 0 },
    ];
    for (const c of cases) {
      const m = computeMarketLeakageBreakdown(c);
      const capSum =
        m.captured.directLocal + m.captured.ownHubFeed + m.captured.allianceFeed + m.captured.contractBlock;
      const leakSum =
        m.leaked.nonstopRivals + m.leaked.oneStopRivalHubs + m.leaked.siblingCatchment + m.leaked.highSpeedRail + m.leaked.pricedOutOrSpilled;
      expect(capSum + leakSum).toBe(m.totalAddressableMarket);
      expect(m.totalAddressableMarket).toBe(c.totalAddressableMarket);
    }
  });

  it('Hourly slots (Level 1/2/3), 80/20 use-it-or-lose-it, continuous MCT curve, and bank congestion work', () => {
    expect(getAirportSlotLevel(AIRPORT_MAP.LHR as any)).toBe(3);
    expect(getAirportSlotLevel(AIRPORT_MAP.JFK as any)).toBe(3);
    expect(getAirportSlotLevel(AIRPORT_MAP.IST as any)).toBe(3);

    // 80/20 compliance rule
    const pf = createSlotPortfolio(AIRPORT_MAP.LHR as any);
    pf.ownedHourly[8] = 2; // 14 weekly movements required >= 11.2 (80%)
    pf.usedHourly[8] = 6; // 42% -> non-compliant!
    const bad = evaluateSlotCompliance8020(pf);
    expect(bad.compliant8020).toBe(false);
    expect(bad.atRiskHours).toContain(8);

    pf.usedHourly[8] = 13; // 93% -> compliant!
    const good = evaluateSlotCompliance8020(pf);
    expect(good.compliant8020).toBe(true);
    expect(good.atRiskHours).toEqual([]);

    // Continuous MCT curve
    const tooShort = computeMctConnectionUtility(25, 3, true, true);
    const peak = computeMctConnectionUtility(110, 3, true, true);
    const longWait = computeMctConnectionUtility(420, 3, true, true);
    expect(tooShort.band).toBe('illegal');
    expect(tooShort.misconnectRisk).toBeGreaterThan(peak.misconnectRisk);
    expect(peak.utilityDelta).toBeGreaterThan(tooShort.utilityDelta);
    expect(peak.utilityDelta).toBeGreaterThan(longWait.utilityDelta);

    // Hourly bank congestion
    const hourlyDeps = new Uint16Array(24);
    hourlyDeps[8] = 40;
    const bank = computeHourlyBankCongestion(AIRPORT_MAP.IST as any, hourlyDeps, 120, 0);
    expect(bank.hourlyMovements.length).toBe(24);
    expect(bank.peakHour).toBe(8);
    expect(bank.peakOccupancyPct).toBeGreaterThan(0);
  });

  it('Multi-leg Triangle and W-Pattern rotations validate closed loops and compile legs', () => {
    const tri = buildTriangleRotation('rot_tri', 'Aegean Triangle', 'IST', 'ADB', 'ATH', AIRPORT_MAP as any, 'morning', 1);
    expect(tri.pattern).toBe('triangle');
    const triVal = validateRotation(tri, AIRCRAFT_MAP.a320neo as any, null, AIRPORT_MAP as any);
    expect(triVal.valid).toBe(true);
    expect(triVal.isClosedLoop).toBe(true);
    expect(compileRotationLegs(tri, AIRCRAFT_MAP.a320neo as any, null, 420, AIRPORT_MAP as any).length).toBe(3);

    const wp = buildWPatternRotation('rot_w', 'EU W-Pattern', 'STN', 'BCN', 'MXP', AIRPORT_MAP as any, 'morning', 1);
    expect(wp.pattern).toBe('w_pattern');
    const wpVal = validateRotation(wp, AIRCRAFT_MAP.a320neo as any, null, AIRPORT_MAP as any);
    expect(wpVal.valid).toBe(true);
    expect(compileRotationLegs(wp, AIRCRAFT_MAP.a320neo as any, null, 420, AIRPORT_MAP as any).length).toBe(4);

    // Discontinuous loop fails validation
    const broken = { ...tri, legs: [tri.legs[0], tri.legs[2]] };
    const brokenVal = validateRotation(broken, AIRCRAFT_MAP.a320neo as any, null, AIRPORT_MAP as any);
    expect(brokenVal.valid).toBe(false);
    expect(brokenVal.isClosedLoop).toBe(false);
  });

  it('Fleet Family Commonality (-12%..+18%) and MRO Hangar D-Check discounts (-30% cost / -40% downtime)', () => {
    const pureFleet = [1, 2, 3, 4, 5, 6, 7].map((i) => mkAc(`a${i}`, 'a320neo'));
    const pure = computeFleetCommonality({ fleet: pureFleet }, AIRCRAFT_MAP as any);
    expect(pure.uniqueFamilies).toBe(1);
    expect(pure.maintCostMult).toBeCloseTo(0.88, 2); // -12% max discount

    const fragmentedFleet = [
      mkAc('f1', 'atr72'),
      mkAc('f2', 'crj900'),
      mkAc('f3', 'e195e2'),
      mkAc('f4', 'a220'),
      mkAc('f5', 'a320neo'),
      mkAc('f6', 'b738'),
      mkAc('f7', 'b789'),
      mkAc('f8', 'a359'),
      mkAc('f9', 'a380'),
    ];
    const frag = computeFleetCommonality({ fleet: fragmentedFleet }, AIRCRAFT_MAP as any);
    expect(frag.maintCostMult).toBeGreaterThan(1.0);
    expect(frag.maintCostMult).toBeLessThanOrEqual(1.18);
    expect(frag.reserveCrewRatio).toBeGreaterThan(pure.reserveCrewRatio);

    // D-Check interval & in-house hangar discount
    expect(D_CHECK_INTERVAL_FH).toBe(22000);
    const ac = mkAc('d1', 'a320neo');
    const out = computeCheckQuote(ac, AIRCRAFT_MAP.a320neo as any, 'D', false, 1.0);
    const own = computeCheckQuote(ac, AIRCRAFT_MAP.a320neo as any, 'D', true, 1.0);
    expect(own.cost).toBe(Math.round(out.cost * 0.7));
    expect(own.groundedDays).toBe(Math.max(1, Math.round(out.groundedDays * 0.6)));
  });

  it('Dry Lease terms/buyout, RM policies, Corporate Bonds, and Balanced Balance Sheet (Assets === Liabilities + Equity)', () => {
    const tp = AIRCRAFT_MAP.a320neo;
    expect(DRY_LEASE_DISCOUNTS[48]).toBe(0.16);
    expect(computeDryLeaseMonthly(tp.monthlyLease, 48)).toBeLessThan(computeDryLeaseMonthly(tp.monthlyLease, 6));

    const leased = mkAc('l1', 'a320neo', { ownership: 'lease', leaseMonthly: computeDryLeaseMonthly(tp.monthlyLease, 24), leaseTermMonths: 24, leaseDaysLeft: 360 });
    const buyout = computeLeaseBuyoutQuote(leased, tp as any);
    expect(buyout).not.toBeNull();
    expect(buyout!.buyoutPrice).toBeGreaterThan(0);

    const rmYield = computeRmPolicyEffects('yield', 2, 180, 190, 300);
    const rmLoad = computeRmPolicyEffects('load', 5, 180, 190, 300);
    expect(rmYield.yieldMult).toBeGreaterThan(1);
    expect(rmLoad.demandMult).toBeGreaterThan(1);

    expect(computeBondTerms('BBB', 5_000_000).ok).toBe(false);
    expect(computeBondTerms('AA', 10_000_000).ok).toBe(true);
    expect(computeBondTerms('AAA', 10_000_000).bond!.couponApr).toBeLessThan(
      computeBondTerms('AA', 10_000_000).bond!.couponApr
    );

    const state = mkState([mkAc('o1', 'a320neo'), leased], {
      loans: [{ id: 'ln1', principal: 5_000_000, remaining: 4_000_000, apr: 0.06, dailyPayment: 20000, daysLeft: 200 }],
      bonds: [{ id: 'b1', principal: 10_000_000, couponApr: 0.056, dailyInterest: 1534, daysLeft: 300, totalDays: 365, issuedRating: 'AA' }],
    } as Partial<GameState>);
    const fs = computeFinancialStatements(state, AIRCRAFT_MAP as any, 30);
    const bs = fs.balanceSheet;
    expect(bs.assets.totalAssets).toBe(bs.liabilities.totalLiabilities + bs.equity.totalEquity);
    expect(fs.incomeStatement.ebitdar).toBeGreaterThanOrEqual(fs.incomeStatement.ebitda);
  });

  it('Payload-runway hot-and-high performance, P2F 30-day conversion, OEM standing, and Euro-Biz refit', () => {
    const sea = computeTakeoffPerformance(AIRCRAFT_MAP.a320neo as any, ENGINE_MAP.cfm_leap1a as any, AIRPORT_MAP.IST as any, 2000);
    const hotHigh = computeTakeoffPerformance(AIRCRAFT_MAP.a320neo as any, ENGINE_MAP.cfm_leap1a as any, AIRPORT_MAP.MEX as any, 2000);
    expect(hotHigh.requiredRunwayM).toBeGreaterThan(sea.requiredRunwayM);

    const p2f = getP2FConversionQuote(mkAc('p1', 'b738', { ageYears: 12 }), AIRCRAFT_MAP.b738 as any);
    expect(p2f.ok).toBe(true);
    expect(p2f.downtimeDays).toBe(30);
    expect(p2f.targetTypeId).toBe('b738f');

    const oemState = mkState(Array.from({ length: 12 }, (_, i) => mkAc(`ab${i}`, 'a320neo')));
    const standing = computeOemStanding(oemState, 'Airbus', AIRCRAFT_MAP as any);
    expect(standing.volumeDiscountPct).toBeGreaterThan(0);
    expect(standing.volumeDiscountPct).toBeLessThanOrEqual(12);

    // Euro-Biz curtain move refit takes 1 day
    const baseCab = { ...distanceTemplate(AIRCRAFT_MAP.a320neo as any, 'short'), euroBiz: true, biz: 8, eco: 150 };
    const euroDays = computeRefitGroundedDays(AIRCRAFT_MAP.a320neo as any, baseCab, { ...baseCab, biz: 12, eco: 144 });
    expect(euroDays).toBe(1);
  });
});
