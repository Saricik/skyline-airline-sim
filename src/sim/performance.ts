/**
 * Phase 2.1 Takeoff Performance, Payload-Range / Hot-and-High Physics,
 * Passenger-to-Freighter (P2F) Conversion Quotes & OEM Standing.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { sizeCategory } from './cabin';
import type {
  Aircraft,
  AircraftTypeRef,
  AirportRef,
  EngineSpecRef,
  GameState,
  OemStanding,
  P2FConversionQuote,
  TakeoffPerformanceResult,
} from './types';

/** Known high-elevation commercial airports (meters MSL) used when `airport.elevM` is absent. */
export const HOT_HIGH_ELEV_M: Record<string, number> = {
  LPB: 4061,
  CUZ: 3310,
  UIO: 2400,
  BOG: 2548,
  ADD: 2334,
  MEX: 2230,
  JNB: 1694,
  DEN: 1655,
  NBO: 1624,
  ABQ: 1632,
  GDL: 1529,
  SLC: 1288,
  KTM: 1338,
  PHX: 346,
  LAS: 665,
  MAD: 610,
  MUC: 453,
  ZRH: 432,
  GVA: 430,
  ESB: 953,
  ERZ: 1757,
  VAN: 1670,
  ASR: 1053,
  KWI: 63,
  DXB: 19,
  DOH: 4,
  RUH: 612,
  JED: 15,
  IST: 99,
  SAW: 95,
  LHR: 25,
  LCY: 6,
  CDG: 119,
  FRA: 111,
  JFK: 4,
};

/** Fallback P2F conversion map for legacy 50-aircraft IDs before `p2fTargetId` is populated. */
export const FALLBACK_P2F_MAP: Record<string, string> = {
  b738: 'b738f',
  a320: 'a320f',
  a321: 'a321f',
  b752: 'b752f',
  b763: 'b763f',
  a332: 'a330f',
  a333: 'a333f',
  b772lr: 'b777f',
  b748: 'b748f',
  atr72: 'atr72f',
  e190: 'e190f',
  e195: 'e195f',
  q400: 'q400pf',
  b733: 'b733sf',
  b734: 'b734sf',
  b77w: 'b777ersf',
};

const STEEP_APPROACH_AIRPORTS = new Set<string>(['LCY', 'INN', 'FLR', 'Sion', 'LUG']);

const AVG_PAX_WITH_BAG_KG = 98;
const FUEL_KG_PER_LITER = 0.804;

function estimateWeights(tp: AircraftTypeRef): {
  mtowKg: number;
  oewKg: number;
  maxFuelKg: number;
  maxPayloadKg: number;
} {
  if (tp.mtowKg && tp.oewKg && tp.maxFuelKg && tp.maxPayloadKg) {
    return {
      mtowKg: tp.mtowKg,
      oewKg: tp.oewKg,
      maxFuelKg: tp.maxFuelKg,
      maxPayloadKg: tp.maxPayloadKg,
    };
  }
  const sc = sizeCategory(tp);
  const seats = tp.isFreighter ? 0 : tp.maxSeats || 150;
  const maxPayloadKg = tp.isFreighter
    ? Math.round((tp.cargoTon || 25) * 1000)
    : Math.round(seats * AVG_PAX_WITH_BAG_KG + (tp.cargoTon || 3) * 1000);
  const maxFuelKg = Math.round(
    (tp.rangeKm * tp.fuelBurnPerKm * 1.15 + (tp.climbFuelL || 600) * 1.4) * FUEL_KG_PER_LITER
  );
  const oewKg = Math.round(
    sc === 'wide'
      ? Math.max(95000, seats * 370 + (tp.cargoTon || 14) * 1400)
      : sc === 'narrow'
        ? Math.max(36000, seats * 225 + (tp.cargoTon || 3.5) * 1000)
        : Math.max(11500, seats * 195 + (tp.cargoTon || 1.5) * 700)
  );
  const mtowKg = Math.max(oewKg + maxPayloadKg + Math.round(maxFuelKg * 0.45), oewKg + maxFuelKg);
  return { mtowKg, oewKg, maxFuelKg, maxPayloadKg };
}

