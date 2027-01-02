/**
 * Pure TypeScript airport night noise curfews (23:00–05:30 local/UTC slots)
 * and seasonal route demand profile multipliers.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type { AircraftTypeRef, ClimateCode, SeasonalProfile } from './types';

export type AircraftNoiseClass = 'quiet_nextgen' | 'standard' | 'noisy_classic';

export interface CurfewAirportSpec {
  code: string;
  /** Start hour of night curfew window (24h clock, e.g. 23 = 23:00) */
  startHour: number;
  /** End hour of night curfew window (24h clock, e.g. 5.5 = 05:30) */
  endHour: number;
  /** Whether noisy classic aircraft face strict operational restriction */
  strictBanNoisy: boolean;
  /** Whether standard-noise aircraft are also restricted in the core window */
  strictBanStandard?: boolean;
  /** Base surcharge USD for operating inside the curfew window */
  baseSurchargeUsd: number;
  labelEn: string;
  labelTr: string;
}

export interface NightCurfewEvaluation {
  inCurfewWindow: boolean;
  surchargeUsd: number;
  restricted: boolean;
  noiseClass: AircraftNoiseClass;
}

/**
 * Strict noise-curfew airports (23:00–05:30 noise windows).
 */
export const CURFEW_AIRPORTS: Readonly<Record<string, CurfewAirportSpec>> = {
  FRA: {
    code: 'FRA',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 7800,
    labelEn: 'Frankfurt Night Ban (23:00–05:30)',
    labelTr: 'Frankfurt Gece Yasağı (23:00–05:30)',
  },
  ZRH: {
    code: 'ZRH',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 8200,
    labelEn: 'Zurich Strict Curfew (23:00–05:30)',
    labelTr: 'Zürih Sıkı Gece Kısıtı (23:00–05:30)',
  },
  LHR: {
    code: 'LHR',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 9500,
    labelEn: 'Heathrow Night Quota (23:00–05:30)',
    labelTr: 'Heathrow Gece Kotası (23:00–05:30)',
  },
  LCY: {
    code: 'LCY',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    strictBanStandard: true,
    baseSurchargeUsd: 11000,
    labelEn: 'London City Strict Ban (23:00–05:30)',
    labelTr: 'London City Tam Gece Yasağı (23:00–05:30)',
  },
  HND: {
    code: 'HND',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 7200,
    labelEn: 'Haneda Noise Window (23:00–05:30)',
    labelTr: 'Haneda Gürültü Penceresi (23:00–05:30)',
  },
  SYD: {
    code: 'SYD',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 8600,
    labelEn: 'Sydney Curfew Act (23:00–05:30)',
    labelTr: 'Sidney Gece Yasağı (23:00–05:30)',
  },
  MUC: {
    code: 'MUC',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 6800,
    labelEn: 'Munich Noise Quota (23:00–05:30)',
    labelTr: 'Münih Gürültü Kotası (23:00–05:30)',
  },
  AMS: {
    code: 'AMS',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 7400,
    labelEn: 'Schiphol Night Cap (23:00–05:30)',
    labelTr: 'Schiphol Gece Limiti (23:00–05:30)',
  },
  ORY: {
    code: 'ORY',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 7900,
    labelEn: 'Paris Orly Curfew (23:00–05:30)',
    labelTr: 'Paris Orly Gece Yasağı (23:00–05:30)',
  },
  DUS: {
    code: 'DUS',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 6500,
    labelEn: 'Düsseldorf Night Rule (23:00–05:30)',
    labelTr: 'Düsseldorf Gece Kuralı (23:00–05:30)',
  },
  STR: {
    code: 'STR',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 6200,
    labelEn: 'Stuttgart Night Ban (23:00–05:30)',
    labelTr: 'Stuttgart Gece Yasağı (23:00–05:30)',
  },
  NRT: {
    code: 'NRT',
    startHour: 23,
    endHour: 5.5,
    strictBanNoisy: true,
    baseSurchargeUsd: 6900,
    labelEn: 'Narita Curfew Window (23:00–05:30)',
    labelTr: 'Narita Gece Kısıtı (23:00–05:30)',
  },
};

const QUIET_TOKENS = ['neo', 'max', 'a350', 'b787', 'a220', 'e190e2', 'e195e2', 'e175e2', 'atr72', 'atr42'];
const NOISY_TOKENS = ['b707', 'b727', 'b732', 'dc8', 'dc9', 'dc10', 'md11', 'md80', 'md82', 'tu154', 'il86', 'concorde', 'a300', 'b742', 'b743', 'b744'];

