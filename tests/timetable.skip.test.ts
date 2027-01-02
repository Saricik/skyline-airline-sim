import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AIRCRAFT_MAP } from '../src/data/aircraft';
import { AIRPORT_MAP } from '../src/data/worldData';
import { SimEngine } from '../src/sim/simEngine';
import { compileSchedule } from '../src/sim/telemetry';
import {
  computeFreeGaps24h,
  findNextNonOverlappingStart,
  formatHour24,
  intervalsOverlap24h,
  normalizeHour24,
  splitBlock24h,
  validateSchedule24h,
} from '../src/sim/timetable';

const REPO_ROOT = path.resolve(__dirname, '..');

function createTestAirline(hubCode = 'ADB') {
  const engine = new SimEngine();
  const state = engine.createNewGame({
    name: 'Timetable Test Air',
    iata: 'TT',
    hubCode,
    difficulty: 'normal',
  });
  return { engine, state };
}

function getCompatiblePairAndAircraft(engine: SimEngine, hub: string, maxRtH = 5.5) {
  const state = engine.state!;
  const ac = state.fleet[0];
  const tp = AIRCRAFT_MAP[ac.typeId];
  const candidates = ['AYT', 'ESB', 'SAW', 'IST', 'AJI', 'IGD', 'DLM', 'BJV', 'ERZ', 'TZX', 'ADA'];
  const picked: string[] = [];
  for (const code of candidates) {
    if (code === hub || !AIRPORT_MAP[code]) continue;
    const prev = engine.previewRouteTimetable({
      fromCode: hub,
      toCode: code,
      allocations: [],
    });
    const info = prev?.aircraftTimetables.find((a) => a.aircraftId === ac.id);
    if (info && info.compatible && info.blockRoundTripH > 0.5 && info.blockRoundTripH <= maxRtH && tp) {
      picked.push(code);
    }
    if (picked.length >= 4) break;
  }
  return { ac, candidates: picked };
}

