/**
 * Verbatim port of SkyLine EASA FTL crew duty planning and fleet crew requirements.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { sizeCategory } from './cabin';
import type { SimIndexes } from './indexes';
import { computeFleetCommonality } from './mro';
import { computeTurnaroundBreakdown, getRouteGateMode, getRouteGroundTier } from './turnaround';
import type {
  Aircraft,
  AircraftTypeRef,
  AirportRef,
  CrewLegPlan,
  CrewPlan,
  CrewRequirements,
  CrewSetPlan,
  GameState,
  PilotCategory,
  Route,
} from './types';

export function getPilotCategory(tp: AircraftTypeRef | null | undefined): PilotCategory {
  return sizeCategory(tp);
}

export function computeAircraftCrewPlan(
  ac: Aircraft,
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  aircraftMap: Record<string, AircraftTypeRef>,
  extraRoute?: Pick<Route, 'from' | 'to' | 'distKm'> | null,
  extraFreq?: number,
  replaceRouteId?: string
): CrewPlan {
  const tp = aircraftMap[ac.typeId];
  if (!tp) {
    return {
      setsNeeded: 0,
      reliefNeeded: false,
      dutyPerSetH: 0,
      restRequiredH: 0,
      maxFdpH: 13,
      totalFlightH: 0,
      totalTurnMin: 0,
      totalDutyH: 0,
      avgTurnMin: 40,
      sectors: 0,
      pilotsNeeded: 0,
      cabinNeeded: 0,
      sets: [],
      legs: [],
    };
  }

  let totalFlightH = 0;
  let totalTurnH = 0;
  let sectors = 0;
  let maxLegH = 0;
  const legs: CrewLegPlan[] = [];

  const asgs = ac.assignments || [];
  for (let i = 0; i < asgs.length; i++) {
    const asg = asgs[i];
    if (replaceRouteId && asg.routeId === replaceRouteId) continue;
    const r = indexes.getRoute(asg.routeId);
    if (!r || asg.freqPerDay <= 0) continue;
    const gh = getRouteGroundTier(state, r);
    const gm = getRouteGateMode(state, indexes, airports, r);
    const ta = computeTurnaroundBreakdown(tp, ac.cabin, r.distKm, gh, gm).totalMin;
    const legH = r.distKm / tp.speedKmh + 0.42;
    if (legH > maxLegH) maxLegH = legH;
    totalFlightH += legH * 2 * asg.freqPerDay;
    totalTurnH += (ta / 60) * 2 * asg.freqPerDay;
    sectors += 2 * asg.freqPerDay;
    legs.push({ label: `${r.from}↔${r.to}`, freq: asg.freqPerDay, legH, taMin: ta });
  }

  if (extraRoute && (extraFreq || 0) > 0) {
    const f = extraFreq!;
    const ghE = getRouteGroundTier(state, extraRoute);
    const gmE = getRouteGateMode(state, indexes, airports, extraRoute);
    const taE = computeTurnaroundBreakdown(tp, ac.cabin, extraRoute.distKm, ghE, gmE).totalMin;
    const legHE = extraRoute.distKm / tp.speedKmh + 0.42;
    if (legHE > maxLegH) maxLegH = legHE;
    totalFlightH += legHE * 2 * f;
    totalTurnH += (taE / 60) * 2 * f;
    sectors += 2 * f;
    legs.push({ label: `${extraRoute.from}↔${extraRoute.to}`, freq: f, legH: legHE, taMin: taE });
  }

  const totalBlockDutyH = totalFlightH + totalTurnH + (sectors > 0 ? 1.25 : 0); // +45m brief + 30m debrief
  // EASA FTL: base 13h FDP minus 0.5h per extra sector beyond 2, floor 10h
  const maxFdpH = Math.max(10.0, 13.0 - Math.max(0, sectors - 2) * 0.5);
  let setsNeeded = 0;
  if (sectors > 0) {
    setsNeeded = Math.max(1, Math.ceil(totalBlockDutyH / maxFdpH));
    if (maxLegH > 7.5 && setsNeeded < 2) setsNeeded = 2; // Long-haul relief / recovery crew
    if (maxLegH > 11.5 && setsNeeded < 3) setsNeeded = 3;
    setsNeeded = Math.min(3, setsNeeded);
  }
  const dutyPerSetH = setsNeeded > 0 ? Math.round((totalBlockDutyH / setsNeeded) * 10) / 10 : 0;
  const restRequiredH =
    setsNeeded > 0
      ? Math.max(12.0, Math.round((dutyPerSetH * 1.25 + (maxLegH > 7.5 ? 4.0 : 0)) * 10) / 10)
      : 0;
  const basePilots = tp.pilotsPerSet || 2;
  const pPer = basePilots + (maxLegH > 8.5 && basePilots < 3 ? 1 : 0);
  const cPer =
    tp.isFreighter || tp.cabinPerSet === 0
      ? 0
      : tp.cabinPerSet || Math.max(2, (tp.crewCount || 4) - 2);

  const sets: CrewSetPlan[] = [];
  for (let si = 0; si < setsNeeded; si++) {
    sets.push({ id: si + 1, dutyH: dutyPerSetH, restH: restRequiredH });
  }

  return {
    setsNeeded,
    reliefNeeded: setsNeeded > 1,
    dutyPerSetH,
    restRequiredH,
    maxFdpH: Math.round(maxFdpH * 10) / 10,
    totalFlightH: Math.round(totalFlightH * 10) / 10,
    totalTurnMin: Math.round(totalTurnH * 60),
    totalDutyH: Math.round(totalBlockDutyH * 10) / 10,
    avgTurnMin: sectors > 0 ? Math.round((totalTurnH * 60) / sectors) : tp.turnaroundMin || 40,
    sectors,
    pilotsNeeded: ac.ownership === 'wet' ? 0 : pPer * setsNeeded,
    cabinNeeded: ac.ownership === 'wet' ? 0 : cPer * setsNeeded,
    sets,
    legs,
  };
}

export function getCrewRequirements(
  state: GameState | null | undefined,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  aircraftMap: Record<string, AircraftTypeRef>
): CrewRequirements {
  const req: CrewRequirements = { regional: 0, narrow: 0, wide: 0, cabin: 0, shortage: 0 };
  if (!state) return req;
  const fleet = state.fleet || [];
  for (let i = 0; i < fleet.length; i++) {
    const ac = fleet[i];
    const tp = aircraftMap[ac.typeId];
    const cp = computeAircraftCrewPlan(ac, state, indexes, airports, aircraftMap);
    const pCat = getPilotCategory(tp);
    req[pCat] += cp.pilotsNeeded;
    req.cabin += cp.cabinNeeded;
  }
  if (state.crew) {
    req.shortage =
      Math.max(0, req.regional - (state.crew.pilots.regional || 0)) +
      Math.max(0, req.narrow - (state.crew.pilots.narrow || 0)) +
      Math.max(0, req.wide - (state.crew.pilots.wide || 0)) +
      Math.max(0, req.cabin - (state.crew.cabin || 0));
  }
  return req;
}

/**
 * Phase 2.6 commonality-adjusted reserve crew buffer recommendation.
 * Disciplined 1–2 family fleets require lower reserve crew ratios (8%–10%);
 * fragmented multi-family fleets require higher buffers (up to 22%).
 */
export function computeReserveCrewBuffer(
  state: GameState,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  aircraftMap: Record<string, AircraftTypeRef>
): { reserveCrewRatio: number; reservePilots: number; reserveCabin: number; recommendedTotalPilots: number; recommendedTotalCabin: number } {
  const req = getCrewRequirements(state, indexes, airports, aircraftMap);
  const commonality = computeFleetCommonality(state, aircraftMap);
  const totalPilots = req.regional + req.narrow + req.wide;
  const reservePilots = Math.ceil(totalPilots * commonality.reserveCrewRatio);
  const reserveCabin = Math.ceil(req.cabin * commonality.reserveCrewRatio);
  return {
    reserveCrewRatio: commonality.reserveCrewRatio,
    reservePilots,
    reserveCabin,
    recommendedTotalPilots: totalPilots + reservePilots,
    recommendedTotalCabin: req.cabin + reserveCabin,
  };
}
