/**
 * Compiled flight schedule & zero-allocation Float32Array telemetry sampler.
 * Replaces per-frame trig & O(R) schedule rebuilds from legacy `getActiveFlights`.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { interpolateGreatCircle, slerpLatLon } from './geo';
import type { SimIndexes } from './indexes';
import { compileRotationLegs } from './rotations';
import { computeTurnaroundBreakdown, getRouteGateMode, getRouteGroundTier } from './turnaround';
import type {
  ActiveFlight,
  AircraftTypeRef,
  AirportRef,
  CompiledLeg,
  CompiledSchedule,
  FlightTelemetry,
  GameState,
  WaveId,
} from './types';

/**
 * Stride per active flight inside Float32Array:
 * [lon, lat, bearingDeg, progress, flightIndex, isCargo]
 */
export const FLIGHT_BUFFER_STRIDE = 6;

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

const WAVE_DEP_MIN: Record<WaveId, number> = {
  morning: 420,
  midday: 780,
  evening: 1080,
  night: 1380,
};

/** Compute true spherical initial compass bearing in degrees [0, 360). */
function sphericalBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const phi1 = lat1 * DEG;
  const phi2 = lat2 * DEG;
  const dLon = (lon2 - lon1) * DEG;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  const brg = Math.atan2(y, x) * RAD;
  return ((brg % 360) + 360) % 360;
}

/** Sample great-circle arc once at compile time into packed [lon, lat, bearingDeg, ...]. */
function sampleWaypoints(
  fromAp: AirportRef,
  toAp: AirportRef,
  distKm: number
): { waypoints: Float32Array; count: number } {
  const segments = Math.max(8, Math.min(48, Math.ceil(distKm / 300)));
  const count = segments + 1;
  const waypoints = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const t = i / segments;
    const p = slerpLatLon(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon, t);
    const eps = 0.008;
    const p1 = slerpLatLon(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon, Math.max(0, t - eps));
    const p2 = slerpLatLon(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon, Math.min(1, t + eps));
    const brg =
      Math.abs(p2.lat - p1.lat) < 1e-7 && Math.abs(p2.lon - p1.lon) < 1e-7
        ? 0
        : sphericalBearingDeg(p1.lat, p1.lon, p2.lat, p2.lon);
    const base = i * 3;
    waypoints[base] = ((p.lon + 540) % 360) - 180;
    waypoints[base + 1] = Math.max(-90, Math.min(90, p.lat));
    waypoints[base + 2] = brg;
  }

  return { waypoints, count };
}

function computeGate(fromCode: string, callsign: string): string {
  const gateNum = ((fromCode.charCodeAt(0) + callsign.charCodeAt(callsign.length - 1)) % 36) + 1;
  const gateLetter = String.fromCharCode(65 + (fromCode.charCodeAt(1) % 4));
  return `${gateLetter}${gateNum}`;
}

let scheduleVersionCounter = 1;

/**
 * Compile immutable flight schedule ONLY when routes, fleet, assignments,
 * cabins, or station gates change.
 */