describe('Circular 24h Timetable Math (src/sim/timetable.ts)', () => {
  it('wraps overnight blocks across midnight with splitBlock24h and formats +1g labels', () => {
    const segs = splitBlock24h(22.5, 4);
    expect(segs).toHaveLength(2);
    expect(segs[0]).toEqual({ start: 22.5, end: 24 });
    expect(segs[1]).toEqual({ start: 0, end: 2.5 });

    // Non-wrapping block stays 1 segment
    expect(splitBlock24h(6, 4)).toEqual([{ start: 6, end: 10 }]);
    expect(splitBlock24h(20, 4)).toEqual([{ start: 20, end: 24 }]);

    // Fractional 15-min formatting and next-day wrap formatting
    expect(formatHour24(22.5)).toBe('22:30');
    expect(formatHour24(0.25)).toBe('00:15');
    expect(formatHour24(26.5)).toBe('02:30 (+1g)');
    expect(normalizeHour24(25.25)).toBe(1.25);
    expect(normalizeHour24(-0.5)).toBe(23.5);
  });

  it('detects circular midnight-wrap overlaps and allows exact back-to-back flights', () => {
    // 22:30 + 4h -> 02:30 overlaps 01:00 + 3h (01:00–02:30)
    expect(intervalsOverlap24h(22.5, 4, 1, 3)).toBe(true);
    expect(intervalsOverlap24h(1, 3, 22.5, 4)).toBe(true);

    // Exact back-to-back flights do NOT collide
    expect(intervalsOverlap24h(6, 4, 10, 4)).toBe(false);
    expect(intervalsOverlap24h(20, 4, 0, 4)).toBe(false);
    expect(intervalsOverlap24h(22.5, 4, 2.5, 3)).toBe(false);

    // Small overlap > eps DOES collide
    expect(intervalsOverlap24h(22.5, 4, 2.25, 3)).toBe(true);
  });

  it('finds night hours when daytime 06:00-22:00 is full', () => {
    const occupied = [
      { startHour: 6, durationH: 4 },
      { startHour: 10, durationH: 4 },
      { startHour: 14, durationH: 4 },
      { startHour: 18, durationH: 4 },
    ];

    const nightSlot1 = findNextNonOverlappingStart(occupied, 2, 6, 0.25);
    expect(nightSlot1).toBe(22);

    const occupiedWithLate = [...occupied, { startHour: 22, durationH: 2 }];
    const nightSlot2 = findNextNonOverlappingStart(occupiedWithLate, 2, 6, 0.25);
    expect(nightSlot2).toBe(0);

    // Specifically verify overnight slots (00:00, 01:30, 03:15, 22:45, 23:30) are reachable
    for (const target of [0, 1.5, 3.25, 22.75, 23.5]) {
      const dur = 1.5;
      const found = findNextNonOverlappingStart(
        [{ startHour: 6, durationH: 16 }],
        dur,
        target,
        0.25
      );
      expect(found).toBe(target);
    }

    // Packing a 5h overnight block into the 8h 22:00 -> 06:00 gap
    const overnightFit = findNextNonOverlappingStart(occupied, 5, 6, 0.25);
    expect(overnightFit).toBe(22);

    // No slot fits a 9h block in an 8h overnight gap
    expect(findNextNonOverlappingStart(occupied, 9, 6, 0.25)).toBeNull();
  });

  it('computes exact overnight free gaps wrapping across 24:00 -> 00:00', () => {
    const gaps = computeFreeGaps24h([
      { startHour: 6, durationH: 8 }, // 06:00–14:00
      { startHour: 16, durationH: 6 }, // 16:00–22:00
    ]);
    expect(gaps).toHaveLength(2);
    expect(gaps).toContainEqual({
      startHour: 14,
      durationH: 2,
      wrapsMidnight: false,
    });
    expect(gaps).toContainEqual({
      startHour: 22,
      durationH: 8,
      wrapsMidnight: true,
    });

    // When a block itself wraps midnight, the gap does not wrap
    const nonWrapGaps = computeFreeGaps24h([{ startHour: 22.5, durationH: 4 }]);
    expect(nonWrapGaps).toEqual([
      { startHour: 2.5, durationH: 20, wrapsMidnight: false },
    ]);

    // validateSchedule24h catches existing conflict, sibling conflict, and overnight wrap
    const v = validateSchedule24h(
      [{ startHour: 22.5, durationH: 4, routeId: 'r1', label: 'ADB-BER' }],
      [1, 1.5],
      3
    );
    expect(v.valid).toBe(false);
    expect(v.conflicts.some((c) => c.conflictWith === 'ADB-BER')).toBe(true);
    expect(v.conflicts.some((c) => c.conflictWith === '#2' || c.conflictWith === '#1')).toBe(true);
  });
});