/**
 * Compute takeoff performance, required runway length, density-altitude penalty,
 * and payload cap for a specific aircraft + engine + airport + sector distance.
 *
 * Short sectors require less fuel, allowing departures from slightly shorter
 * runways at lower takeoff weight. Hot-and-high airports (MEX, BOG, ADD, JNB,
 * DEN, LPB, UIO) reduce max takeoff payload unless higher-thrust engines are fitted.
 */
export function computeTakeoffPerformance(
  acType: AircraftTypeRef,
  engine: EngineSpecRef | null | undefined,
  airport: AirportRef,
  distKm: number,
  requestedPayloadKg?: number
): TakeoffPerformanceResult {
  const w = estimateWeights(acType);
  const elevM = airport.elevM ?? HOT_HIGH_ELEV_M[airport.code] ?? 0;
  // ISA+ hot-day density altitude bias for tropical/highland climates
  const isWarm =
    airport.climate === 'desert' ||
    airport.climate === 'trop' ||
    airport.climate === 'med' ||
    Math.abs(airport.lat) < 35;
  const densityAltM = Math.max(0, Math.round(elevM + (isWarm ? Math.min(480, elevM * 0.14 + 180) : elevM * 0.05)));

  const thrustMult = engine?.thrustMult ?? 1.0;
  const hotHighRating = engine?.hotHighRating ?? 1.0;
  const engPerf = Math.max(0.85, Math.min(1.22, thrustMult * 0.65 + hotHighRating * 0.35));

  // Trip fuel + climb + 15% reserve (minimum 45 min alternate)
  const tripFuelL = Math.max(0, distKm) * acType.fuelBurnPerKm + (acType.climbFuelL || 600);
  const reserveFuelL = Math.max(400, (acType.speedKmh * 0.75) * acType.fuelBurnPerKm);
  const tripFuelKg = Math.min(w.maxFuelKg, Math.round((tripFuelL * 1.06 + reserveFuelL) * FUEL_KG_PER_LITER));

  // Maximum payload allowed by MTOW after loading trip fuel
  const structuralMaxPayload = Math.max(0, Math.min(w.maxPayloadKg, w.mtowKg - w.oewKg - tripFuelKg));

  // Density-altitude climb-limit payload penalty on elevated airports (>800m DA)
  const daOverM = Math.max(0, densityAltM - 800);
  const daPenaltyFrac = Math.min(0.36, (daOverM / 1000) * 0.068 / engPerf);
  const mtowDaEffectiveKg = Math.round(w.mtowKg * (1 - daPenaltyFrac));

  const availRw = Math.max(300, airport.runwayM || 2000);
  const baseRw = Math.max(450, acType.minRunwayM || 1800);

  // Required runway scales with density altitude & thrust margin
  const daRwMult = 1 + (densityAltM / 300) * 0.024 / engPerf;
  const rwRatio = availRw / Math.max(1, baseRw * daRwMult);

  // Convert available runway ratio into allowable takeoff weight fraction (capped at 1.0)
  const maxTowByRunwayKg = Math.round(mtowDaEffectiveKg * Math.min(1.0, Math.pow(Math.max(0.45, rwRatio), 0.72)));
  const maxTakeoffPayloadKg = Math.max(
    0,
    Math.min(structuralMaxPayload, maxTowByRunwayKg - w.oewKg - tripFuelKg)
  );

  const reqPayload =
    requestedPayloadKg !== undefined && requestedPayloadKg >= 0
      ? Math.round(requestedPayloadKg)
      : w.maxPayloadKg;

  const towKg = Math.min(w.mtowKg, w.oewKg + tripFuelKg + reqPayload);
  const weightRatio = Math.max(0.55, Math.min(1.0, towKg / Math.max(1, w.mtowKg)));
  const requiredRunwayM = Math.round(baseRw * Math.pow(weightRatio, 1.32) * daRwMult);

  const payloadCapPct =
    w.maxPayloadKg > 0 ? Math.max(0, Math.min(100, Math.round((maxTakeoffPayloadKg / w.maxPayloadKg) * 100))) : 0;

  const paxWeightShare = acType.isFreighter
    ? 0
    : Math.max(0, Math.min(1, (acType.maxSeats * AVG_PAX_WITH_BAG_KG) / Math.max(1, w.maxPayloadKg)));
  const maxPaxCapped = acType.isFreighter
    ? 0
    : Math.max(
        0,
        Math.min(
          acType.maxSeats,
          Math.floor((maxTakeoffPayloadKg * Math.max(0.75, paxWeightShare + 0.15)) / AVG_PAX_WITH_BAG_KG)
        )
      );

  // Hard checks
  if (distKm > acType.rangeKm) {
    return {
      requiredRunwayM,
      availableRunwayM: availRw,
      airportElevM: elevM,
      densityAltM,
      mtowKg: w.mtowKg,
      oewKg: w.oewKg,
      tripFuelKg,
      requestedPayloadKg: reqPayload,
      maxTakeoffPayloadKg,
      payloadCapPct,
      maxPaxCapped,
      allowed: false,
      reason: 'rangeExceeded',
    };
  }

  if (STEEP_APPROACH_AIRPORTS.has(airport.code) && acType.category !== 'regional' && !acType.steepApproach && availRw < 1650) {
    return {
      requiredRunwayM,
      availableRunwayM: availRw,
      airportElevM: elevM,
      densityAltM,
      mtowKg: w.mtowKg,
      oewKg: w.oewKg,
      tripFuelKg,
      requestedPayloadKg: reqPayload,
      maxTakeoffPayloadKg,
      payloadCapPct,
      maxPaxCapped,
      allowed: false,
      reason: 'steepApproachRequired',
    };
  }

  // Allow departure off shorter runways if reduced payload still carries >= 40% payload
  const minOperationalPayload = Math.round(w.maxPayloadKg * 0.4);
  if (maxTakeoffPayloadKg < minOperationalPayload || availRw < baseRw * 0.72) {
    return {
      requiredRunwayM,
      availableRunwayM: availRw,
      airportElevM: elevM,
      densityAltM,
      mtowKg: w.mtowKg,
      oewKg: w.oewKg,
      tripFuelKg,
      requestedPayloadKg: reqPayload,
      maxTakeoffPayloadKg,
      payloadCapPct,
      maxPaxCapped,
      allowed: false,
      reason: daOverM > 400 && availRw >= baseRw ? 'hotHighLimited' : 'runwayTooShort',
    };
  }

  return {
    requiredRunwayM,
    availableRunwayM: availRw,
    airportElevM: elevM,
    densityAltM,
    mtowKg: w.mtowKg,
    oewKg: w.oewKg,
    tripFuelKg,
    requestedPayloadKg: reqPayload,
    maxTakeoffPayloadKg,
    payloadCapPct,
    maxPaxCapped,
    allowed: true,
    reason: payloadCapPct < 98 && daOverM > 300 ? 'hotHighLimited' : undefined,
  };
}