export function getAircraftNoiseClass(
  acType: Partial<AircraftTypeRef> | null | undefined
): AircraftNoiseClass {
  if (!acType) return 'standard';

  const idLower = (acType.id || '').toLowerCase();
  const nameLower = (acType.name || '').toLowerCase();
  const prodFrom = acType.inProductionFrom ?? 2005;
  const prodTo = acType.inProductionTo ?? null;

  for (let i = 0; i < NOISY_TOKENS.length; i++) {
    if (idLower.includes(NOISY_TOKENS[i])) return 'noisy_classic';
  }
  if (prodFrom < 1993 || (prodTo !== null && prodTo <= 2004 && prodFrom < 1998)) {
    return 'noisy_classic';
  }
  if ((acType.engineCount || 2) >= 4 && prodFrom < 2002) {
    return 'noisy_classic';
  }

  for (let i = 0; i < QUIET_TOKENS.length; i++) {
    const tok = QUIET_TOKENS[i];
    if (idLower.includes(tok) || nameLower.includes(tok)) return 'quiet_nextgen';
  }
  if (prodFrom >= 2014) {
    return 'quiet_nextgen';
  }
  if (acType.silhouetteType === 'turboprop_high' && prodFrom >= 2005) {
    return 'quiet_nextgen';
  }

  return 'standard';
}

export function evaluateNightCurfew(
  airportCode: string,
  depHour: number,
  acType?: Partial<AircraftTypeRef> | null
): NightCurfewEvaluation {
  const code = (airportCode || '').toUpperCase();
  const h = ((depHour % 24) + 24) % 24;
  const noiseClass = getAircraftNoiseClass(acType);
  const spec = CURFEW_AIRPORTS[code];

  if (!spec) {
    return {
      inCurfewWindow: false,
      surchargeUsd: 0,
      restricted: false,
      noiseClass,
    };
  }

  const inCurfewWindow = h >= spec.startHour || h < spec.endHour;
  if (!inCurfewWindow) {
    return {
      inCurfewWindow: false,
      surchargeUsd: 0,
      restricted: false,
      noiseClass,
    };
  }

  const sizeFactor =
    acType?.category === 'wide'
      ? 1.75
      : acType?.category === 'cargo'
        ? (acType.maxPayloadKg || 30000) > 45000
          ? 1.6
          : 1.05
        : acType?.category === 'regional'
          ? 0.65
          : 1.0;
  const noiseMult =
    noiseClass === 'quiet_nextgen' ? 0.55 : noiseClass === 'noisy_classic' ? 2.35 : 1.15;

  const surchargeUsd = Math.round(spec.baseSurchargeUsd * sizeFactor * noiseMult);
  const restricted =
    (spec.strictBanNoisy && noiseClass === 'noisy_classic') ||
    (Boolean(spec.strictBanStandard) && noiseClass === 'standard');

  return {
    inCurfewWindow: true,
    surchargeUsd,
    restricted,
    noiseClass,
  };
}

/**
 * Monthly demand multiplier for a route's seasonal profile.
 * Automatically flips summer/winter peak months for southern-hemisphere climates (`south`).
 */
export function getSeasonalProfileMultiplier(
  profile: SeasonalProfile | undefined,
  month: number,
  climate?: ClimateCode | string
): number {
  if (!profile || profile === 'flat') return 1.0;
  const rawMonth = Math.max(1, Math.min(12, Math.floor(month || 1)));
  // Shift southern hemisphere by 6 months so summer_peak peaks Dec-Feb locally
  const effMonth = climate === 'south' ? ((rawMonth + 5) % 12) + 1 : rawMonth;

  if (profile === 'summer_peak') {
    if (effMonth === 7 || effMonth === 8) return 1.28;
    if (effMonth === 6) return 1.22;
    if (effMonth === 5 || effMonth === 9) return 1.14;
    if (effMonth === 4 || effMonth === 10) return 1.0;
    if (effMonth === 3 || effMonth === 11) return 0.88;
    return 0.78; // Jan, Feb, Dec
  }

  // winter_peak (ski, warm-escape winter hubs, holiday VFR)
  if (effMonth === 12 || effMonth === 1) return 1.26;
  if (effMonth === 2) return 1.2;
  if (effMonth === 11 || effMonth === 3) return 1.12;
  if (effMonth === 4 || effMonth === 10) return 1.0;
  if (effMonth === 5 || effMonth === 9) return 0.9;
  return 0.8; // Jun, Jul, Aug
}