describe('Zero-Overlap Engine Enforcement (SimEngine)', () => {
  it('preserves 15-min fractional departureHours and compiles midnight-wrapping legs', () => {
    const { engine } = createTestAirline('ADB');
    const { ac, candidates } = getCompatiblePairAndAircraft(engine, 'ADB', 4.5);
    expect(candidates.length).toBeGreaterThanOrEqual(2);

    // Clear existing starter assignments on ac so we have a clean 24h slate
    ac.assignments = [];
    const opened = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[0],
      allocations: [
        {
          aircraftId: ac.id,
          freq: 2,
          departureHours: [22.5, 1.25],
        },
      ],
    });
    // Wait: check if 22.5 + rtH collides with 1.25; use safe pair if rtH > 2.75
    if (!opened.ok) {
      const openedSingle = engine.openRouteWithTimetable({
        fromCode: 'ADB',
        toCode: candidates[0],
        allocations: [
          {
            aircraftId: ac.id,
            freq: 1,
            departureHours: [22.5],
          },
        ],
      });
      expect(openedSingle.ok).toBe(true);
      const asg1 = ac.assignments.find((a) => a.routeId === openedSingle.route!.id)!;
      expect(asg1.departureHours).toEqual([22.5]);

      const openedSecond = engine.openRouteWithTimetable({
        fromCode: 'ADB',
        toCode: candidates[1],
        allocations: [
          {
            aircraftId: ac.id,
            freq: 1,
            departureHours: [8.25],
          },
        ],
      });
      expect(openedSecond.ok).toBe(true);
      const asg2 = ac.assignments.find((a) => a.routeId === openedSecond.route!.id)!;
      expect(asg2.departureHours).toEqual([8.25]);
    } else {
      const asg = ac.assignments.find((a) => a.routeId === opened.route!.id)!;
      expect(asg.departureHours).toEqual([22.5, 1.25]);
    }

    // Verify compileSchedule preserves exact fractional departure minutes (22.5h = 1350m)
    // and produces legs crossing midnight cleanly
    const compiled = compileSchedule(
      engine.state!,
      engine.indexes,
      AIRPORT_MAP as any,
      AIRCRAFT_MAP as any
    );
    const acLegs = compiled.legs.filter((l) => l.acId === ac.id);
    expect(acLegs.length).toBeGreaterThanOrEqual(2);
    const lateLeg = acLegs.find((l) => !l.isReturn && l.startMin === 1350);
    expect(lateLeg, '22:30 departure must compile to startMin=1350').toBeDefined();
    expect(lateLeg!.legMin).toBeGreaterThan(0);
    // Outbound or return leg wraps modulo cycleLen (1440m) across midnight
    const hasWrapLeg = acLegs.some(
      (l) => l.startMin + l.legMin >= l.cycleLen || l.startMin < 240
    );
    expect(hasWrapLeg).toBe(true);
  });

  it('rejects overlapping flights on openRouteWithTimetable and updateRouteTimetable', () => {
    const { engine } = createTestAirline('ADB');
    const { ac, candidates } = getCompatiblePairAndAircraft(engine, 'ADB', 4.5);
    expect(candidates.length).toBeGreaterThanOrEqual(2);

    ac.assignments = [];

    const first = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[0],
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [22.5] }],
    });
    expect(first.ok).toBe(true);
    const routeCountAfterFirst = engine.state!.routes.length;

    // Try opening a second route overlapping across midnight (e.g. 23:30)
    const overlapOpen = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[1],
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [23.5] }],
    });
    expect(overlapOpen.ok).toBe(false);
    expect(overlapOpen.reason).toBe('scheduleOverlap');
    // Must NOT have created the overlapping route
    expect(engine.state!.routes.length).toBe(routeCountAfterFirst);

    // Open second route cleanly in a non-overlapping daytime slot
    const cleanOpen = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[1],
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [10.0] }],
    });
    expect(cleanOpen.ok).toBe(true);

    // Now try updating route 2 to collide with route 1 at 22:50 (22.75)
    const overlapUpdate = engine.updateRouteTimetable({
      routeId: cleanOpen.route!.id,
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [22.75] }],
    });
    expect(overlapUpdate.ok).toBe(false);
    expect(overlapUpdate.reason).toBe('scheduleOverlap');

    // Original clean slot must remain untouched after rejected update
    const asg2 = ac.assignments.find((a) => a.routeId === cleanOpen.route!.id)!;
    expect(asg2.departureHours).toEqual([10]);
  });

  it('automatically repairs legacy stacked 07:00 assignments into non-overlapping 24h slots', () => {
    const { engine } = createTestAirline('ADB');
    const { ac, candidates } = getCompatiblePairAndAircraft(engine, 'ADB', 4.5);
    expect(candidates.length).toBeGreaterThanOrEqual(4);

    // Open 3 routes without assignments first
    ac.assignments = [];
    const r1 = engine.openRoute('ADB', candidates[0]).route!;
    const r2 = engine.openRoute('ADB', candidates[1]).route!;
    const r3 = engine.openRoute('ADB', candidates[2]).route!;

    // Inject legacy bug state: 3 routes ALL stacked at 07:00 + duplicate routeId entry
    ac.assignments = [
      { routeId: r1.id, freqPerDay: 1, wave: 'morning', depHour: 7, departureHours: [7] },
      { routeId: r1.id, freqPerDay: 1, wave: 'morning', depHour: 7, departureHours: [7] },
      { routeId: r2.id, freqPerDay: 1, wave: 'morning', depHour: 7, departureHours: [7] },
      { routeId: r3.id, freqPerDay: 1, wave: 'morning', depHour: 7, departureHours: [7] },
    ];

    const repaired = engine.repairOverlappingAircraftSchedules();
    expect(repaired).toBe(true);

    // Duplicate routeId must be merged (no duplicate route entries)
    const ids = ac.assignments.map((a) => a.routeId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ac.assignments.find((a) => a.routeId === r1.id)?.freqPerDay).toBe(2);

    // previewRouteTimetable must expose non-overlapping blocks and deduplicated uniqueRoutes
    const preview = engine.previewRouteTimetable({
      fromCode: 'ADB',
      toCode: candidates[3],
      allocations: [],
    });
    const info = preview!.aircraftTimetables.find((a) => a.aircraftId === ac.id)!;
    expect(info.uniqueRoutes).toBeDefined();
    expect(info.uniqueRoutes!.length).toBe(3);
    const r1Summary = info.uniqueRoutes!.find((u) => u.routeId === r1.id)!;
    expect(r1Summary.totalFreq).toBe(2);

    // Verify ZERO pairwise circular overlaps among all existingBlocks
    for (let i = 0; i < info.existingBlocks.length; i++) {
      for (let j = i + 1; j < info.existingBlocks.length; j++) {
        const a = info.existingBlocks[i];
        const b = info.existingBlocks[j];
        expect(
          intervalsOverlap24h(a.startHour, a.durationH, b.startHour, b.durationH),
          `blocks ${a.label}@${a.startHour}+${a.durationH} and ${b.label}@${b.startHour}+${b.durationH} must not overlap`
        ).toBe(false);
      }
    }
  });

  it('frees the replaced route window cleanly when reallocating with replaceRouteId', () => {
    const { engine } = createTestAirline('ADB');
    const { ac, candidates } = getCompatiblePairAndAircraft(engine, 'ADB', 4.5);
    expect(candidates.length).toBeGreaterThanOrEqual(2);

    ac.assignments = [];
    const oldRoute = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[0],
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [9.0] }],
    });
    expect(oldRoute.ok).toBe(true);

    // Without replaceRouteId, placing at 09:00 must fail
    const blocked = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[1],
      allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [9.0] }],
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('scheduleOverlap');

    // With replaceRouteId, placing at 09:00 must succeed and remove oldRoute from ac
    const replaced = engine.openRouteWithTimetable({
      fromCode: 'ADB',
      toCode: candidates[1],
      allocations: [
        {
          aircraftId: ac.id,
          freq: 1,
          departureHours: [9.0],
          replaceRouteId: oldRoute.route!.id,
        },
      ],
    });
    expect(replaced.ok).toBe(true);
    expect(ac.assignments.some((a) => a.routeId === oldRoute.route!.id)).toBe(false);
    const newAsg = ac.assignments.find((a) => a.routeId === replaced.route!.id)!;
    expect(newAsg.departureHours).toEqual([9]);
  });
});