export function compileSchedule(
  state: GameState,
  indexes: SimIndexes,
  airports: Record<string, AirportRef>,
  aircraftMap: Record<string, AircraftTypeRef>
): CompiledSchedule {
  const legs: CompiledLeg[] = [];
  const legsByAircraft = new Map<string, number[]>();
  const legIndexByFlightId = new Map<string, number>();

  // Cache sampled great-circle waypoint arrays by directed airport pair so shared routes reuse memory
  const waypointCache = new Map<string, { waypoints: Float32Array; count: number }>();

  const getCachedWaypoints = (fromAp: AirportRef, toAp: AirportRef, distKm: number) => {
    const key = `${fromAp.code}>${toAp.code}`;
    let cached = waypointCache.get(key);
    if (!cached) {
      cached = sampleWaypoints(fromAp, toAp, distKm);
      waypointCache.set(key, cached);
    }
    return cached;
  };

  const fleet = state.fleet || [];
  let acIdx = 0;

  for (let fi = 0; fi < fleet.length; fi++) {
    const ac = fleet[fi];
    if ((ac.groundedDays || 0) > 0) {
      acIdx += 1;
      continue;
    }
    const tp = aircraftMap[ac.typeId];
    if (!tp) {
      acIdx += 1;
      continue;
    }

    const activeAsgs = (ac.assignments || []).filter((a) => {
      if (a.freqPerDay <= 0) return false;
      const r = indexes.getRoute(a.routeId);
      return !!r && !!airports[r.from] && !!airports[r.to];
    });

    const activeRotations = (ac.rotations || []).filter((rot) => rot.legs.length >= 2 && rot.freqPerDay > 0);

    if (activeAsgs.length === 0 && activeRotations.length === 0) {
      acIdx += 1;
      continue;
    }

    const hasHalf =
      activeAsgs.some((a) => a.freqPerDay < 1) ||
      activeRotations.some((rot) => rot.freqPerDay < 1);
    const cycleLen = hasHalf ? 2880 : 1440;
    const seatsTotal = tp.isFreighter
      ? 0
      : (ac.cabin.eco || 0) + (ac.cabin.premEco || 0) + (ac.cabin.biz || 0) + (ac.cabin.first || 0);
    let cursorMin: number | null = null;
    const acLegs: number[] = [];

    for (let assignIdx = 0; assignIdx < activeAsgs.length; assignIdx++) {
      const asg = activeAsgs[assignIdx];
      const r = indexes.getRoute(asg.routeId);
      if (!r) continue;
      const fromAp = airports[r.from];
      const toAp = airports[r.to];
      if (!fromAp || !toAp) continue;

      const legMin = (r.distKm / tp.speedKmh + 0.42) * 60;
      const gh = getRouteGroundTier(state, r);
      const gm = getRouteGateMode(state, indexes, airports, r);
      const taMin = computeTurnaroundBreakdown(tp, ac.cabin, r.distKm, gh, gm).totalMin;
      const baseOff =
        typeof asg.depHour === 'number' && Number.isFinite(asg.depHour)
          ? (((asg.depHour * 60) % cycleLen) + cycleLen) % cycleLen
          : WAVE_DEP_MIN[asg.wave] ?? 420;
      if (cursorMin === null) {
        cursorMin =
          typeof asg.depHour === 'number' && Number.isFinite(asg.depHour)
            ? baseOff
            : (baseOff + ((acIdx * 29) % 90)) % cycleLen;
      }
      const blockMin = 2 * (legMin + taMin);
      const trips = hasHalf
        ? asg.freqPerDay < 1
          ? 1
          : Math.max(1, Math.round(asg.freqPerDay * 2))
        : Math.max(1, Math.round(asg.freqPerDay));

      const explicitHours =
        Array.isArray(asg.departureHours) && asg.departureHours.length > 0
          ? asg.departureHours
              .filter((h) => typeof h === 'number' && Number.isFinite(h))
              .map((h) => (((h % 24) + 24) % 24))
          : null;

      const outWp = getCachedWaypoints(fromAp, toAp, r.distKm);
      const retWp = getCachedWaypoints(toAp, fromAp, r.distKm);

      for (let k = 0; k < trips; k++) {
        let oStart: number;
        if (explicitHours && explicitHours.length > 0) {
          const hVal = explicitHours[k % explicitHours.length];
          const dayShift = hasHalf ? Math.floor(k / explicitHours.length) * 1440 : 0;
          oStart = (((hVal * 60 + dayShift) % cycleLen) + cycleLen) % cycleLen;
        } else if (typeof asg.depHour === 'number' && Number.isFinite(asg.depHour)) {
          const hVal = (((asg.depHour % 24) + 24) % 24);
          const dayShift = hasHalf ? k * 1440 : 0;
          oStart = (((hVal * 60 + (hasHalf ? 0 : k * blockMin) + dayShift) % cycleLen) + cycleLen) % cycleLen;
        } else {
          oStart = (((cursorMin ?? baseOff) % cycleLen) + cycleLen) % cycleLen;
        }
        oStart = Math.round(oStart * 1000) / 1000;
        const rStart = Math.round(((((oStart + legMin + taMin) % cycleLen) + cycleLen) % cycleLen) * 1000) / 1000;

        const outCs = `${state.airline.iata}${100 + ((acIdx * 17 + assignIdx * 5 + k * 2) % 860)}`;
        const retCs = `${state.airline.iata}${101 + ((acIdx * 17 + assignIdx * 5 + k * 2) % 860)}`;

        const outFlightId = `${ac.id}_${r.id}_o${k}`;
        const outIdx = legs.length;
        legs.push({
          legIndex: outIdx,
          flightId: outFlightId,
          acId: ac.id,
          acIndex: acIdx,
          routeId: r.id,
          callsign: outCs,
          reg: ac.reg,
          typeId: ac.typeId,
          typeName: tp.name,
          from: r.from,
          to: r.to,
          isReturn: false,
          isFreighter: !!tp.isFreighter,
          cargoTon: tp.cargoTon || 0,
          seatsTotal,
          cruiseAltFt: tp.cruiseAltFt || 37000,
          speedKmh: tp.speedKmh,
          distKm: Math.round(r.distKm),
          wave: asg.wave,
          startMin: oStart,
          legMin,
          cycleLen,
          gate: computeGate(r.from, outCs),
          waypoints: outWp.waypoints,
          waypointCount: outWp.count,
        });
        acLegs.push(outIdx);
        legIndexByFlightId.set(outFlightId, outIdx);

        const retFlightId = `${ac.id}_${r.id}_r${k}`;
        const retIdx = legs.length;
        legs.push({
          legIndex: retIdx,
          flightId: retFlightId,
          acId: ac.id,
          acIndex: acIdx,
          routeId: r.id,
          callsign: retCs,
          reg: ac.reg,
          typeId: ac.typeId,
          typeName: tp.name,
          from: r.to,
          to: r.from,
          isReturn: true,
          isFreighter: !!tp.isFreighter,
          cargoTon: tp.cargoTon || 0,
          seatsTotal,
          cruiseAltFt: tp.cruiseAltFt || 37000,
          speedKmh: tp.speedKmh,
          distKm: Math.round(r.distKm),
          wave: asg.wave,
          startMin: rStart,
          legMin,
          cycleLen,
          gate: computeGate(r.to, retCs),
          waypoints: retWp.waypoints,
          waypointCount: retWp.count,
        });
        acLegs.push(retIdx);
        legIndexByFlightId.set(retFlightId, retIdx);

        cursorMin = oStart + blockMin;
      }
    }

    // Compile multi-leg closed rotations (Triangle / Tag-On / W-Pattern)
    for (let rotIdx = 0; rotIdx < activeRotations.length; rotIdx++) {
      const rot = activeRotations[rotIdx];
      const baseOff = WAVE_DEP_MIN[rot.wave] ?? 420;
      const startMin = cursorMin !== null ? cursorMin : (baseOff + ((acIdx * 29) % 90)) % cycleLen;
      const rotGroundTier = state.groundHandling?.[rot.homeBase] || 'standard';
      const rotGateMode = state.stationGates?.[rot.homeBase] || 'contact';
      const compiledRotLegs = compileRotationLegs(
        rot,
        tp,
        ac.cabin,
        startMin,
        airports,
        rotGroundTier,
        rotGateMode
      );
      for (let li = 0; li < compiledRotLegs.length; li++) {
        const crl = compiledRotLegs[li];
        const fromAp = airports[crl.from];
        const toAp = airports[crl.to];
        if (!fromAp || !toAp) continue;
        const wp = getCachedWaypoints(fromAp, toAp, crl.distKm);
        const cs = `${state.airline.iata}${500 + ((acIdx * 13 + rotIdx * 7 + li) % 460)}`;
        const flightId = `${ac.id}_${rot.id}_l${li}`;
        const legIdx = legs.length;
        legs.push({
          legIndex: legIdx,
          flightId,
          acId: ac.id,
          acIndex: acIdx,
          routeId: crl.routeId,
          callsign: cs,
          reg: ac.reg,
          typeId: ac.typeId,
          typeName: tp.name,
          from: crl.from,
          to: crl.to,
          isReturn: li === compiledRotLegs.length - 1,
          isFreighter: !!tp.isFreighter,
          cargoTon: tp.cargoTon || 0,
          seatsTotal,
          cruiseAltFt: tp.cruiseAltFt || 37000,
          speedKmh: tp.speedKmh,
          distKm: Math.round(crl.distKm),
          wave: rot.wave,
          startMin: crl.startMin,
          legMin: crl.legMin,
          cycleLen: crl.cycleLen,
          gate: computeGate(crl.from, cs),
          waypoints: wp.waypoints,
          waypointCount: wp.count,
        });
        acLegs.push(legIdx);
        legIndexByFlightId.set(flightId, legIdx);
        cursorMin = crl.startMin + crl.legMin + crl.taMin;
      }
    }

    if (acLegs.length > 0) {
      legsByAircraft.set(ac.id, acLegs);
    }
    acIdx += 1;
  }

  return {
    version: scheduleVersionCounter++,
    compiledAtDay: state.clock.day,
    legs,
    legCount: legs.length,
    bufferCapacity: Math.max(1, legs.length) * FLIGHT_BUFFER_STRIDE,
    legsByAircraft,
    legIndexByFlightId,
  };
}

