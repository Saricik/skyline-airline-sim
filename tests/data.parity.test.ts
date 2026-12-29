import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadLegacyOracle } from './legacyOracle';
import { AIRCRAFT_MAP, AIRCRAFT_TYPES } from '../src/data/aircraft';
import {
  ENGINE_LIST,
  ENGINE_MAP,
  ENGINE_OPTIONS,
  getCompatibleEngines,
  isEngineCompatible,
} from '../src/data/engines';
import { AIRPORTS, AIRPORT_MAP, TOP_HUBS } from '../src/data/worldData';
import { RAW_AIRPORTS } from '../src/data/airports.raw';
import { RIVALS, seedRivalNetworks } from '../src/data/carriers.seed';

describe('Data Parity & Domain Realism (Phase 1.2)', () => {
  const oracle = loadLegacyOracle();

  it('ports all 5,233 airports verbatim from js/airportsData.js', () => {
    expect(RAW_AIRPORTS.length).toBe(5233);
    expect(AIRPORTS.length).toBe(oracle.AIRPORTS.length);
    expect(AIRPORTS.length).toBe(5233);
    expect(TOP_HUBS.length).toBe(oracle.TOP_HUBS.length);

    for (let i = 0; i < oracle.AIRPORTS.length; i++) {
      const legacy = oracle.AIRPORTS[i];
      const ported = AIRPORT_MAP[legacy.code];
      expect(ported, `missing airport ${legacy.code}`).toBeDefined();
      expect(ported.code).toBe(legacy.code);
      expect(ported.name).toBe(legacy.name);
      expect(ported.city).toBe(legacy.city);
      expect(ported.country).toBe(legacy.country);
      expect(ported.region).toBe(legacy.region);
      expect(ported.lat).toBeCloseTo(legacy.lat, 6);
      expect(ported.lon).toBeCloseTo(legacy.lon, 6);
      expect(ported.tier).toBe(legacy.tier);
      expect(ported.trafficTier).toBe(legacy.trafficTier);
      expect(ported.runwayM).toBe(legacy.runwayM);
      expect(ported.contactGates).toBe(legacy.contactGates);
      expect(ported.remoteStands).toBe(legacy.remoteStands);
      expect(ported.curfew).toBe(legacy.curfew);
      expect(ported.slotCap).toBe(legacy.slotCap);
      expect(ported.landingFee).toBe(legacy.landingFee);
      expect(ported.slotFee).toBe(legacy.slotFee);
      expect(ported.taxPerPax).toBe(legacy.taxPerPax);
      expect(ported.pop).toBeCloseTo(legacy.pop, 6);
      expect(ported.gdp).toBeCloseTo(legacy.gdp, 6);
      expect(ported.tourism).toBeCloseTo(legacy.tourism, 6);
    }
  });

  it('ports all 50 aircraft verbatim with EIS metadata and compatibleEngines[]', () => {
    expect(AIRCRAFT_TYPES.length).toBe(50);
    expect(AIRCRAFT_TYPES.length).toBe(oracle.AIRCRAFT_TYPES.length);

    for (const legacy of oracle.AIRCRAFT_TYPES) {
      const ported = AIRCRAFT_MAP[legacy.id];
      expect(ported, `missing aircraft ${legacy.id}`).toBeDefined();
      expect(ported.name).toBe(legacy.name);
      expect(ported.manufacturer).toBe(legacy.manufacturer);
      expect(ported.category).toBe(legacy.category);
      expect(ported.maxSeats).toBe(legacy.maxSeats);
      expect(ported.cabinUnits).toBe(legacy.cabinUnits);
      expect(ported.defaultLavs).toBe(legacy.defaultLavs);
      expect(ported.rangeKm).toBe(legacy.rangeKm);
      expect(ported.speedKmh).toBe(legacy.speedKmh);
      expect(ported.cruiseAltFt).toBe(legacy.cruiseAltFt);
      expect(ported.fuelBurnPerKm).toBe(legacy.fuelBurnPerKm);
      expect(ported.climbFuelL).toBe(legacy.climbFuelL);
      expect(ported.cargoTon).toBe(legacy.cargoTon);
      expect(ported.minRunwayM).toBe(legacy.minRunwayM);
      expect(ported.turnaroundMin).toBe(legacy.turnaroundMin);
      expect(ported.listPrice).toBe(legacy.listPrice);
      expect(ported.monthlyLease).toBe(legacy.monthlyLease);
      expect(ported.wetLeaseWeekly).toBe(legacy.wetLeaseWeekly);
      expect(ported.maintPerFh).toBe(legacy.maintPerFh);
      expect(ported.crewPerFh).toBe(legacy.crewPerFh);
      expect(ported.crewCount).toBe(legacy.crewCount);
      expect(!!ported.isFreighter).toBe(!!legacy.isFreighter);

      // Phase 1.2 EIS & family metadata
      expect(typeof ported.familyId).toBe('string');
      expect(ported.familyId.length).toBeGreaterThan(0);
      expect(typeof ported.inProductionFrom).toBe('number');
      expect(ported.inProductionFrom).toBeGreaterThan(1950);
      if (ported.inProductionTo !== null) {
        expect(ported.inProductionTo).toBeGreaterThanOrEqual(ported.inProductionFrom);
      }
      expect(Array.isArray(ported.compatibleEngines)).toBe(true);
      expect(ported.compatibleEngines.length).toBeGreaterThan(0);
      for (const engId of ported.compatibleEngines) {
        expect(ENGINE_MAP[engId], `${ported.id} references unknown engine ${engId}`).toBeDefined();
      }
    }

    // Discontinued classics must have explicit inProductionTo year
    expect(AIRCRAFT_MAP.b752.inProductionTo).not.toBeNull();
    expect(AIRCRAFT_MAP.b752.inProductionTo!).toBeLessThan(2026);
    expect(AIRCRAFT_MAP.a380.inProductionTo).not.toBeNull();
    expect(AIRCRAFT_MAP.a380.inProductionTo!).toBeLessThan(2026);
    expect(AIRCRAFT_MAP.a320.inProductionTo).not.toBeNull();
    expect(AIRCRAFT_MAP.a320.inProductionTo!).toBeLessThan(2026);

    // Currently active programs stay open-ended
    expect(AIRCRAFT_MAP.a320neo.inProductionTo).toBeNull();
    expect(AIRCRAFT_MAP.a359.inProductionTo).toBeNull();
    expect(AIRCRAFT_MAP.b789.inProductionTo).toBeNull();
  });

  it('ports all 24 engine options across 8 groups verbatim', () => {
    const legacyTotal = Object.values(oracle.ENGINE_OPTIONS).reduce((a, x) => a + x.length, 0);
    expect(legacyTotal).toBe(24);
    expect(ENGINE_LIST.length).toBe(24);
    expect(Object.keys(ENGINE_OPTIONS).length).toBe(8);

    for (const [grp, list] of Object.entries(oracle.ENGINE_OPTIONS)) {
      const portedList = (ENGINE_OPTIONS as Record<string, readonly Record<string, any>[]>)[grp];
      expect(portedList, `missing engine group ${grp}`).toBeDefined();
      expect(portedList.length).toBe(list.length);
      for (let i = 0; i < list.length; i++) {
        expect(portedList[i]).toEqual(list[i]);
      }
    }
  });

  it('compatibleEngines[] prevents cross-generation engine mismatches', () => {
    // A320ceo must NOT accept LEAP-1A or PW1100G
    expect(isEngineCompatible('a320', 'cfm_leap1a')).toBe(false);
    expect(isEngineCompatible('a320', 'pw1100g')).toBe(false);
    expect(isEngineCompatible('a320', 'std_airbus')).toBe(true);

    // A320neo must accept LEAP-1A & PW1100G, NOT baseline CFM56/V2500
    expect(isEngineCompatible('a320neo', 'cfm_leap1a')).toBe(true);
    expect(isEngineCompatible('a320neo', 'pw1100g')).toBe(true);
    expect(isEngineCompatible('a320neo', 'std_airbus')).toBe(false);

    // 767-300ER and 787-8 must NOT accept GE9X
    expect(isEngineCompatible('b763', 'ge_ge9x')).toBe(false);
    expect(isEngineCompatible('b788', 'ge_ge9x')).toBe(false);
    expect(isEngineCompatible('b788', 'ge_genx')).toBe(true);

    // 777-9 accepts GE9X
    expect(isEngineCompatible('b779', 'ge_ge9x')).toBe(true);

    // ATR 72 turboprop accepts only turboprops
    const atrEngines = getCompatibleEngines('atr72').map((e) => e.id);
    expect(atrEngines).toEqual(['pw127m', 'pw127xt', 'pw127_quiet']);
    expect(isEngineCompatible('atr72', 'cfm_leap1a')).toBe(false);
  });

  it('carriers.seed.ts has 100 rivals and does NOT eagerly seed routes on import', () => {
    expect(RIVALS.length).toBe(100);
    expect(RIVALS.length).toBe(oracle.RIVALS.length);

    // Procedural rivals beyond the core handcrafted routes must remain empty at module import
    const unseededProcedural = RIVALS.filter((r) => r.routes.length === 0);
    expect(unseededProcedural.length).toBeGreaterThan(50);

    // Static check that no top-level seeding mutates RIVALS on import
    const src = fs.readFileSync(
      path.resolve(__dirname, '..', 'src', 'data', 'carriers.seed.ts'),
      'utf8'
    );
    expect(src).not.toMatch(/RIVALS\.forEach\(/);

    // Explicit callable seedRivalNetworks populates routes cleanly
    const seeded = seedRivalNetworks(AIRPORTS, 30);
    expect(seeded.length).toBe(30);
    const totalRoutes = seeded.reduce((acc, r) => acc + r.routes.length, 0);
    expect(totalRoutes).toBeGreaterThan(400);
    // Original template objects remain unmutated
    expect(RIVALS.filter((r) => r.routes.length === 0).length).toBe(unseededProcedural.length);
  });
});
