import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AIRCRAFT_MAP } from '../src/data/aircraft';
import { AIRPORTS, AIRPORT_MAP, getAirportSlotLevel as getDataSlotLevel } from '../src/data/worldData';
import { formatFamilyName, searchAirportsSmart } from '../src/data/search';
import { clearDemandCache, getBaseDemand } from '../src/sim/demand';
import { getAirportFids } from '../src/sim/ecosystem';
import { getAirportSlotLevel as getSimSlotLevel } from '../src/sim/slots';
import { SimEngine } from '../src/sim/simEngine';
import { compileSchedule } from '../src/sim/telemetry';

const REPO_ROOT = path.resolve(__dirname, '..');

describe('Phase 4 Playtest Fixes & Realism Regressions', () => {
  it('recalibrates global O&D demand to realistic IATA gravity levels', () => {
    clearDemandCache();

    // Two-way daily market volume (base.total * 2) for major domestic trunk ADB <-> IST
    const adbIst = getBaseDemand('ADB', 'IST', AIRPORT_MAP as any);
    const istEsb = getBaseDemand('IST', 'ESB', AIRPORT_MAP as any);
    expect(adbIst.total * 2, `ADB <-> IST 2-way demand (${adbIst.total * 2})`).toBeGreaterThanOrEqual(1400);
    expect(istEsb.total * 2, `IST <-> ESB 2-way demand (${istEsb.total * 2})`).toBeGreaterThanOrEqual(1400);

    // Major international trunk IST <-> LHR
    const istLhr = getBaseDemand('IST', 'LHR', AIRPORT_MAP as any);
    expect(istLhr.total, `IST <-> LHR demand (${istLhr.total})`).toBeGreaterThanOrEqual(800);

    // Turkey-Germany diaspora/leisure corridor ADB <-> FRA
    const adbFra = getBaseDemand('ADB', 'FRA', AIRPORT_MAP as any);
    expect(adbFra.total, `ADB <-> FRA demand (${adbFra.total})`).toBeGreaterThanOrEqual(150);

    // Unrealistic secondary-to-mega-pop intercontinental pairs ADB <-> DEL / BOM must be thin
    const adbDel = getBaseDemand('ADB', 'DEL', AIRPORT_MAP as any);
    const adbBom = getBaseDemand('ADB', 'BOM', AIRPORT_MAP as any);
    expect(adbDel.total, `ADB <-> DEL demand (${adbDel.total})`).toBeLessThanOrEqual(65);
    expect(adbBom.total, `ADB <-> BOM demand (${adbBom.total})`).toBeLessThanOrEqual(65);
    // Two-way volume is also realistically thin
    expect(adbDel.total * 2).toBeLessThanOrEqual(65);
    expect(adbBom.total * 2).toBeLessThanOrEqual(65);

    // Symmetry check
    expect(getBaseDemand('IST', 'ADB', AIRPORT_MAP as any).total).toBe(adbIst.total);
    expect(getBaseDemand('DEL', 'ADB', AIRPORT_MAP as any).total).toBe(adbDel.total);
  });

  it('unpauses clock cleanly on SET_SPEED and toggles cleanly on TOGGLE_PAUSE', () => {
    // Verify worker contract for SET_SPEED and TOGGLE_PAUSE
    const workerSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'worker', 'sim.worker.ts'), 'utf8');
    const setSpeedBlock = workerSrc.match(/case\s+'SET_SPEED':\s*\{([\s\S]*?)break;/);
    expect(setSpeedBlock, 'SET_SPEED handler must exist in sim.worker.ts').not.toBeNull();
    expect(setSpeedBlock![1]).toMatch(/clock\.speed\s*=\s*toSimSpeed\(cmd\.speed\)/);
    expect(setSpeedBlock![1]).toMatch(/clock\.paused\s*=\s*false/);
    expect(setSpeedBlock![1]).toMatch(/emitClockTick\(\)/);
    expect(setSpeedBlock![1]).toMatch(/syncLoopState\(\)/);

    const togglePauseBlock = workerSrc.match(/case\s+'TOGGLE_PAUSE':\s*\{([\s\S]*?)break;/);
    expect(togglePauseBlock, 'TOGGLE_PAUSE handler must exist in sim.worker.ts').not.toBeNull();
    expect(togglePauseBlock![1]).toMatch(/!cur\.clock\.paused/);

    // Verify TopCommandBar toggles pause without forcing paused=true
    const hudSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'ui', 'hud', 'TopCommandBar.tsx'), 'utf8');
    expect(hudSrc).not.toMatch(/togglePause\(true\)/);
    expect(hudSrc).toMatch(/togglePause\(\)/);

    // Verify SimEngine clock advances cleanly when unpaused (minuteOfDay & day rollover)
    const engine = new SimEngine();
    const state = engine.createNewGame({
      name: 'Clock Air',
      iata: 'CA',
      hubCode: 'IST',
      difficulty: 'normal',
    });
    state.clock.paused = true;
    state.clock.speed = 30;
    const startMin = state.clock.minuteOfDay;
    const startDay = state.clock.day;

    // Unpause (as SET_SPEED does) and advance until day rolls over
    state.clock.paused = false;
    let advanced = false;
    let rolledOver = false;
    for (let i = 0; i < 60; i++) {
      const res = engine.tick(2.0);
      if (res.dayChanged || state.clock.minuteOfDay !== startMin || state.clock.day > startDay) {
        advanced = true;
      }
      if (res.dayChanged || state.clock.day > startDay) {
        rolledOver = true;
        break;
      }
    }
    expect(advanced).toBe(true);
    expect(rolledOver).toBe(true);
    expect(state.clock.day).toBeGreaterThan(startDay);
  });

  it('enforces letters-only IATA codes in createNewGame', () => {
    const cases: Array<[string, string]> = [
      ['12', 'SL'],
      ['A1B', 'AB'],
      ['TK', 'TK'],
      ['9', 'SL'],
      ['a12', 'SL'],
      ['thy9', 'THY'],
      ['  iz3  ', 'IZ'],
    ];

    const engine = new SimEngine();
    for (const [input, expected] of cases) {
      const state = engine.createNewGame({
        name: 'IATA Test Air',
        iata: input,
        hubCode: 'IST',
        difficulty: 'normal',
      });
      expect(state.airline.iata, `input "${input}" should sanitize to "${expected}"`).toBe(expected);
      expect(state.airline.iata).toMatch(/^[A-Z]{2,3}$/);
    }
  });

  it('always boots full 454-carrier Living World default with populated alliances and zero scanner remnants', () => {
    const engine = new SimEngine();
    const state = engine.createNewGame({
      name: 'World Air',
      iata: 'WA',
      hubCode: 'IST',
      difficulty: 'normal',
    });

    expect(state.rivals.length).toBe(454);

    // Day 1 news reports real 454 carrier count
    const launchNews = state.newsLog.find((n) => n.key === 'newsAirlineLaunchedRivals');
    expect(launchNews, 'Day 1 launch news item should exist').toBeDefined();
    expect(launchNews!.params?.aiCount).toBe(454);

    // All 3 global alliances are populated with > 0 airlines each
    expect(engine.alliances.length).toBe(3);
    const allianceIds = engine.alliances.map((a) => a.id).sort();
    expect(allianceIds).toEqual(['aeroteam', 'onesky', 'starline']);
    for (const al of engine.alliances) {
      expect(al.memberIds.length, `Alliance ${al.id} must be populated`).toBeGreaterThan(0);
    }

    // Deleted Opportunity Scanner & Classic mode should not exist in src/
    expect(fs.existsSync(path.join(REPO_ROOT, 'src', 'ui', 'modals', 'OpportunityScannerModal.tsx'))).toBe(false);
    expect((engine as any).scanOpportunities).toBeUndefined();
    const protocolSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'worker', 'protocol.ts'), 'utf8');
    expect(protocolSrc).not.toMatch(/SCAN_OPPORTUNITIES|OPPORTUNITIES_RESULT|ecosystemMode/);
  });

  it('computes Route Timetable Studio profit, frequency curve, and displacement opportunity cost accurately', () => {
    const engine = new SimEngine();
    const state = engine.createNewGame({
      name: 'Studio Air',
      iata: 'SA',
      hubCode: 'ADB',
      difficulty: 'normal',
    });
    state.airline.cash = 500_000_000;

    const ac = state.fleet[0];
    expect(ac).toBeDefined();
    ac.assignments = [];
    ac.groundedDays = 0;

    // 1. Scheduling into completely free idle hours -> totalDisplacedDelta === 0
    const idlePreview = engine.previewRouteTimetable({
      fromCode: 'ADB',
      toCode: 'FRA',
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [8] }],
    });
    expect(idlePreview).not.toBeNull();
    expect(idlePreview!.frequencyCurve.length).toBeGreaterThan(0);
    expect(idlePreview!.totalSeats).toBeGreaterThan(0);
    expect(idlePreview!.displacedRoutes).toEqual([]);
    expect(idlePreview!.totalDisplacedDelta).toBe(0);
    expect(idlePreview!.totalAirlineNetDelta).toBe(idlePreview!.routeExpectedNet);

    // 2. Open an existing profitable route (ADB <-> IST) with custom departure hours
    const openRes = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: 'IST',
      allocations: [{ aircraftId: ac.id, freq: 2, departureHours: [6, 14] }],
    });
    expect(openRes.ok).toBe(true);
    expect(openRes.route).toBeDefined();
    const existingRoute = openRes.route!;
    const assigned = ac.assignments.find((a) => a.routeId === existingRoute.id);
    expect(assigned).toBeDefined();
    expect(assigned!.departureHours).toEqual([6, 14]);

    // Verify compileSchedule respects explicit departureHours
    const compiled = compileSchedule(state, engine.indexes, AIRPORT_MAP as any, AIRCRAFT_MAP as any);
    const acLegs = compiled.legs.filter((l) => l.acId === ac.id && !l.isReturn);
    expect(acLegs.some((l) => l.startMin === 6 * 60)).toBe(true);
    expect(acLegs.some((l) => l.startMin === 14 * 60)).toBe(true);

    // Simulate 1 day so existingRoute has real daily profit stats
    engine.simulateDay(true);

    // 3. Reallocating aircraft from existing route calculates displacedRoutes opportunity cost
    const replacePreview = engine.previewRouteTimetable({
      fromCode: 'ADB',
      toCode: 'FRA',
      allocations: [
        {
          aircraftId: ac.id,
          freq: 2,
          departureHours: [7, 15],
          replaceRouteId: existingRoute.id,
        },
      ],
    });
    expect(replacePreview).not.toBeNull();
    expect(replacePreview!.displacedRoutes.length).toBeGreaterThan(0);
    const displacedSum = replacePreview!.displacedRoutes.reduce((acc, d) => acc + d.netDelta, 0);
    expect(replacePreview!.totalDisplacedDelta).toBe(displacedSum);
    expect(replacePreview!.totalAirlineNetDelta).toBe(
      replacePreview!.routeExpectedNet + replacePreview!.totalDisplacedDelta
    );

    // 4. updateRouteTimetable updates allocations atomically
    const updRes = engine.updateRouteTimetable({
      routeId: existingRoute.id,
      allocations: [{ aircraftId: ac.id, freq: 3, departureHours: [6, 12, 18] }],
    });
    expect(updRes.ok).toBe(true);
    const updatedAsg = ac.assignments.find((a) => a.routeId === existingRoute.id);
    expect(updatedAsg?.freqPerDay).toBe(3);
    expect(updatedAsg?.departureHours).toEqual([6, 12, 18]);
  });

  it('fixes all playtest sim regressions: OTP, unified SlotLevel, usedHourly slots, leakage directLocal, symmetric FIDS, smart search & family names', () => {
    // 1. Unified SlotLevel across worldData.ts and slots.ts
    for (const code of ['ADB', 'IST', 'SAW', 'LHR', 'JFK', 'ESB', 'AYT', 'NCE', 'MAN']) {
      const ap = AIRPORT_MAP[code] as any;
      expect(getSimSlotLevel(ap), `SlotLevel mismatch for ${code}`).toBe(getDataSlotLevel(ap));
    }

    // 2. OTP > 0, station slot usedHourly > 0, and MarketLeakageBreakdown.captured.directLocal > 0
    const engine = new SimEngine();
    const state = engine.createNewGame({
      name: 'Regress Air',
      iata: 'RA',
      hubCode: 'ADB',
      difficulty: 'normal',
    });
    state.airline.cash = 300_000_000;
    const ac = state.fleet[0];
    ac.groundedDays = 0;

    const open = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: 'IST',
      allocations: [{ aircraftId: ac.id, freq: 2, departureHours: [7, 15] }],
    });
    expect(open.ok).toBe(true);
    const route = open.route!;

    engine.simulateDay(true);

    expect(route.lastDayStats).toBeDefined();
    expect(route.lastDayStats!.otpPct).toBeGreaterThan(0);
    expect(route.lastDayStats!.otpPct).toBeLessThanOrEqual(100);

    const adbSlots = state.slotPortfolios?.ADB;
    expect(adbSlots, 'ADB station slot portfolio must exist').toBeDefined();
    const totalUsedHourly = adbSlots!.usedHourly.reduce((sum, n) => sum + n, 0);
    expect(totalUsedHourly).toBeGreaterThan(0);

    const leakage = engine.getRouteLeakage(route.id);
    expect(leakage, 'Route leakage breakdown must be returned').not.toBeNull();
    expect(leakage!.captured.directLocal).toBeGreaterThan(0);

    // 3. Symmetric DEP and ARR rival rows in getAirportFids (no 59/1 imbalance or premature turnaround)
    expect(engine.ecosystem).not.toBeNull();
    const fidsRows = getAirportFids(engine.ecosystem!, 'ADB', 600, null, null, 'all', 60);
    const depCount = fidsRows.filter((r) => r.direction === 'dep').length;
    const arrCount = fidsRows.filter((r) => r.direction === 'arr').length;
    expect(depCount).toBeGreaterThan(0);
    expect(arrCount).toBeGreaterThan(0);
    expect(Math.abs(depCount - arrCount)).toBeLessThanOrEqual(2);
    const badDepTurnaround = fidsRows.filter((r) => r.direction === 'dep' && r.statusKey === 'stTurnaround');
    expect(badDepTurnaround.length).toBe(0);

    // 4. Smart airport search rankings & Turkish diacritic folding
    expect(searchAirportsSmart(AIRPORTS, 'ADB', 5)[0]?.code).toBe('ADB');
    expect(searchAirportsSmart(AIRPORTS, 'IST', 5)[0]?.code).toBe('IST');
    const istSearch = searchAirportsSmart(AIRPORTS, 'Istanbul Airport', 5);
    expect(istSearch.some((a) => a.code === 'IST')).toBe(true);
    expect(istSearch[0]?.code).toBe('IST');

    // 5. Human-readable aircraft family names (no raw IDs leaked)
    const famTr = formatFamilyName('a320_fam', 'tr');
    const famEn = formatFamilyName('a320_fam', 'en');
    expect(famTr).not.toBe('a320_fam');
    expect(famEn).not.toBe('a320_fam');
    expect(famTr).toContain('A320');
    expect(formatFamilyName('atr_42_72', 'tr')).toContain('ATR');
  });
});