/**
 * Quote a 30-day Passenger-to-Freighter (P2F) MRO conversion for an owned passenger aircraft.
 */
export function getP2FConversionQuote(
  ac: Aircraft,
  acType: AircraftTypeRef | null | undefined
): P2FConversionQuote {
  if (!acType) {
    return {
      ok: false,
      reason: 'noConversionProgram',
      sourceTypeId: ac.typeId,
      targetTypeId: null,
      cost: 0,
      downtimeDays: 0,
    };
  }
  if (acType.isFreighter) {
    return {
      ok: false,
      reason: 'alreadyFreighter',
      sourceTypeId: ac.typeId,
      targetTypeId: null,
      cost: 0,
      downtimeDays: 0,
    };
  }
  if (ac.ownership !== 'owned') {
    return {
      ok: false,
      reason: 'notOwned',
      sourceTypeId: ac.typeId,
      targetTypeId: acType.p2fTargetId ?? FALLBACK_P2F_MAP[acType.id] ?? null,
      cost: 0,
      downtimeDays: 0,
    };
  }
  if (ac.p2fPending) {
    return {
      ok: false,
      reason: 'alreadyPending',
      sourceTypeId: ac.typeId,
      targetTypeId: ac.p2fPending.targetTypeId,
      cost: 0,
      downtimeDays: ac.p2fPending.daysLeft,
    };
  }

  const targetTypeId = acType.p2fTargetId ?? FALLBACK_P2F_MAP[acType.id] ?? null;
  if (!targetTypeId) {
    return {
      ok: false,
      reason: 'noConversionProgram',
      sourceTypeId: ac.typeId,
      targetTypeId: null,
      cost: 0,
      downtimeDays: 0,
    };
  }

  const sc = sizeCategory(acType);
  const baseCost = sc === 'wide' ? 14_500_000 : sc === 'narrow' ? 5_200_000 : 2_800_000;
  // Slightly lower fee for newer airframes requiring less structural fatigue repair
  const ageFactor = Math.max(0.9, Math.min(1.22, 0.92 + (ac.ageYears || 5) * 0.015));
  const cost = Math.round((baseCost * ageFactor) / 50000) * 50000;

  return {
    ok: true,
    sourceTypeId: ac.typeId,
    targetTypeId,
    cost,
    downtimeDays: 30,
  };
}

