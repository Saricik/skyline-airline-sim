import { describe, expect, it } from 'vitest';
import { AIRCRAFT_MAP, AIRCRAFT_TYPES, getConvertibleP2FTargets } from '../src/data/aircraft';
import { ENGINE_LIST, ENGINE_MAP } from '../src/data/engines';
import {
  AIRPORTS,
  AIRPORT_MAP,
  HSR_CORRIDORS,
  getAirportSlotLevel,
  getHsrCorridor,
} from '../src/data/worldData';
import {
  computeOemStanding,
  computeTakeoffPerformance,
  getP2FConversionQuote,
} from '../src/sim/performance';
import { distanceTemplate } from '../src/sim/cabin';
import type { Aircraft, GameState } from '../src/sim/types';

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
    ageYears: 10,
    condition: 88,
    flightHours: 14000,
    fhSinceA: 100,
    fhSinceC: 500,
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

describe('Phase 2 Step 2.1 — 200+ Aircraft Catalog, STOL Coverage, Payload-Runway & P2F', () => {
  it('contains >= 200 aircraft variants with valid weights, engines, EIS, and silhouettes', () => {
    expect(AIRCRAFT_TYPES.length).toBeGreaterThanOrEqual(200);
    const seenIds = new Set<string>();
    const validSilhouettes = new Set([
      'turboprop_high',
      'turboprop_low',
      'regional_ttail',
      'narrowbody',
      'widebody_twin',
      'trijet',
      'quadjet',
      'double_deck',
      'supersonic',
    ]);

    for (const ac of AIRCRAFT_TYPES) {
      expect(seenIds.has(ac.id), `duplicate aircraft id ${ac.id}`).toBe(false);
      seenIds.add(ac.id);
      expect(validSilhouettes.has(ac.silhouetteType), `bad silhouette on ${ac.id}: ${ac.silhouetteType}`).toBe(true);
      expect([1, 2, 3, 4]).toContain(ac.engineCount);
      expect(ac.mtowKg).toBeGreaterThan(ac.oewKg);
      expect(ac.maxPayloadKg).toBeGreaterThan(0);
      expect(ac.maxFuelKg).toBeGreaterThan(0);
      expect(ac.compatibleEngines.length).toBeGreaterThan(0);
      for (const engId of ac.compatibleEngines) {
        expect(ENGINE_MAP[engId], `${ac.id} unknown engine ${engId}`).toBeDefined();
      }
      if (ac.p2fTargetId) {
        expect(AIRCRAFT_MAP[ac.p2fTargetId], `${ac.id} invalid p2fTargetId ${ac.p2fTargetId}`).toBeDefined();
        expect(AIRCRAFT_MAP[ac.p2fTargetId].isFreighter).toBe(true);
      }
    }

    // All engines carry bounded thrustMult & hotHighRating
    expect(ENGINE_LIST.length).toBeGreaterThanOrEqual(40);
    for (const eng of ENGINE_LIST) {
      expect(eng.thrustMult).toBeGreaterThan(0.8);
      expect(eng.thrustMult).toBeLessThan(1.3);
      expect(eng.hotHighRating).toBeGreaterThanOrEqual(0.85);
      expect(eng.hotHighRating).toBeLessThanOrEqual(1.15);
    }
  });

  it('unlocks 100% of all 324 short-runway (<1,200m) airports with STOL aircraft', () => {
    const shortAirports = AIRPORTS.filter((a) => a.runwayM < 1200);
    expect(shortAirports.length).toBeGreaterThanOrEqual(300);

    const minCatalogRunway = Math.min(...AIRCRAFT_TYPES.map((a) => a.minRunwayM));
    expect(minCatalogRunway).toBeLessThanOrEqual(600);

    const unreachable = shortAirports.filter((ap) => ap.runwayM < minCatalogRunway);
    expect(unreachable).toEqual([]);
  });

  it('models payload-runway MTOW & hot-and-high (MEX, BOG, DEN) elevation penalties', () => {
    const tp = AIRCRAFT_MAP.a320neo;
    const eng = ENGINE_MAP.cfm_leap1a;
    const sea = computeTakeoffPerformance(tp as any, eng as any, AIRPORT_MAP.IST as any, 3500);
    for (const code of ['MEX', 'BOG', 'DEN']) {
      const hh = computeTakeoffPerformance(tp as any, eng as any, AIRPORT_MAP[code] as any, 3500);
      expect(hh.densityAltM, `${code} density alt`).toBeGreaterThan(sea.densityAltM);
      expect(hh.requiredRunwayM, `${code} required runway`).toBeGreaterThan(sea.requiredRunwayM);
    }
  });

  it('supports 30-day P2F conversion programs and OEM relationship standing discounts', () => {
    const convertible = getConvertibleP2FTargets();
    expect(convertible.length).toBeGreaterThanOrEqual(6);

    const quote = getP2FConversionQuote(mkAc('c1', 'b738'), AIRCRAFT_MAP.b738 as any);
    expect(quote.ok).toBe(true);
    expect(quote.downtimeDays).toBe(30);
    expect(quote.targetTypeId).toBe('b738f');
    expect(quote.cost).toBeGreaterThan(0);

    const fleet = Array.from({ length: 16 }, (_, i) => mkAc(`a${i}`, 'a320neo'));
    const standing = computeOemStanding(
      { fleet, aircraftOrders: [], oemOrdersByMfr: { Airbus: 10 } } as unknown as GameState,
      'Airbus',
      AIRCRAFT_MAP as any
    );
    expect(standing.volumeDiscountPct).toBeGreaterThan(0);
    expect(standing.volumeDiscountPct).toBeLessThanOrEqual(12);
    expect(standing.priorityLeadDaysBonus).toBeGreaterThan(0);
  });

  it('exports HSR_CORRIDORS and IATA Slot Levels cleanly from worldData.ts', () => {
    expect(HSR_CORRIDORS.length).toBeGreaterThanOrEqual(24);
    expect(getHsrCorridor('CDG', 'BRU')).not.toBeNull();
    expect(getHsrCorridor('IST', 'ESB')).not.toBeNull();
    expect(getHsrCorridor('ATH', 'JTR')).toBeUndefined();

    expect(getAirportSlotLevel(AIRPORT_MAP.LHR)).toBe(3);
    expect(getAirportSlotLevel(AIRPORT_MAP.JFK)).toBe(3);
    expect(getAirportSlotLevel(AIRPORT_MAP.IST)).toBe(3);
    expect(getAirportSlotLevel(AIRPORT_MAP.HND)).toBe(3);
  });
});
