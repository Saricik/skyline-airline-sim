/**
 * Phase 2.5 Multi-Leg Closed Rotations (Triangle A->B->C->A, Tag-On, ULCC W-Pattern)
 * & Sub-Fleet Groups / Policy Templates.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { haversineKm } from './geo';
import { computeTurnaroundBreakdown, MAX_DAILY_H, MAX_DAILY_H_ULH } from './turnaround';
import type {
  Aircraft,
  AircraftTypeRef,
  AirportRef,
  CabinConfig,
  FleetGroup,
  GateMode,
  GroundHandlingTier,
  OverbookingPct,
  RmPolicy,
  RotationChain,
  RotationLeg,
  RotationPattern,
  RotationValidationResult,
  WaveId,
} from './types';

/** Infer canonical rotation pattern from leg sequence. */
export function detectRotationPattern(legs: RotationLeg[]): RotationPattern {
  if (legs.length === 3) {
    const a = legs[0].from;
    const b = legs[0].to;
    const c = legs[1].to;
    if (legs[1].from === b && legs[2].from === c && legs[2].to === a && a !== b && b !== c && a !== c) {
      return 'triangle';
    }
  }
  if (legs.length === 4) {
    const a = legs[0].from;
    const b = legs[0].to;
    const c = legs[1].to;
    if (
      legs[1].from === b &&
      legs[2].from === c &&
      legs[2].to === b &&
      legs[3].from === b &&
      legs[3].to === a
    ) {
      // Tag-on if long-haul, W-pattern otherwise (short-haul ULCC)
      const totalDist = legs.reduce((s, l) => s + (l.distKm || 0), 0);
      return totalDist >= 8000 ? 'tag_on' : 'w_pattern';
    }
  }
  return 'custom';
}

/** Build a triangle rotation (`A -> B -> C -> A`). */
export function buildTriangleRotation(
  id: string,
  name: string,
  a: string,
  b: string,
  c: string,
  airports: Record<string, AirportRef>,
  wave: WaveId = 'morning',
  freqPerDay = 1
): RotationChain {
  const dist = (x: string, y: string) => {
    const apX = airports[x];
    const apY = airports[y];
    return apX && apY ? Math.round(haversineKm(apX.lat, apX.lon, apY.lat, apY.lon)) : 0;
  };
  return {
    id,
    name,
    pattern: 'triangle',
    homeBase: a,
    wave,
    freqPerDay,
    legs: [
      { from: a, to: b, distKm: dist(a, b), wave },
      { from: b, to: c, distKm: dist(b, c), wave },
      { from: c, to: a, distKm: dist(c, a), wave },
    ],
  };
}

/** Build a ULCC W-pattern or long-haul tag-on (`A -> B -> C -> B -> A`). */
export function buildWPatternRotation(
  id: string,
  name: string,
  a: string,
  b: string,
  c: string,
  airports: Record<string, AirportRef>,
  wave: WaveId = 'morning',
  freqPerDay = 1
): RotationChain {
  const dist = (x: string, y: string) => {
    const apX = airports[x];
    const apY = airports[y];
    return apX && apY ? Math.round(haversineKm(apX.lat, apX.lon, apY.lat, apY.lon)) : 0;
  };
  const legs: RotationLeg[] = [
    { from: a, to: b, distKm: dist(a, b), wave },
    { from: b, to: c, distKm: dist(b, c), wave },
    { from: c, to: b, distKm: dist(c, b), wave },
    { from: b, to: a, distKm: dist(b, a), wave },
  ];
  return {
    id,
    name,
    pattern: detectRotationPattern(legs),
    homeBase: a,
    wave,
    freqPerDay,
    legs,
  };
}

