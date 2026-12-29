import { describe, expect, it } from 'vitest';
import { AIRCRAFT_MAP } from '../src/data/aircraft';
import { AIRPORT_MAP } from '../src/data/worldData';
import { SimIndexes } from '../src/sim/indexes';
import {
  FLIGHT_BUFFER_STRIDE,
  buildFlightTelemetry,
  compileSchedule,
  sampleActiveFlightsBuffer,
} from '../src/sim/telemetry';
import type { GameState } from '../src/sim/types';

function makeTelemetryState(): GameState {
  const ist = AIRPORT_MAP.IST;
  const lhr = AIRPORT_MAP.LHR;
  const jfk = AIRPORT_MAP.JFK;
  const nrt = AIRPORT_MAP.NRT;
  const lax = AIRPORT_MAP.LAX;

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
      minuteOfDay: 500,
      speed: 1,
      paused: false,
    },
    airline: {
      name: 'Telemetry Air',
      iata: 'TA',
      hubCode: 'IST',
      cash: 50_000_000,
      rating: 4.0,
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
    ffp: { name: 'TAMiles', tier: 'none', members: 0 },
    crew: { pilots: { regional: 4, narrow: 8, wide: 8 }, cabin: 40, salaryTier: 'market', morale: 85, autoHire: true },
    routes: [
      {
        id: 'r_1',
        from: 'IST',
        to: 'LHR',
        distKm: 2487,
        fares: { eco: 360, biz: 920, first: 1600 },
        lastDayStats: { loadFactor: 78 } as any,
      },
      {
        id: 'r_2',
        from: 'NRT',
        to: 'LAX', // Crosses antimeridian!
        distKm: 8750,
        fares: { eco: 820, biz: 2100, first: 3600 },
        lastDayStats: { loadFactor: 82 } as any,
      },
      {
        id: 'r_3',
        from: 'IST',
        to: 'JFK', // High-latitude polar arc + freighter
        distKm: 8026,
        fares: { eco: 780, biz: 1990, first: 3400 },
        lastDayStats: { loadFactor: 74 } as any,
      },
    ],
    fleet: [
      {
        id: 'ac_1',
        reg: 'TC-AAA',
        typeId: 'a320neo',
        engineId: 'cfm_leap1a',
        ownership: 'owned',
        condition: 96,
        ageYears: 1,
        flightHours: 100,
        fhSinceA: 100,
        fhSinceC: 100,
        groundedDays: 0,
        configured: true,
        cabin: {
          eco: 162,
          biz: 8,
          first: 0,
          lavatories: 3,
          comfort: 'std',
          pitch: 'standard',
          wifi: 'highspeed',
          ife: 'byod',
          power: 'ac_usb',
          catering: 'snack',
          baggage: 'standard',
        },
        assignments: [{ routeId: 'r_1', freqPerDay: 2, wave: 'morning' }],
      },
      {
        id: 'ac_2',
        reg: 'TC-BBB',
        typeId: 'b789',
        engineId: 'ge_genx',
        ownership: 'owned',
        condition: 94,
        ageYears: 2,
        flightHours: 200,
        fhSinceA: 200,
        fhSinceC: 200,
        groundedDays: 0,
        configured: true,
        cabin: {
          eco: 230,
          biz: 24,
          first: 0,
          lavatories: 7,
          comfort: 'premium',
          pitch: 'spacious',
          wifi: 'highspeed',
          ife: 'hd',
          power: 'ac_usb',
          catering: 'hotmeal',
          baggage: 'flex',
        },
        assignments: [{ routeId: 'r_2', freqPerDay: 0.5, wave: 'evening' }],
      },
      {
        id: 'ac_3',
        reg: 'TC-CRG',
        typeId: 'b777f',
        engineId: 'cw_hi',
        ownership: 'owned',
        condition: 95,
        ageYears: 1,
        flightHours: 50,
        fhSinceA: 50,
        fhSinceC: 50,
        groundedDays: 0,
        configured: true,
        cabin: {
          eco: 0,
          biz: 0,
          first: 0,
          lavatories: 0,
          comfort: 'std',
          pitch: 'standard',
          wifi: 'none',
          ife: 'none',
          power: 'none',
          catering: 'bob',
          baggage: 'basic',
        },
        assignments: [{ routeId: 'r_3', freqPerDay: 1, wave: 'midday' }],
      },
    ],
    rivals: [],
    usedMarket: [],
    aircraftOrders: [],
    loans: [],
    history: [],
    weeklyHistory: [],
    newsLog: [],
    milestones: {},
    cabinTemplates: [],
    baseFuelPrice: 0.85,
    lastUsedRefreshDay: 0,
    crisisCooldown: 0,
    quickStartDismissed: true,
    totalPaxAllTime: 0,
    lastHubTransfers: {},
    lastPL: null,
  } as unknown as GameState;
}

