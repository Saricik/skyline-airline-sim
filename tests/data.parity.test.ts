import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOLDEN_LEGACY_SNAPSHOT } from './legacyOracle';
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

function computeAirportChecksum(airports: readonly Record<string, any>[]): number {
  let checksum = 2166136261;
  const sorted = airports.slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
  for (const a of sorted) {
    const s = `${a.code}|${a.name}|${a.city}|${a.country}|${a.region}|${a.lat}|${a.lon}|${a.tier}|${a.trafficTier}|${a.runwayM}|${a.contactGates}|${a.remoteStands}|${a.curfew}|${a.slotCap}|${a.landingFee}|${a.slotFee}|${a.taxPerPax}|${a.pop}|${a.gdp}|${a.tourism}`;
    for (let i = 0; i < s.length; i++) {
      checksum ^= s.charCodeAt(i);
      checksum = Math.imul(checksum, 16777619) >>> 0;
    }
  }
  return checksum;
}

describe('Data Parity & Domain Realism (Phase 1.2)', () => {
  it('ports all 5,233 airports verbatim (verified via frozen FNV-1a checksum + sample hubs)', () => {
    expect(RAW_AIRPORTS.length).toBe(5233);
    expect(AIRPORTS.length).toBe(GOLDEN_LEGACY_SNAPSHOT.counts.airports);
    expect(AIRPORTS.length).toBe(5233);
    expect(TOP_HUBS.length).toBe(GOLDEN_LEGACY_SNAPSHOT.counts.topHubs);

    expect(computeAirportChecksum(AIRPORTS)).toBe(GOLDEN_LEGACY_SNAPSHOT.airportChecksum);

    for (const [code, legacy] of Object.entries(GOLDEN_LEGACY_SNAPSHOT.sampleAirports)) {
      const ported = AIRPORT_MAP[code];
      expect(ported, `missing airport ${code}`).toBeDefined();
      expect(ported).toMatchObject({
        code: legacy.code,
        name: legacy.name,
        city: legacy.city,
        country: legacy.country,
        region: legacy.region,
        tier: legacy.tier,
        trafficTier: legacy.trafficTier,
        runwayM: legacy.runwayM,
        contactGates: legacy.contactGates,
        remoteStands: legacy.remoteStands,
        curfew: legacy.curfew,
        slotCap: legacy.slotCap,
        landingFee: legacy.landingFee,
        slotFee: legacy.slotFee,
        taxPerPax: legacy.taxPerPax,
      });
      expect(ported.lat).toBeCloseTo(legacy.lat, 6);
      expect(ported.lon).toBeCloseTo(legacy.lon, 6);
      expect(ported.pop).toBeCloseTo(legacy.pop, 6);
      expect(ported.gdp).toBeCloseTo(legacy.gdp, 6);
      expect(ported.tourism).toBeCloseTo(legacy.tourism, 6);
    }
  });

  it('ports all 50 legacy aircraft verbatim inside the expanded 200+ catalog with EIS metadata and compatibleEngines[]', () => {
    expect(AIRCRAFT_TYPES.length).toBeGreaterThanOrEqual(200);
    expect(AIRCRAFT_TYPES.length).toBeGreaterThanOrEqual(GOLDEN_LEGACY_SNAPSHOT.counts.aircraft);

    for (const legacy of GOLDEN_LEGACY_SNAPSHOT.aircraftTypes) {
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
      expect(!!ported.isFreighter).toBe(!!('isFreighter' in legacy && legacy.isFreighter));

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

    expect(AIRCRAFT_MAP.b752.inProductionTo).not.toBeNull();
    expect(AIRCRAFT_MAP.b752.inProductionTo!).toBeLessThan(2026);
    expect(AIRCRAFT_MAP.a380.inProductionTo).not.toBeNull();
    expect(AIRCRAFT_MAP.a380.inProductionTo!).toBeLessThan(2026);
    expect(AIRCRAFT_MAP.a320.inProductionTo).not.toBeNull();
    expect(AIRCRAFT_MAP.a320.inProductionTo!).toBeLessThan(2026);

    expect(AIRCRAFT_MAP.a320neo.inProductionTo).toBeNull();
    expect(AIRCRAFT_MAP.a359.inProductionTo).toBeNull();
    expect(AIRCRAFT_MAP.b789.inProductionTo).toBeNull();
  });

  it('ports all 24 legacy engine options verbatim inside the expanded propulsion catalog', () => {
    expect(GOLDEN_LEGACY_SNAPSHOT.counts.engines).toBe(24);
    expect(ENGINE_LIST.length).toBeGreaterThanOrEqual(24);
    expect(Object.keys(ENGINE_OPTIONS).length).toBeGreaterThanOrEqual(8);

    for (const [grp, list] of Object.entries(GOLDEN_LEGACY_SNAPSHOT.engineOptions)) {
      const portedList = (ENGINE_OPTIONS as Record<string, readonly Record<string, any>[]>)[grp];
      expect(portedList, `missing engine group ${grp}`).toBeDefined();
      expect(portedList.length).toBeGreaterThanOrEqual(list.length);
      for (let i = 0; i < list.length; i++) {
        const legacyEng = list[i];
        const portedEng = portedList.find((e) => e.id === legacyEng.id);
        expect(portedEng, `missing engine ${legacyEng.id} in group ${grp}`).toBeDefined();
        expect(portedEng).toMatchObject(legacyEng);
      }
    }
  });

  it('compatibleEngines[] prevents cross-generation engine mismatches', () => {
    expect(isEngineCompatible('a320', 'cfm_leap1a')).toBe(false);
    expect(isEngineCompatible('a320', 'pw1100g')).toBe(false);
    expect(isEngineCompatible('a320', 'std_airbus')).toBe(true);

    expect(isEngineCompatible('a320neo', 'cfm_leap1a')).toBe(true);
    expect(isEngineCompatible('a320neo', 'pw1100g')).toBe(true);
    expect(isEngineCompatible('a320neo', 'std_airbus')).toBe(false);

    expect(isEngineCompatible('b763', 'ge_ge9x')).toBe(false);
    expect(isEngineCompatible('b788', 'ge_ge9x')).toBe(false);
    expect(isEngineCompatible('b788', 'ge_genx')).toBe(true);

    expect(isEngineCompatible('b779', 'ge_ge9x')).toBe(true);

    const atrEngines = getCompatibleEngines('atr72').map((e) => e.id);
    expect(atrEngines).toEqual(['pw127m', 'pw127xt', 'pw127_quiet']);
    expect(isEngineCompatible('atr72', 'cfm_leap1a')).toBe(false);
  });

  it('carriers.seed.ts has 100 rivals and does NOT eagerly seed routes on import', () => {
    expect(RIVALS.length).toBe(100);
    expect(RIVALS.length).toBe(GOLDEN_LEGACY_SNAPSHOT.counts.rivals);

    const unseededProcedural = RIVALS.filter((r) => r.routes.length === 0);
    expect(unseededProcedural.length).toBeGreaterThan(50);

    const src = fs.readFileSync(
      path.resolve(__dirname, '..', 'src', 'data', 'carriers.seed.ts'),
      'utf8'
    );
    expect(src).not.toMatch(/RIVALS\.forEach\(/);

    const seeded = seedRivalNetworks(AIRPORTS, 30);
    expect(seeded.length).toBe(30);
    const totalRoutes = seeded.reduce((acc, r) => acc + r.routes.length, 0);
    expect(totalRoutes).toBeGreaterThan(400);
    expect(RIVALS.filter((r) => r.routes.length === 0).length).toBe(unseededProcedural.length);
  });
});
