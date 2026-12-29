/**
 * Verbatim port of SkyLine cabin physics, templates, evaluation, and refit calculations.
 * Includes Phase 1.2 refit `groundedDays` (2–5 days scaled by seat/galley/lav/equipment delta).
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type {
  AircraftTypeRef,
  CabinBaggage,
  CabinCatering,
  CabinConfig,
  CabinEvalResult,
  CabinIfe,
  CabinPitch,
  CabinPower,
  CabinWifi,
  DistanceTier,
  PilotCategory,
} from './types';

export const CABIN_OPTS = {
  pitch: ['tight', 'standard', 'spacious'] as readonly CabinPitch[],
  wifi: ['none', 'messaging', 'highspeed'] as readonly CabinWifi[],
  ife: ['none', 'byod', 'hd'] as readonly CabinIfe[],
  power: ['none', 'usb', 'ac_usb'] as readonly CabinPower[],
  catering: ['bob', 'snack', 'hotmeal'] as readonly CabinCatering[],
  baggage: ['basic', 'standard', 'flex'] as readonly CabinBaggage[],
};

export function sizeCategory(tp: AircraftTypeRef | null | undefined): PilotCategory {
  if (!tp) return 'narrow';
  if (tp.isFreighter || tp.category === 'cargo') {
    return tp.id === 'b738f' || (tp.cargoTon || 0) < 40 ? 'narrow' : 'wide';
  }
  return tp.category === 'wide' ? 'wide' : tp.category === 'regional' ? 'regional' : 'narrow';
}

export function effectiveCabinUnits(
  type: AircraftTypeRef | null | undefined,
  pitch: CabinPitch | string | undefined
): number {
  if (type && type.isFreighter) return 0;
  const base = type ? type.cabinUnits : 180;
  if (pitch === 'tight') return Math.round(base * 1.06 * 10) / 10;
  if (pitch === 'spacious') return Math.round(base * 0.93 * 10) / 10;
  return base;
}

export function lavatoryUnitsDelta(
  c: Partial<CabinConfig> | null | undefined,
  type: AircraftTypeRef | null | undefined
): number {
  if (!type || type.isFreighter) return 0;
  const defLavs = type.defaultLavs || 2;
  const rawLav = c?.lavatories;
  const lav =
    rawLav !== undefined && rawLav !== null && !Number.isNaN(rawLav)
      ? Math.floor(rawLav)
      : defLavs;
  return Math.round((lav - defLavs) * 1.8 * 10) / 10;
}

export const PREM_ECO_UNITS = 1.35;
export const EURO_BIZ_UNITS = 1.5;

export function cabinUsedUnits(
  c: Partial<CabinConfig>,
  type: AircraftTypeRef | null | undefined
): number {
  if (type && type.isFreighter) return 0;
  const bizW = c.euroBiz ? EURO_BIZ_UNITS : 2.2;
  const base =
    (c.eco || 0) +
    (c.premEco || 0) * PREM_ECO_UNITS +
    (c.biz || 0) * bizW +
    (c.first || 0) * 4.0;
  const lavD = type ? lavatoryUnitsDelta(c, type) : 0;
  return Math.max(0, Math.round((base + lavD) * 10) / 10);
}

export function normalizeCabin(
  cab: Partial<CabinConfig> | null | undefined,
  type: AircraftTypeRef | null | undefined
): CabinConfig {
  if (type && type.isFreighter) {
    return {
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
      templateName: 'cargo',
    };
  }
  const c = cab || {};
  const pitch: CabinPitch =
    c.pitch && CABIN_OPTS.pitch.includes(c.pitch as CabinPitch) ? (c.pitch as CabinPitch) : 'standard';
  const wifi: CabinWifi =
    c.wifi && CABIN_OPTS.wifi.includes(c.wifi as CabinWifi) ? (c.wifi as CabinWifi) : 'messaging';
  const ife: CabinIfe =
    c.ife && CABIN_OPTS.ife.includes(c.ife as CabinIfe) ? (c.ife as CabinIfe) : 'byod';
  const power: CabinPower =
    c.power && CABIN_OPTS.power.includes(c.power as CabinPower) ? (c.power as CabinPower) : 'usb';
  const catering: CabinCatering =
    c.catering && CABIN_OPTS.catering.includes(c.catering as CabinCatering)
      ? (c.catering as CabinCatering)
      : 'snack';
  const baggage: CabinBaggage =
    c.baggage && CABIN_OPTS.baggage.includes(c.baggage as CabinBaggage)
      ? (c.baggage as CabinBaggage)
      : 'standard';

  const defLavs = (type && type.defaultLavs) || 2;
  const lavatories =
    c.lavatories !== undefined && c.lavatories !== null && !Number.isNaN(c.lavatories)
      ? Math.max(1, Math.min(14, Math.floor(c.lavatories)))
      : defLavs;

  let eco = Math.max(0, Math.floor(c.eco || 0));
  let premEco = Math.max(0, Math.floor(c.premEco || 0));
  let biz = Math.max(0, Math.floor(c.biz || 0));
  let first = Math.max(0, Math.floor(c.first || 0));
  const euroBiz = !!c.euroBiz && (!type || type.category !== 'wide');
  const bizW = euroBiz ? EURO_BIZ_UNITS : 2.2;

  if (type) {
    const cap = effectiveCabinUnits(type, pitch);
    const lavD = lavatoryUnitsDelta({ lavatories }, type);
    const used = () => eco + premEco * PREM_ECO_UNITS + biz * bizW + first * 4.0 + lavD;
    while (used() > cap + 0.05 && eco > 0) eco -= 1;
    while (used() > cap + 0.05 && premEco > 0) premEco -= 1;
    while (used() > cap + 0.05 && biz > 0) biz -= 1;
    while (used() > cap + 0.05 && first > 0) first -= 1;
  }

  if ((!type || !type.isFreighter) && eco + premEco + biz + first === 0) eco = 1;

  const comfort =
    pitch === 'spacious' || catering === 'hotmeal' || first > 0
      ? 'premium'
      : pitch === 'tight' && catering === 'bob'
        ? 'lcc'
        : c.comfort || 'std';

  const result: CabinConfig = {
    eco,
    biz,
    first,
    lavatories,
    comfort,
    pitch,
    wifi,
    ife,
    power,
    catering,
    baggage,
    templateName: c.templateName || '',
  };
  if (premEco > 0) result.premEco = premEco;
  if (euroBiz) result.euroBiz = true;
  return result;
}

export function getDistanceTier(distKm: number | undefined): DistanceTier {
  const d = distKm || 0;
  if (d < 1500) return 'short';
  if (d <= 4500) return 'medium';
  return 'long';
}

export function distanceTemplate(type: AircraftTypeRef, tier: DistanceTier): CabinConfig {
  if (type.isFreighter) return normalizeCabin({}, type);
  const defLavs = type.defaultLavs || 2;
  if (tier === 'short') {
    const uS = effectiveCabinUnits(type, 'tight');
    const bS =
      type.category === 'regional'
        ? 0
        : type.category === 'narrow'
          ? Math.max(4, Math.round((uS * 0.05) / 2.2))
          : Math.max(10, Math.round((uS * 0.08) / 2.2));
    return normalizeCabin(
      {
        eco: Math.max(0, Math.floor(uS - bS * 2.2)),
        biz: bS,
        first: 0,
        lavatories: defLavs,
        pitch: 'tight',
        wifi: 'messaging',
        ife: 'none',
        power: 'usb',
        catering: 'bob',
        baggage: 'basic',
        comfort: 'lcc',
        templateName: 'short',
      },
      type
    );
  }
  if (tier === 'long') {
    const uL = effectiveCabinUnits(type, 'spacious');
    const fL = type.category === 'wide' ? Math.max(6, Math.round((uL * 0.1) / 4.0)) : 0;
    const bL =
      type.category === 'wide'
        ? Math.max(24, Math.round((uL * 0.3) / 2.2))
        : Math.max(10, Math.round((uL * 0.24) / 2.2));
    return normalizeCabin(
      {
        eco: Math.max(0, Math.floor(uL - fL * 4.0 - bL * 2.2)),
        biz: bL,
        first: fL,
        lavatories: defLavs,
        pitch: 'spacious',
        wifi: 'highspeed',
        ife: 'hd',
        power: 'ac_usb',
        catering: 'hotmeal',
        baggage: 'flex',
        comfort: 'premium',
        templateName: 'long',
      },
      type
    );
  }
  // medium (default balanced hybrid)
  const uM = effectiveCabinUnits(type, 'standard');
  const fM = type.category === 'wide' ? Math.max(4, Math.round((uM * 0.06) / 4.0)) : 0;
  const bM =
    type.category === 'regional'
      ? Math.max(2, Math.round((uM * 0.08) / 2.2))
      : type.category === 'narrow'
        ? Math.max(8, Math.round((uM * 0.14) / 2.2))
        : Math.max(18, Math.round((uM * 0.22) / 2.2));
  return normalizeCabin(
    {
      eco: Math.max(0, Math.floor(uM - fM * 4.0 - bM * 2.2)),
      biz: bM,
      first: fM,
      lavatories: defLavs,
      pitch: 'standard',
      wifi: 'highspeed',
      ife: type.category === 'wide' ? 'hd' : 'byod',
      power: 'ac_usb',
      catering: 'snack',
      baggage: 'standard',
      comfort: 'std',
      templateName: 'medium',
    },
    type
  );
}

export function cabinPreset(type: AircraftTypeRef, presetId: string): CabinConfig {
  if (type.isFreighter) return normalizeCabin({}, type);
  if (presetId === 'short' || presetId === 'eco') return distanceTemplate(type, 'short');
  if (presetId === 'long' || presetId === 'biz') return distanceTemplate(type, 'long');
  return distanceTemplate(type, 'medium');
}

export function evaluateCabinSpec(
  type: AircraftTypeRef,
  rawCab: Partial<CabinConfig> | null | undefined,
  distKm?: number
): CabinEvalResult {
  const c = normalizeCabin(rawCab, type);
  if (type.isFreighter) {
    return {
      cabin: c,
      comfortScore: 60,
      comfortMult: 1.0,
      bizBonus: 0,
      tourBonus: 0,
      fuelWeightMult: 1.0,
      turnaroundDeltaMin: 0,
      dailyAmenityCost: 0,
      caterCostPerPax: 0,
      ancillaryPerPax: 0,
      paxPerLav: 0,
      lavCrowded: false,
    };
  }
  const d = distKm || 1500;
  const longF = Math.min(1.3, Math.max(0.4, d / 3500));
  const sizeM = type.category === 'wide' ? 1.6 : type.category === 'narrow' ? 1.0 : 0.72;
  let score = 50;

  // Pitch
  if (c.pitch === 'tight') score -= 11 * longF;
  else if (c.pitch === 'spacious') score += 12 * longF;

  // Wi-Fi
  let wifiW = 0;
  let wifiCost = 0;
  let wifiAnc = 0;
  if (c.wifi === 'messaging') {
    score += 4;
    wifiW = 0.004;
    wifiCost = 180 * sizeM;
    wifiAnc = 1.5;
  } else if (c.wifi === 'highspeed') {
    score += 10 * (0.7 + longF * 0.4);
    wifiW = 0.011;
    wifiCost = 520 * sizeM;
    wifiAnc = 4.8;
  }

  // IFE
  let ifeW = 0;
  let ifeCost = 0;
  let ifeAnc = 0;
  if (c.ife === 'byod') {
    score += 4;
    ifeW = 0.003;
    ifeCost = 120 * sizeM;
    ifeAnc = 0.8;
  } else if (c.ife === 'hd') {
    score += 11 * (0.65 + longF * 0.5);
    ifeW = 0.019;
    ifeCost = 480 * sizeM;
    ifeAnc = 1.4;
  }

  // Power
  let pwrW = 0;
  let pwrCost = 0;
  if (c.power === 'usb') {
    score += 4;
    pwrW = 0.003;
    pwrCost = 90 * sizeM;
  } else if (c.power === 'ac_usb') {
    score += 8 * (0.7 + longF * 0.35);
    pwrW = 0.008;
    pwrCost = 220 * sizeM;
  }

  // Catering
  let catCost = 0.5;
  let catAnc = 0;
  if (c.catering === 'bob') {
    score -= 3 * longF;
    catCost = 0.8;
    catAnc = 6.5;
  } else if (c.catering === 'snack') {
    score += 5;
    catCost = 5.5;
    catAnc = 1.2;
  } else if (c.catering === 'hotmeal') {
    score += 12 * (0.6 + longF * 0.55);
    catCost = 15.0;
    catAnc = 0;
  }

  // Baggage & boarding
  let turnDelta = 0;
  let bagAnc = 0;
  let bagCost = 0;
  if (c.baggage === 'basic') {
    score -= 4;
    turnDelta = -4;
    bagAnc = 10.5;
    bagCost = 60 * sizeM;
  } else if (c.baggage === 'standard') {
    score += 3;
    turnDelta = 1;
    bagAnc = 3.5;
    bagCost = 140 * sizeM;
  } else if (c.baggage === 'flex') {
    score += 8;
    turnDelta = 6;
    bagAnc = 0;
    bagCost = 280 * sizeM;
  }

  if (c.pitch === 'tight') turnDelta += 2;
  else if (c.pitch === 'spacious') turnDelta -= 1;

  // Cabin Lavatory Balance
  const totalSeats = (c.eco || 0) + (c.biz || 0) + (c.first || 0);
  const lavs = Math.max(1, c.lavatories || type.defaultLavs || 2);
  const paxPerLav = Math.round((totalSeats / lavs) * 10) / 10;
  const lavCrowded = paxPerLav > 58 && d > 2000;
  if (lavCrowded) {
    const lavPen = Math.min(14, Math.max(6, Math.round(6 + (paxPerLav - 58) * 0.25)));
    score -= lavPen;
    turnDelta += 4;
  }

  score = Math.max(28, Math.min(100, Math.round(score)));
  const comfortMult = Math.round((0.76 + (score / 100) * 0.48) * 100) / 100;
  const fuelWeightMult =
    Math.round((1.0 + wifiW + ifeW + pwrW + (c.pitch === 'spacious' ? 0.012 : 0)) * 1000) / 1000;

  const bizBonus =
    Math.round(
      ((c.wifi === 'highspeed' ? 0.22 : c.wifi === 'messaging' ? 0.06 : -0.1) +
        (c.power === 'ac_usb' ? 0.16 : c.power === 'usb' ? 0.06 : -0.06) +
        (c.pitch === 'spacious' ? 0.2 : c.pitch === 'tight' ? -0.18 : 0) +
        (c.catering === 'hotmeal' ? 0.18 : c.catering === 'bob' ? -0.12 : 0) +
        (c.ife === 'hd' ? 0.16 : 0) +
        (c.baggage === 'flex' ? 0.12 : 0) +
        (lavCrowded ? -0.08 : 0)) *
        100
    ) / 100;

  const tourBonus =
    Math.round(
      ((c.baggage === 'basic' ? 0.04 : c.baggage === 'standard' ? 0.08 : 0.14) +
        (c.ife === 'hd' ? 0.12 : c.ife === 'byod' ? 0.05 : -0.03) +
        (c.wifi !== 'none' ? 0.06 : 0) +
        (c.catering === 'snack' ? 0.05 : c.catering === 'hotmeal' ? 0.09 : -0.04) +
        (lavCrowded ? -0.05 : 0)) *
        100
    ) / 100;

  return {
    cabin: c,
    comfortScore: score,
    comfortMult,
    bizBonus,
    tourBonus,
    fuelWeightMult,
    turnaroundDeltaMin: turnDelta,
    dailyAmenityCost: Math.round(wifiCost + ifeCost + pwrCost + bagCost),
    caterCostPerPax: catCost,
    ancillaryPerPax: Math.round((wifiAnc + ifeAnc + catAnc + bagAnc) * 10) / 10,
    paxPerLav,
    lavCrowded,
  };
}

export function computeRefitCost(
  type: AircraftTypeRef | null | undefined,
  oldCab: Partial<CabinConfig> | null | undefined,
  newCab: Partial<CabinConfig> | null | undefined
): number {
  if (!type || type.isFreighter || !oldCab || !newCab) return 0;
  const seatDelta =
    Math.abs((newCab.eco || 0) - (oldCab.eco || 0)) * 950 +
    Math.abs((newCab.biz || 0) - (oldCab.biz || 0)) * 4200 +
    Math.abs((newCab.first || 0) - (oldCab.first || 0)) * 9500;
  let eq = 0;
  const defLavs = type.defaultLavs || 2;
  const oldLav = oldCab.lavatories !== undefined ? oldCab.lavatories : defLavs;
  const newLav = newCab.lavatories !== undefined ? newCab.lavatories : defLavs;
  if (newLav !== oldLav) eq += Math.abs(newLav - oldLav) * 35000;
  if (newCab.pitch !== oldCab.pitch) eq += type.category === 'wide' ? 95000 : 42000;
  if (newCab.wifi !== oldCab.wifi && newCab.wifi !== 'none') {
    eq += newCab.wifi === 'highspeed' ? (type.category === 'wide' ? 160000 : 85000) : 28000;
  }
  if (newCab.ife !== oldCab.ife && newCab.ife !== 'none') {
    eq += newCab.ife === 'hd' ? (type.category === 'wide' ? 180000 : 92000) : 24000;
  }
  if (newCab.power !== oldCab.power && newCab.power !== 'none') {
    eq += newCab.power === 'ac_usb' ? (type.category === 'wide' ? 70000 : 38000) : 18000;
  }
  return Math.round(seatDelta + eq);
}

/**
 * Phase 1.2 fix: realistic hangar refit downtime (`2–5 days`) scaled by
 * seat, galley/catering, lavatory, and hardware delta for delivered aircraft.
 * Returns 0 if freighter or no physical cabin hardware changed.
 */