/**
 * Sample all active flights at `minuteOfDay` directly into a pre-allocated Float32Array.
 * Layout per flight (stride = 6):
 *   [lon, lat, bearingDeg, progress, flightIndex, isCargo]
 *
 * ZERO per-frame heap allocations. ZERO trigonometric calls.
 * Returns the number of airborne flights written.
 */
export function sampleActiveFlightsBuffer(
  compiled: CompiledSchedule,
  minuteOfDay: number,
  outBuffer: Float32Array,
  day = 1
): number {
  const legs = compiled.legs;
  const nLegs = legs.length;
  const maxSlots = Math.floor(outBuffer.length / FLIGHT_BUFFER_STRIDE);
  if (nLegs === 0 || maxSlots === 0) return 0;

  const now1440 = ((minuteOfDay % 1440) + 1440) % 1440;
  const now2880 = (((day * 1440 + minuteOfDay) % 2880) + 2880) % 2880;

  let written = 0;
  let lastEmittedAcIdx = -1;

  for (let i = 0; i < nLegs; i++) {
    const leg = legs[i];
    // Legs are emitted contiguously per aircraft; skip if this aircraft is already airborne
    if (leg.acIndex === lastEmittedAcIdx) continue;

    const cycleLen = leg.cycleLen;
    const nowCycle = cycleLen === 2880 ? now2880 : now1440;
    const elapsed = (nowCycle - leg.startMin + cycleLen) % cycleLen;

    if (elapsed >= 0 && elapsed <= leg.legMin) {
      if (written >= maxSlots) break;
      const pRaw = leg.legMin > 0 ? elapsed / leg.legMin : 0;
      const p = pRaw < 0 ? 0 : pRaw > 1 ? 1 : pRaw;

      const wp = leg.waypoints;
      const wpMaxIdx = leg.waypointCount - 1;
      const fIdx = p * wpMaxIdx;
      const i0 = Math.floor(fIdx);
      const i1 = i0 < wpMaxIdx ? i0 + 1 : wpMaxIdx;
      const frac = fIdx - i0;

      const b0 = i0 * 3;
      const b1 = i1 * 3;

      const lon0 = wp[b0];
      const lon1 = wp[b1];
      let dLon = lon1 - lon0;
      if (dLon > 180) dLon -= 360;
      else if (dLon < -180) dLon += 360;
      let lon = lon0 + dLon * frac;
      if (lon > 180) lon -= 360;
      else if (lon < -180) lon += 360;

      const lat0 = wp[b0 + 1];
      const lat1 = wp[b1 + 1];
      const lat = lat0 + (lat1 - lat0) * frac;

      const brg0 = wp[b0 + 2];
      const brg1 = wp[b1 + 2];
      let dBrg = brg1 - brg0;
      if (dBrg > 180) dBrg -= 360;
      else if (dBrg < -180) dBrg += 360;
      let brg = (brg0 + dBrg * frac) % 360;
      if (brg < 0) brg += 360;

      const offset = written * FLIGHT_BUFFER_STRIDE;
      outBuffer[offset] = lon;
      outBuffer[offset + 1] = lat < -90 ? -90 : lat > 90 ? 90 : lat;
      outBuffer[offset + 2] = brg;
      outBuffer[offset + 3] = p;
      outBuffer[offset + 4] = leg.legIndex;
      outBuffer[offset + 5] = leg.isFreighter ? 1 : 0;

      written += 1;
      lastEmittedAcIdx = leg.acIndex;
    }
  }

  return written;
}

