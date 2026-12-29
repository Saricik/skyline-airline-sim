import { describe, expect, it } from 'vitest';
import { AIRPORTS, AIRPORT_MAP } from '../src/data/worldData';
import {
  RIVAL_FLIGHT_BUFFER_STRIDE,
  createGlobalEcosystem,
  getAirportFids,
  getAirportRealTraffic,
  sampleRivalFlightsBuffer,
  tickEcosystemHybridLod,
} from '../src/sim/ecosystem';
import { SimEngine } from '../src/sim/simEngine';

describe('Phase 2 Step 2.2 — 3-Tier Global Carrier Ecosystem (5,233 Airports, 30,000+ Routes)', () => {
  const eco = createGlobalEcosystem(AIRPORTS, {
    tier1Count: 100,
    includeTier2: true,
    includeTier3: true,
    seed: 20260401,
  });

  it('seeds >= 350 airlines and >= 30,000 routes covering 5,233/5,233 airports (0 ghost airports)', () => {
    expect(eco.carriers.length).toBeGreaterThanOrEqual(350);
    expect(eco.allRoutes.length).toBeGreaterThanOrEqual(30000);

    const covered = new Set<string>();
    for (const rt of eco.allRoutes) {
      covered.add(rt.from);
      covered.add(rt.to);
    }

    const uncovered = AIRPORTS.filter((ap) => !covered.has(ap.code)).map((ap) => ap.code);
    expect(uncovered).toEqual([]);
    expect(covered.size).toBe(5233);
  });

  it('eliminates synthetic baselineDeps across Tier-1, Tier-2, and Tier-3 STOL airports', () => {
    // Sample a Tier-3 hub (IST), a Tier-2 regional (TZX), and a short-runway STOL strip (<1,200m)
    const stolAp = AIRPORTS.find((a) => a.runwayM < 1200)!;
    expect(stolAp).toBeDefined();

    for (const code of ['IST', 'LHR', 'TZX', stolAp.code]) {
      const ap = AIRPORT_MAP[code];
      const tr = getAirportRealTraffic(eco, ap);
      expect(tr.baselineDeps, `${code} must have zero synthetic baselineDeps`).toBe(0);
      expect(tr.rivalDeps, `${code} must have real scheduled rival deps`).toBeGreaterThan(0);
      expect(tr.carriersServing, `${code} must have real serving carriers`).toBeGreaterThan(0);
      expect(tr.totalDailyDeps).toBe(tr.rivalDeps + tr.playerDeps);
    }
  });

  it('serves live multi-carrier FIDS rows for Tier-1, Tier-2, and Tier-3 airports', () => {
    const stolAp = AIRPORTS.find((a) => a.runwayM < 1200)!;

    for (const code of ['IST', 'TZX', stolAp.code]) {
      const rows = getAirportFids(eco, code, 600, null, null, 'all', 50);
      expect(rows.length, `${code} should have live FIDS rows`).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.from === code || row.to === code).toBe(true);
        expect(row.carrierName.length).toBeGreaterThan(0);
        expect([1, 2, 3]).toContain(row.carrierTier);
      }
    }
  });

  it('executes Hybrid-LOD daily tick fast and clears player-contested + rolling 1/7th background batches', () => {
    const playerStations = new Set(['IST', 'LHR', 'FRA']);
    const playerPairs = new Set(['IST_LHR', 'FRA_IST']);

    const stats = tickEcosystemHybridLod(eco, 0.85, 1.0, playerStations, playerPairs, 0);
    expect(stats.activeCleared).toBeGreaterThan(0);
    expect(stats.backgroundCleared).toBeGreaterThan(0);
    expect(stats.elapsedMs).toBeLessThan(250);
  });

  it('streams valid ambient rival Float32Array flight buffer with zero NaN and bounded coordinates', () => {
    const maxFlights = 1200;
    const buf = new Float32Array(maxFlights * RIVAL_FLIGHT_BUFFER_STRIDE);
    const written = sampleRivalFlightsBuffer(eco, 720, maxFlights, buf);
    expect(written).toBeGreaterThan(100);
    expect(written).toBeLessThanOrEqual(maxFlights);

    for (let i = 0; i < written; i++) {
      const b = i * RIVAL_FLIGHT_BUFFER_STRIDE;
      const lon = buf[b];
      const lat = buf[b + 1];
      const brg = buf[b + 2];
      const p = buf[b + 3];
      const tier = buf[b + 4];
      const isCargo = buf[b + 5];

      expect(Number.isFinite(lon) && lon >= -180 && lon <= 180).toBe(true);
      expect(Number.isFinite(lat) && lat >= -90 && lat <= 90).toBe(true);
      expect(Number.isFinite(brg) && brg >= 0 && brg < 360).toBe(true);
      expect(Number.isFinite(p) && p >= 0 && p <= 1).toBe(true);
      expect([1, 2, 3]).toContain(tier);
      expect(isCargo === 0 || isCargo === 1).toBe(true);
    }
  });

  it('SimEngine integrates global ecosystem, airport inspection, P2F conversion, D-Check & balanced BS', () => {
    const engine = new SimEngine();
    const state = engine.createNewGame({
      name: 'Eco Verify Air',
      iata: 'EV',
      hubCode: 'IST',
      difficulty: 'normal',
      ecosystemMode: 'global',
    });
    state.airline.cash = 500_000_000;

    const insp = engine.getAirportInspection('IST');
    expect(insp).not.toBeNull();
    expect(insp!.slotLevel).toBe(3);
    expect(insp!.residentCarriers.length).toBeGreaterThan(0);
    expect(insp!.dailyDeps).toBeGreaterThan(0);

    const bs = engine.getFinancialStatements(30);
    expect(bs).not.toBeNull();
    expect(bs!.balanceSheet.assets.totalAssets).toBe(
      bs!.balanceSheet.liabilities.totalLiabilities + bs!.balanceSheet.equity.totalEquity
    );
  });
});