export function computeRefitGroundedDays(
  type: AircraftTypeRef | null | undefined,
  oldCab: Partial<CabinConfig> | null | undefined,
  newCab: Partial<CabinConfig> | null | undefined
): number {
  if (!type || type.isFreighter || !oldCab || !newCab) return 0;

  const defLavs = type.defaultLavs || 2;
  const oldLav = oldCab.lavatories !== undefined ? oldCab.lavatories : defLavs;
  const newLav = newCab.lavatories !== undefined ? newCab.lavatories : defLavs;

  const seatDeltaWeighted =
    Math.abs((newCab.eco || 0) - (oldCab.eco || 0)) +
    Math.abs((newCab.premEco || 0) - (oldCab.premEco || 0)) * 1.4 +
    Math.abs((newCab.biz || 0) - (oldCab.biz || 0)) * 2.2 +
    Math.abs((newCab.first || 0) - (oldCab.first || 0)) * 3.5;

  const lavDelta = Math.abs(newLav - oldLav);
  const pitchChanged = newCab.pitch !== undefined && newCab.pitch !== oldCab.pitch;
  const cateringChanged = newCab.catering !== undefined && newCab.catering !== oldCab.catering;
  const wifiChanged = newCab.wifi !== undefined && newCab.wifi !== oldCab.wifi;
  const ifeChanged = newCab.ife !== undefined && newCab.ife !== oldCab.ife;
  const powerChanged = newCab.power !== undefined && newCab.power !== oldCab.power;
  const euroBizCurtainOnly =
    !!oldCab.euroBiz &&
    !!newCab.euroBiz &&
    (newCab.premEco || 0) === (oldCab.premEco || 0) &&
    (newCab.first || 0) === (oldCab.first || 0) &&
    lavDelta === 0 &&
    !pitchChanged &&
    !cateringChanged &&
    !wifiChanged &&
    !ifeChanged &&
    !powerChanged &&
    seatDeltaWeighted > 0;

  if (euroBizCurtainOnly) return 1;

  const hasPhysicalChange =
    seatDeltaWeighted > 0 ||
    lavDelta > 0 ||
    pitchChanged ||
    cateringChanged ||
    wifiChanged ||
    ifeChanged ||
    powerChanged ||
    !!oldCab.euroBiz !== !!newCab.euroBiz;

  if (!hasPhysicalChange) return 0;

  const isWide = type.category === 'wide';
  const unitScale = isWide ? 60 : 35;
  const rawScore =
    seatDeltaWeighted / unitScale +
    lavDelta * 0.95 +
    (pitchChanged ? 0.95 : 0) +
    (cateringChanged ? 0.55 : 0) +
    (wifiChanged ? 0.55 : 0) +
    (ifeChanged ? 0.85 : 0) +
    (powerChanged ? 0.45 : 0);

  return Math.max(2, Math.min(5, Math.round(1.6 + rawScore * 0.85)));
}