/**
 * Build rich telemetry object for a single hovered or tracked flight leg.
 * Never call inside a 60 Hz loop for every airborne flight.
 */
export function buildFlightTelemetry(
  compiled: CompiledSchedule,
  legIdx: number,
  minuteOfDay: number,
  state: GameState,
  airports?: Record<string, AirportRef>,
  day?: number
): FlightTelemetry | null {
  const leg = compiled.legs[legIdx];
  if (!leg) return null;

  const effDay = day ?? state.clock.day;
  const cycleLen = leg.cycleLen;
  const nowCycle =
    cycleLen === 2880
      ? (((effDay * 1440 + minuteOfDay) % 2880) + 2880) % 2880
      : ((minuteOfDay % 1440) + 1440) % 1440;
  const elapsed = (nowCycle - leg.startMin + cycleLen) % cycleLen;
  const p = Math.max(0, Math.min(1, leg.legMin > 0 ? elapsed / leg.legMin : 0));

  // Position from pre-sampled waypoints or high-precision great-circle if airports provided
  let lat: number;
  let lon: number;
  let bearingDeg: number;
  let bearingRad: number;

  if (airports && airports[leg.from] && airports[leg.to]) {
    const a = airports[leg.from];
    const b = airports[leg.to];
    const pos = interpolateGreatCircle(a.lat, a.lon, b.lat, b.lon, p);
    lat = pos.lat;
    lon = pos.lon;
    bearingRad = pos.bearingRad;
    const eps = 0.008;
    const p1 = slerpLatLon(a.lat, a.lon, b.lat, b.lon, Math.max(0, p - eps));
    const p2 = slerpLatLon(a.lat, a.lon, b.lat, b.lon, Math.min(1, p + eps));
    bearingDeg = sphericalBearingDeg(p1.lat, p1.lon, p2.lat, p2.lon);
  } else {
    const wp = leg.waypoints;
    const wpMaxIdx = leg.waypointCount - 1;
    const fIdx = p * wpMaxIdx;
    const i0 = Math.floor(fIdx);
    const i1 = i0 < wpMaxIdx ? i0 + 1 : wpMaxIdx;
    const frac = fIdx - i0;
    const b0 = i0 * 3;
    const b1 = i1 * 3;
    const lon0 = wp[b0];
    let dLon = wp[b1] - lon0;
    if (dLon > 180) dLon -= 360;
    else if (dLon < -180) dLon += 360;
    lon = ((lon0 + dLon * frac + 540) % 360) - 180;
    lat = wp[b0 + 1] + (wp[b1 + 1] - wp[b0 + 1]) * frac;
    const brg0 = wp[b0 + 2];
    let dBrg = wp[b1 + 2] - brg0;
    if (dBrg > 180) dBrg -= 360;
    else if (dBrg < -180) dBrg += 360;
    bearingDeg = (((brg0 + dBrg * frac) % 360) + 360) % 360;
    bearingRad = ((bearingDeg - 90) * Math.PI) / 180;
  }

  let altFt: number;
  let spdKmh: number;
  let statusKey: ActiveFlight['statusKey'];
  if (p < 0.14) {
    altFt = Math.round(leg.cruiseAltFt * (p / 0.14));
    spdKmh = Math.round(leg.speedKmh * (0.48 + 0.52 * (p / 0.14)));
    statusKey = 'stClimbing';
  } else if (p > 0.86) {
    const dp = (1 - p) / 0.14;
    altFt = Math.round(leg.cruiseAltFt * dp);
    spdKmh = Math.round(leg.speedKmh * (0.45 + 0.55 * dp));
    statusKey = 'stDescending';
  } else {
    altFt = leg.cruiseAltFt;
    spdKmh = Math.round(leg.speedKmh * (0.98 + (Math.sin(p * 18) + 1) * 0.02));
    statusKey = 'stCruising';
  }

  const route = state.routes.find((r) => r.id === leg.routeId);
  const ac = state.fleet.find((a) => a.id === leg.acId);
  const lf = route?.lastDayStats?.loadFactor || 0;
  const pax = leg.isFreighter ? 0 : Math.round((leg.seatsTotal * lf) / 100);
  const cargoOnboardTon = leg.isFreighter
    ? Math.round(leg.cargoTon * ((lf || 72) / 100) * 10) / 10
    : 0;

  return {
    id: leg.flightId,
    callsign: leg.callsign,
    reg: leg.reg,
    typeId: leg.typeId,
    typeName: leg.typeName,
    isFreighter: leg.isFreighter,
    cargoTon: leg.cargoTon,
    cargoOnboardTon,
    from: leg.from,
    to: leg.to,
    routeId: leg.routeId,
    lat,
    lon,
    bearingRad,
    bearingDeg,
    progress: Math.round(p * 100),
    altitudeFt: Math.max(1200, altFt),
    speedKmh: spdKmh,
    speedKt: Math.round(spdKmh * 0.539957),
    etaMin: Math.max(1, Math.round(leg.legMin * (1 - p))),
    paxOnboard: pax,
    seatsTotal: leg.seatsTotal,
    lf,
    gate: leg.gate,
    statusKey,
    distKm: leg.distKm,
    delayMin: ac?.lastDelayMin || 0,
  };
}