/** Validate a multi-leg rotation against closed-loop connectivity, range, runway, and 24h cycle limits. */
export function validateRotation(
  chain: RotationChain,
  acType: AircraftTypeRef,
  cabin: Partial<CabinConfig> | null | undefined,
  airports: Record<string, AirportRef>,
  groundTier: GroundHandlingTier = 'standard',
  gateMode: GateMode = 'contact'
): RotationValidationResult {
  const errors: string[] = [];
  const legs = chain.legs || [];

  if (legs.length < 2) {
    errors.push('rotationMinTwoLegs');
    return {
      valid: false,
      pattern: 'custom',
      isClosedLoop: false,
      totalDistKm: 0,
      totalBlockHours: 0,
      totalTurnaroundMin: 0,
      totalCycleHours: 0,
      maxAllowedHours: MAX_DAILY_H,
      errors,
    };
  }

  let isClosedLoop = legs[0].from === legs[legs.length - 1].to;
  let totalDistKm = 0;
  let totalBlockHours = 0;
  let totalTurnaroundMin = 0;

  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    if (i > 0 && leg.from !== legs[i - 1].to) {
      isClosedLoop = false;
      errors.push(`discontinuousLeg:${i}`);
    }
    const apA = airports[leg.from];
    const apB = airports[leg.to];
    if (!apA || !apB) {
      errors.push(`unknownAirport:${leg.from}_${leg.to}`);
      continue;
    }
    const distKm = leg.distKm > 0 ? leg.distKm : Math.round(haversineKm(apA.lat, apA.lon, apB.lat, apB.lon));
    totalDistKm += distKm;
    if (distKm > acType.rangeKm) {
      errors.push(`rangeExceeded:${leg.from}_${leg.to}`);
    }
    if (Math.min(apA.runwayM, apB.runwayM) < acType.minRunwayM) {
      errors.push(`runwayTooShort:${leg.from}_${leg.to}`);
    }
    const blockH = distKm / acType.speedKmh + 0.42;
    const taMin = computeTurnaroundBreakdown(acType, cabin, distKm, groundTier, gateMode).totalMin;
    totalBlockHours += blockH;
    totalTurnaroundMin += taMin;
  }

  if (!isClosedLoop) {
    errors.push('rotationNotClosedLoop');
  }

  const freq = chain.freqPerDay > 0 ? chain.freqPerDay : 1;
  const oneCycleH = totalBlockHours + totalTurnaroundMin / 60;
  const totalCycleHours = oneCycleH * freq;
  const isUlh = freq < 1 || oneCycleH > MAX_DAILY_H;
  const maxAllowedHours = isUlh ? MAX_DAILY_H_ULH : MAX_DAILY_H;

  if (totalCycleHours > maxAllowedHours) {
    errors.push('rotationExceedsDailyHours');
  }

  return {
    valid: errors.length === 0,
    pattern: detectRotationPattern(legs),
    isClosedLoop,
    totalDistKm: Math.round(totalDistKm),
    totalBlockHours: Math.round(totalBlockHours * 100) / 100,
    totalTurnaroundMin: Math.round(totalTurnaroundMin),
    totalCycleHours: Math.round(totalCycleHours * 100) / 100,
    maxAllowedHours,
    errors,
  };
}

export interface CompiledRotationLegSchedule {
  from: string;
  to: string;
  distKm: number;
  startMin: number;
  legMin: number;
  taMin: number;
  cycleLen: number;
  routeId: string;
}

/** Expand a rotation chain into sequential timed leg schedules for telemetry & Gantt rendering. */
export function compileRotationLegs(
  chain: RotationChain,
  acType: AircraftTypeRef,
  cabin: Partial<CabinConfig> | null | undefined,
  startMin: number,
  airports: Record<string, AirportRef>,
  groundTier: GroundHandlingTier = 'standard',
  gateMode: GateMode = 'contact'
): CompiledRotationLegSchedule[] {
  const hasHalf = chain.freqPerDay < 1;
  const cycleLen = hasHalf ? 2880 : 1440;
  const reps = hasHalf ? 1 : Math.max(1, Math.round(chain.freqPerDay));
  const out: CompiledRotationLegSchedule[] = [];
  let cursor = ((startMin % cycleLen) + cycleLen) % cycleLen;

  for (let rep = 0; rep < reps; rep++) {
    for (let i = 0; i < chain.legs.length; i++) {
      const leg = chain.legs[i];
      const apA = airports[leg.from];
      const apB = airports[leg.to];
      const distKm =
        leg.distKm > 0
          ? leg.distKm
          : apA && apB
            ? Math.round(haversineKm(apA.lat, apA.lon, apB.lat, apB.lon))
            : 500;
      const legMin = (distKm / acType.speedKmh + 0.42) * 60;
      const taMin = computeTurnaroundBreakdown(acType, cabin, distKm, groundTier, gateMode).totalMin;
      out.push({
        from: leg.from,
        to: leg.to,
        distKm,
        startMin: ((cursor % cycleLen) + cycleLen) % cycleLen,
        legMin,
        taMin,
        cycleLen,
        routeId: leg.routeId || `${chain.id}_L${i}`,
      });
      cursor += legMin + taMin;
    }
  }

  return out;
}

/** Create a named Sub-Fleet Group / Policy Template. */
export function createFleetGroup(params: {
  id: string;
  name: string;
  typeId: string;
  cabinTemplate?: CabinConfig;
  rmPolicy?: RmPolicy;
  overbookingPct?: OverbookingPct;
  retireAtAgeYears?: number;
  autoReplace?: boolean;
}): FleetGroup {
  return {
    id: params.id,
    name: params.name.trim().slice(0, 48),
    typeId: params.typeId,
    cabinTemplate: params.cabinTemplate,
    rmPolicy: params.rmPolicy ?? 'balanced',
    overbookingPct: params.overbookingPct ?? 2,
    retireAtAgeYears: params.retireAtAgeYears,
    autoReplace: params.autoReplace ?? false,
  };
}

/** Apply a fleet group's policy tags to an aircraft (mutates clone safely). */
export function applyFleetGroupPolicy(ac: Aircraft, group: FleetGroup): Aircraft {
  return {
    ...ac,
    fleetGroupId: group.id,
    cabin: group.cabinTemplate ? { ...group.cabinTemplate } : ac.cabin,
  };
}