describe('Skip Weeks Robustness & Async Worker Contracts', () => {
  it('advances 4 full weeks (28 days) cleanly via engine.skipWeeks(4)', () => {
    const { engine, state } = createTestAirline('IST');
    const startDay = state.clock.day;
    const progressCalls: number[] = [];

    const summaries = engine.skipWeeks(4, true, (completed) => {
      progressCalls.push(completed);
    });

    // If a random crisis didn't trigger, all 4 weeks / 28 days must complete
    const hitCrisis = summaries.some((s) => s.crisisHit);
    if (!hitCrisis) {
      expect(summaries).toHaveLength(4);
      expect(progressCalls).toEqual([1, 2, 3, 4]);
      expect(state.clock.day - startDay).toBe(28);
    } else {
      expect(summaries[summaries.length - 1].crisisHit).toBe(true);
    }

    // With pauseOnCrisis=false, ALWAYS completes 4 full weeks (28 days)
    const { engine: eng2, state: st2 } = createTestAirline('IST');
    const startDay2 = st2.clock.day;
    const summaries2 = eng2.skipWeeks(4, false);
    expect(summaries2).toHaveLength(4);
    expect(st2.clock.day - startDay2).toBe(28);
    expect(summaries2.every((s) => !s.crisisHit)).toBe(true);
  });

  it('auto-resolves an already-active legacy crisis in background without pausing skipWeeks', () => {
    const { engine, state } = createTestAirline('IST');
    const startDay = state.clock.day;

    const fakeCrisis = {
      id: 'test_crisis',
      icon: 'warn',
      trTitle: 'Yakıt Şoku',
      enTitle: 'Fuel Spike',
      choices: [
        { id: 'safe', cash: -500_000, rep: 0.02, tr: 'Güvenli', en: 'Safe' },
        { id: 'bal', cash: -200_000, rep: 0.0, tr: 'Dengeli', en: 'Balanced' },
        { id: 'agg', cash: 0, rep: -0.04, tr: 'Agresif', en: 'Aggressive' },
      ],
    } as any;

    // Even when pauseOnCrisis=true is passed by a legacy caller, Phase 5 auto-resolves
    // crises using the standing playbook and skips all 4 full weeks (28 days) uninterrupted!
    state.activeCrisis = fakeCrisis;
    state.clock.paused = false;
    // Direct simulateOneWeek end pauses for review (normal skip UX), whereas simulateDay
    // crisis handling MUST NOT set clock.paused = true.
    const simEngineSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'sim', 'simEngine.ts'), 'utf8');
    const crisisTriggerBlock = simEngineSrc.match(/applyCrisisPolicyChoice\(picked[\s\S]{0,160}/);
    expect(crisisTriggerBlock, 'simulateDay crisis block must exist').not.toBeNull();
    expect(crisisTriggerBlock![0]).not.toMatch(/clock\.paused\s*=\s*true/);

    const res = engine.skipWeeks(4, true);
    expect(res).toHaveLength(4);
    expect(res.every((s) => !s.crisisHit)).toBe(true);
    expect(state.clock.day - startDay).toBe(28);
    expect(state.activeCrisis).toBeNull();
    expect(state.crisisHistory?.some((e) => e.crisisId === 'test_crisis' && e.autoApplied)).toBe(true);
  });

  it('verifies async chunked SKIP_WEEKS + CANCEL_SKIP_WEEKS in worker and clean background-crisis modal', () => {
    const workerSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'worker', 'sim.worker.ts'), 'utf8');
    expect(workerSrc).toMatch(/case\s+'CANCEL_SKIP_WEEKS'/);
    expect(workerSrc).toMatch(/skipCancelRequested/);
    expect(workerSrc).toMatch(/setTimeout\s*\(\s*resolve\s*,\s*0\s*\)/);
    expect(workerSrc).not.toMatch(/blockedByExistingCrisis\s*:\s*true/);
    expect(workerSrc).toMatch(/weeks\s*:\s*accumulated\.slice\(\)/);

    const protocolSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'worker', 'protocol.ts'), 'utf8');
    expect(protocolSrc).toMatch(/'CANCEL_SKIP_WEEKS'/);

    const modalSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src', 'ui', 'modals', 'SkipWeeksModal.tsx'),
      'utf8'
    );
    // The skipProgress effect must NOT call onClose() during/after skip
    const skipEffect = modalSrc.match(/useEffect\(\(\) => \{\s*if \(!skipProgress\) return;([\s\S]*?)\},\s*\[skipProgress\]\);/);
    expect(skipEffect, 'skipProgress useEffect must exist in SkipWeeksModal.tsx').not.toBeNull();
    expect(skipEffect![1]).not.toMatch(/onClose\s*\(/);
    expect(modalSrc).toMatch(/cancelSkipWeeks/);
    expect(modalSrc).not.toMatch(/pauseOnCrisis|setCrisisExpanded/);
    expect(modalSrc).toMatch(/skipProgress\?\.weeks/);
  });
});