describe('Compiled Schedule & Float32Array Flight Telemetry (Phase 1.3)', () => {
  it('compiles schedule legs once and samples valid bounds with zero NaN across a 48h cycle', () => {
    const state = makeTelemetryState();
    const indexes = new SimIndexes();
    indexes.rebuild(state);

    const compiled = compileSchedule(state, indexes, AIRPORT_MAP as any, AIRCRAFT_MAP as any);
    expect(compiled.legCount).toBeGreaterThanOrEqual(6);
    expect(compiled.bufferCapacity).toBeGreaterThanOrEqual(compiled.legCount * FLIGHT_BUFFER_STRIDE);

    const out = new Float32Array(compiled.bufferCapacity);
    let totalSamples = 0;
    let sawCargo = false;
    let sawPax = false;

    for (let day = 1; day <= 2; day++) {
      for (let min = 0; min < 1440; min += 10) {
        const count = sampleActiveFlightsBuffer(compiled, min, out, day);
        expect(count).toBeLessThanOrEqual(state.fleet.length); // at most 1 active leg per aircraft
        const seenAc = new Set<number>();

        for (let i = 0; i < count; i++) {
          const base = i * FLIGHT_BUFFER_STRIDE;
          const lon = out[base];
          const lat = out[base + 1];
          const bearingDeg = out[base + 2];
          const progress = out[base + 3];
          const legIdx = out[base + 4];
          const isCargo = out[base + 5];

          expect(Number.isFinite(lon), `non-finite lon at day=${day} min=${min}`).toBe(true);
          expect(Number.isFinite(lat), `non-finite lat at day=${day} min=${min}`).toBe(true);
          expect(Number.isFinite(bearingDeg), `non-finite bearing at day=${day} min=${min}`).toBe(true);
          expect(Number.isFinite(progress), `non-finite progress at day=${day} min=${min}`).toBe(true);
          expect(Number.isFinite(legIdx), `non-finite legIdx at day=${day} min=${min}`).toBe(true);

          expect(lon).toBeGreaterThanOrEqual(-180);
          expect(lon).toBeLessThanOrEqual(180);
          expect(lat).toBeGreaterThanOrEqual(-90);
          expect(lat).toBeLessThanOrEqual(90);
          expect(bearingDeg).toBeGreaterThanOrEqual(0);
          expect(bearingDeg).toBeLessThan(360);
          expect(progress).toBeGreaterThanOrEqual(0);
          expect(progress).toBeLessThanOrEqual(1);
          expect(isCargo === 0 || isCargo === 1).toBe(true);

          const leg = compiled.legs[legIdx];
          expect(leg).toBeDefined();
          expect(seenAc.has(leg.acIndex)).toBe(false);
          seenAc.add(leg.acIndex);

          if (isCargo === 1) sawCargo = true;
          else sawPax = true;
          totalSamples += 1;
        }
      }
    }

    expect(totalSamples).toBeGreaterThan(50);
    expect(sawPax).toBe(true);
    expect(sawCargo).toBe(true);
  });

  it('builds rich telemetry for a single tracked flight including antimeridian crossings', () => {
    const state = makeTelemetryState();
    const indexes = new SimIndexes();
    indexes.rebuild(state);

    const compiled = compileSchedule(state, indexes, AIRPORT_MAP as any, AIRCRAFT_MAP as any);
    const nrtLegIdx = compiled.legs.findIndex((l) => l.from === 'NRT' && l.to === 'LAX');
    expect(nrtLegIdx).toBeGreaterThanOrEqual(0);
    const leg = compiled.legs[nrtLegIdx];

    const midCycle = (leg.startMin + leg.legMin * 0.5) % leg.cycleLen;
    const effDay = Math.floor(midCycle / 1440);
    const effMin = midCycle % 1440;
    const tel = buildFlightTelemetry(compiled, nrtLegIdx, effMin, state, AIRPORT_MAP as any, effDay);
    expect(tel).not.toBeNull();
    expect(tel!.from).toBe('NRT');
    expect(tel!.to).toBe('LAX');
    expect(tel!.lon).toBeGreaterThanOrEqual(-180);
    expect(tel!.lon).toBeLessThanOrEqual(180);
    expect(tel!.lat).toBeGreaterThanOrEqual(-90);
    expect(tel!.lat).toBeLessThanOrEqual(90);
    expect(tel!.bearingDeg).toBeGreaterThanOrEqual(0);
    expect(tel!.bearingDeg).toBeLessThan(360);
    expect(tel!.progress).toBeGreaterThanOrEqual(45);
    expect(tel!.progress).toBeLessThanOrEqual(55);
    expect(tel!.statusKey).toBe('stCruising');
    expect(Number.isNaN(tel!.altitudeFt)).toBe(false);
    expect(Number.isNaN(tel!.speedKt)).toBe(false);
  });

  it('skips grounded aircraft cleanly when compiling schedule', () => {
    const state = makeTelemetryState();
    state.fleet[0].groundedDays = 3;
    const indexes = new SimIndexes();
    indexes.rebuild(state);

    const compiled = compileSchedule(state, indexes, AIRPORT_MAP as any, AIRCRAFT_MAP as any);
    expect(compiled.legs.some((l) => l.acId === 'ac_1')).toBe(false);
  });
});