/**
 * Compute Manufacturer Standing & volume discounts (0%..12%), priority delivery slot bonuses,
 * and option rights based on fleet share and cumulative OEM orders.
 */
export function computeOemStanding(
  state: GameState,
  manufacturer: string,
  aircraftMap: Record<string, AircraftTypeRef>
): OemStanding {
  let fleetCount = 0;
  const fleet = state.fleet || [];
  for (let i = 0; i < fleet.length; i++) {
    const tp = aircraftMap[fleet[i].typeId];
    if (tp && tp.manufacturer === manufacturer) fleetCount += 1;
  }

  const pendingOrders = (state.aircraftOrders || []).reduce((acc, ord) => {
    const tp = aircraftMap[ord.typeId];
    return tp && tp.manufacturer === manufacturer ? acc + (ord.qty || 1) : acc;
  }, 0);

  const cumulativeOrders = (state.oemOrdersByMfr?.[manufacturer] || 0) + pendingOrders;
  const totalRelationship = fleetCount + cumulativeOrders * 0.6;

  // Volume discount: 0% baseline up to 12% for strategic/launch partners
  const volumeDiscountPct = Math.min(
    12,
    Math.floor(totalRelationship >= 2 ? Math.min(12, Math.sqrt(totalRelationship) * 2.1) : 0)
  );
  const priorityLeadDaysBonus = totalRelationship >= 25 ? 18 : totalRelationship >= 12 ? 10 : totalRelationship >= 5 ? 5 : 0;
  const optionRights = totalRelationship >= 20 ? 10 : totalRelationship >= 10 ? 5 : totalRelationship >= 4 ? 2 : 0;
  const tier: OemStanding['tier'] =
    totalRelationship >= 25
      ? 'launch_partner'
      : totalRelationship >= 12
        ? 'strategic'
        : totalRelationship >= 4
          ? 'preferred'
          : 'standard';

  return {
    manufacturer,
    fleetCount,
    cumulativeOrders,
    volumeDiscountPct,
    priorityLeadDaysBonus,
    optionRights,
    tier,
  };
}
