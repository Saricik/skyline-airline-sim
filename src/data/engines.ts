/**
 * Verbatim port of all 24 legacy engine packages across the 8 original propulsion groups,
 * extended for Phase 2 with turboprop/STOL, regional classic, narrow/wide classic,
 * hybrid-electric, supersonic, and cargo feeder engine packages — each with `thrustMult`
 * and `hotHighRating` (0.85..1.15) for payload-runway & elevation physics.
 * ZERO react, react-dom, DOM, or window.FL dependencies.
 */
import type { AircraftType, EngineGroupId, EngineOption } from './types';
import { AIRCRAFT_MAP } from './aircraft';

export const ENGINE_OPTIONS: Readonly<Record<EngineGroupId, readonly EngineOption[]>> = {
  // === 8 LEGACY GROUPS (ALL 24 ORIGINAL IDs PRESERVED VERBATIM) ===
  turboprop: [
    { id: 'pw127m',      name: 'PW127M Turboprop',             fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.06,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 1.00 },
    { id: 'pw127xt',     name: 'PW127XT-M Next-Gen',           fuelMult: 0.97, maintMult: 0.96, noisePenalty: -0.02, priceDelta: 650000,  thrustMult: 1.04, hotHighRating: 1.04 },
    { id: 'pw127_quiet', name: 'PW127XT Low-Noise Blades',     fuelMult: 0.95, maintMult: 1.04, noisePenalty: -0.10, priceDelta: 1100000, thrustMult: 1.02, hotHighRating: 1.03 },
  ],
  regional_jet: [
    { id: 'reg_std',  name: 'Standard Regional Turbofan',      fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.98 },
    { id: 'cf34_eco', name: 'CF34-10E Eco-Kit',                fuelMult: 0.97, maintMult: 0.98, noisePenalty: -0.02, priceDelta: 950000,  thrustMult: 1.04, hotHighRating: 1.03 },
    { id: 'pw1500g',  name: 'PW1500G / PW1900G GTF',           fuelMult: 0.93, maintMult: 1.10, noisePenalty: -0.10, priceDelta: 1650000, thrustMult: 1.06, hotHighRating: 1.06 },
  ],
  narrow_airbus: [
    { id: 'std_airbus', name: 'CFM56 / V2500 Baseline',        fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 1.00 },
    { id: 'cfm_leap1a', name: 'CFM LEAP-1A',                   fuelMult: 0.96, maintMult: 1.0,  noisePenalty: 0,     priceDelta: 2200000, thrustMult: 1.06, hotHighRating: 1.08 },
    { id: 'pw1100g',    name: 'Pratt & Whitney PW1100G GTF',   fuelMult: 0.92, maintMult: 1.14, noisePenalty: -0.10, priceDelta: 2800000, thrustMult: 1.04, hotHighRating: 1.05 },
  ],
  narrow_boeing: [
    { id: 'std_boeing',     name: 'CFM56-7B / RB211 Baseline', fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 1.00 },
    { id: 'cfm_leap1b',     name: 'CFM LEAP-1B',               fuelMult: 0.96, maintMult: 1.0,  noisePenalty: 0,     priceDelta: 2200000, thrustMult: 1.05, hotHighRating: 1.06 },
    { id: 'cfm_leap1b_pip', name: 'CFM LEAP-1B Tech-Insertion',fuelMult: 0.93, maintMult: 1.08, noisePenalty: -0.08, priceDelta: 2900000, thrustMult: 1.08, hotHighRating: 1.09 },
  ],
  wide_airbus: [
    { id: 'wide_ab_std',  name: 'Standard High-Bypass (Airbus)', fuelMult: 1.0,  maintMult: 0.95, noisePenalty: 0.08,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.98 },
    { id: 'rr_trent7000', name: 'Rolls-Royce Trent 7000 / 900',  fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.05, priceDelta: 4800000, thrustMult: 1.06, hotHighRating: 1.06 },
    { id: 'rr_trent_xwb', name: 'Rolls-Royce Trent XWB-84/97',   fuelMult: 0.92, maintMult: 1.10, noisePenalty: -0.12, priceDelta: 6200000, thrustMult: 1.10, hotHighRating: 1.11 },
  ],
  wide_boeing: [
    { id: 'wide_bo_std', name: 'Standard High-Bypass (Boeing)', fuelMult: 1.0,  maintMult: 0.95, noisePenalty: 0.08,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.99 },
    { id: 'ge_genx',     name: 'GE GEnx-1B / GEnx-2B',          fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.04, priceDelta: 4800000, thrustMult: 1.07, hotHighRating: 1.08 },
    { id: 'ge_ge9x',     name: 'GE90-115B / GE9X Ultra-Bypass', fuelMult: 0.92, maintMult: 1.11, noisePenalty: -0.10, priceDelta: 6400000, thrustMult: 1.12, hotHighRating: 1.13 },
  ],
  cargo_narrow: [
    { id: 'cn_std',   name: 'CFM56 / V2500 Freighter Spec',    fuelMult: 1.0,  maintMult: 0.92, noisePenalty: 0.10,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.98 },
    { id: 'cn_eco',   name: 'LEAP / Eco-Cruise Freighter',     fuelMult: 0.96, maintMult: 1.02, noisePenalty: 0,     priceDelta: 1400000, thrustMult: 1.05, hotHighRating: 1.04 },
    { id: 'cn_quiet', name: 'Stage-4 Night-Cargo Hush Kit',    fuelMult: 0.95, maintMult: 1.06, noisePenalty: -0.14, priceDelta: 1900000, thrustMult: 1.02, hotHighRating: 1.02 },
  ],
  cargo_wide: [
    { id: 'cw_std',   name: 'Widebody Freighter Workhorse',    fuelMult: 1.0,  maintMult: 0.92, noisePenalty: 0.12,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.99 },
    { id: 'cw_hi',    name: 'GE90 / Trent XWB-F High-Thrust',  fuelMult: 0.96, maintMult: 1.02, noisePenalty: 0,     priceDelta: 3400000, thrustMult: 1.11, hotHighRating: 1.12 },
    { id: 'cw_quiet', name: 'Stage-4 Quiet-Climb Freighter',   fuelMult: 0.94, maintMult: 1.08, noisePenalty: -0.14, priceDelta: 4400000, thrustMult: 1.06, hotHighRating: 1.07 },
  ],

  // === 8 PHASE 2 PROPULSION GROUPS ===
  prop_light: [
    { id: 'io540_piston', name: 'Lycoming IO-540 Piston Pair',  fuelMult: 1.06, maintMult: 0.88, noisePenalty: 0.10,  priceDelta: 0,      thrustMult: 0.96, hotHighRating: 0.88 },
    { id: 'pt6a_27',      name: 'P&WC PT6A-27/34 Utility',      fuelMult: 1.00, maintMult: 0.92, noisePenalty: 0.04,  priceDelta: 0,      thrustMult: 1.00, hotHighRating: 1.02 },
    { id: 'pt6a_67',      name: 'P&WC PT6A-67 High-Alt',        fuelMult: 0.96, maintMult: 0.98, noisePenalty: -0.02, priceDelta: 380000, thrustMult: 1.09, hotHighRating: 1.12 },
    { id: 'tpe331_14',    name: 'Honeywell TPE331-14',          fuelMult: 0.97, maintMult: 0.95, noisePenalty: 0.02,  priceDelta: 260000, thrustMult: 1.04, hotHighRating: 1.06 },
  ],
  turboprop_heavy: [
    { id: 'pw120_std',    name: 'P&WC PW120 / PW123 Baseline',  fuelMult: 1.02, maintMult: 0.93, noisePenalty: 0.08,  priceDelta: 0,      thrustMult: 0.98, hotHighRating: 0.98 },
    { id: 'pw150a_q400',  name: 'P&WC PW150A High-Speed',       fuelMult: 0.96, maintMult: 1.02, noisePenalty: -0.01, priceDelta: 780000, thrustMult: 1.08, hotHighRating: 1.08 },
    { id: 'ae2100_std',   name: 'Rolls-Royce AE 2100A',         fuelMult: 0.97, maintMult: 1.00, noisePenalty: 0.02,  priceDelta: 620000, thrustMult: 1.06, hotHighRating: 1.05 },
    { id: 'ct7_9b',       name: 'GE CT7-9B Regional Prop',      fuelMult: 1.00, maintMult: 0.95, noisePenalty: 0.05,  priceDelta: 0,      thrustMult: 1.01, hotHighRating: 1.00 },
  ],
  electric_hybrid: [
    { id: 'es30_hyb',     name: 'Heart Hybrid-Electric 4-Motor', fuelMult: 0.42, maintMult: 0.86, noisePenalty: -0.18, priceDelta: 0,       thrustMult: 1.04, hotHighRating: 1.06 },
    { id: 'es30_saf_gen', name: 'Heart SAF-Range Extender+',     fuelMult: 0.50, maintMult: 0.90, noisePenalty: -0.15, priceDelta: 900000,  thrustMult: 1.07, hotHighRating: 1.08 },
  ],
  regional_classic: [
    { id: 'ae3007_std',   name: 'Rolls-Royce AE 3007',           fuelMult: 1.02, maintMult: 0.94, noisePenalty: 0.09,  priceDelta: 0,       thrustMult: 0.98, hotHighRating: 0.96 },
    { id: 'lf507_steep',  name: 'Honeywell LF507 Quad-Fan',      fuelMult: 1.06, maintMult: 1.02, noisePenalty: -0.06, priceDelta: 0,       thrustMult: 1.06, hotHighRating: 1.07 },
    { id: 'tay_650',      name: 'Rolls-Royce Tay 650',           fuelMult: 1.08, maintMult: 0.96, noisePenalty: 0.12,  priceDelta: 0,       thrustMult: 0.97, hotHighRating: 0.94 },
    { id: 'sam146_std',   name: 'PowerJet SaM146',               fuelMult: 0.99, maintMult: 1.04, noisePenalty: 0.04,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.99 },
    { id: 'cf34_8_10',    name: 'GE CF34-8/10 Regional',         fuelMult: 0.98, maintMult: 0.95, noisePenalty: 0.02,  priceDelta: 450000,  thrustMult: 1.03, hotHighRating: 1.02 },
  ],
  narrow_classic: [
    { id: 'jt8d_classic', name: 'P&W JT8D-17/217 Low-Bypass',    fuelMult: 1.24, maintMult: 1.06, noisePenalty: 0.24,  priceDelta: 0,       thrustMult: 0.94, hotHighRating: 0.90 },
    { id: 'cfm56_3',      name: 'CFM56-3 Classic High-Bypass',   fuelMult: 1.08, maintMult: 0.96, noisePenalty: 0.12,  priceDelta: 0,       thrustMult: 0.98, hotHighRating: 0.96 },
    { id: 'br715_v2500d', name: 'RR BR715 / IAE V2500-D5',       fuelMult: 1.03, maintMult: 0.98, noisePenalty: 0.06,  priceDelta: 650000,  thrustMult: 1.02, hotHighRating: 1.01 },
    { id: 'd30ku_ps90a',  name: 'Aviadvigatel PS-90A / D-30KU',  fuelMult: 1.16, maintMult: 1.08, noisePenalty: 0.18,  priceDelta: 0,       thrustMult: 1.01, hotHighRating: 0.95 },
    { id: 'pd14_c919',    name: 'CFM LEAP-1C / Aviadvigatel PD-14', fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.02, priceDelta: 1900000, thrustMult: 1.06, hotHighRating: 1.06 },
  ],
  wide_classic: [
    { id: 'cf6_50_80',    name: 'GE CF6-50 / CF6-80C2',          fuelMult: 1.08, maintMult: 1.00, noisePenalty: 0.14,  priceDelta: 0,       thrustMult: 1.02, hotHighRating: 1.00 },
    { id: 'pw4000_jt9d',  name: 'P&W PW4000 / JT9D Classic',     fuelMult: 1.10, maintMult: 1.03, noisePenalty: 0.15,  priceDelta: 0,       thrustMult: 1.00, hotHighRating: 0.97 },
    { id: 'rb211_524',    name: 'Rolls-Royce RB211-524 / Trent 500', fuelMult: 1.04, maintMult: 1.04, noisePenalty: 0.10, priceDelta: 1800000, thrustMult: 1.06, hotHighRating: 1.04 },
    { id: 'cfm56_5c',     name: 'CFM56-5C Quadjet Pack',         fuelMult: 1.02, maintMult: 1.02, noisePenalty: 0.06,  priceDelta: 0,       thrustMult: 0.97, hotHighRating: 0.96 },
    { id: 'ps90a_wide',   name: 'Aviadvigatel PS-90A (IL-96)',   fuelMult: 1.14, maintMult: 1.09, noisePenalty: 0.16,  priceDelta: 0,       thrustMult: 0.98, hotHighRating: 0.94 },
  ],
  supersonic: [
    { id: 'olympus_593',  name: 'RR/Snecma Olympus 593 Mk 610',  fuelMult: 1.00, maintMult: 1.35, noisePenalty: 0.36,  priceDelta: 0,       thrustMult: 1.15, hotHighRating: 1.05 },
  ],
  cargo_feeder: [
    { id: 'cf_pt6a',      name: 'PT6A-65F Utility Freighter',    fuelMult: 1.00, maintMult: 0.91, noisePenalty: 0.03,  priceDelta: 0,       thrustMult: 1.02, hotHighRating: 1.04 },
    { id: 'cf_pw127f',    name: 'PW127F / PW150F Regional Cargo', fuelMult: 0.97, maintMult: 0.95, noisePenalty: 0.01, priceDelta: 420000,  thrustMult: 1.05, hotHighRating: 1.05 },
    { id: 'cf_cf34f',     name: 'CF34-10E Freighter Spec',       fuelMult: 0.98, maintMult: 0.96, noisePenalty: 0.02,  priceDelta: 650000,  thrustMult: 1.04, hotHighRating: 1.03 },
  ],
};

export const ENGINE_LIST: readonly EngineOption[] = Object.values(ENGINE_OPTIONS).flat();

export const ENGINE_MAP: Readonly<Record<string, EngineOption>> = (() => {
  const map: Record<string, EngineOption> = {};
  for (const grp of Object.keys(ENGINE_OPTIONS) as EngineGroupId[]) {
    for (const eng of ENGINE_OPTIONS[grp]) {
      map[eng.id] = eng;
    }
  }
  return map;
})();

export const FALLBACK_ENGINE: EngineOption = {
  id: 'std',
  name: 'Standard',
  fuelMult: 1,
  maintMult: 1,
  noisePenalty: 0,
  priceDelta: 0,
  thrustMult: 1,
  hotHighRating: 1,
};

/**
 * Returns the strict list of EngineOptions explicitly compatible with the given aircraft ID.
 */
export function getCompatibleEngines(aircraftId: string): EngineOption[] {
  const tp = AIRCRAFT_MAP[aircraftId];
  if (!tp) return [];
  const result: EngineOption[] = [];
  for (const engId of tp.compatibleEngines) {
    const eng = ENGINE_MAP[engId];
    if (eng) result.push(eng);
  }
  return result;
}

export function getEngineOptionsForType(tp: AircraftType | null | undefined): EngineOption[] {
  if (!tp) return [];
  const result: EngineOption[] = [];
  for (const engId of tp.compatibleEngines) {
    const eng = ENGINE_MAP[engId];
    if (eng) result.push(eng);
  }
  return result;
}

export function isEngineCompatible(aircraftId: string, engineId: string): boolean {
  const tp = AIRCRAFT_MAP[aircraftId];
  if (!tp) return false;
  return tp.compatibleEngines.includes(engineId);
}

export function getDefaultEngineIdForType(tpOrId: AircraftType | string | null | undefined): string {
  const tp = typeof tpOrId === 'string' ? AIRCRAFT_MAP[tpOrId] : tpOrId;
  if (!tp || !tp.compatibleEngines.length) return 'std';
  return tp.compatibleEngines[0];
}

export function getEngineById(engineId: string | null | undefined): EngineOption | undefined {
  if (!engineId) return undefined;
  return ENGINE_MAP[engineId];
}

export function getEngineGroupForType(tp: AircraftType | null | undefined): EngineGroupId {
  if (!tp) return 'narrow_airbus';
  if (tp.silhouetteType === 'supersonic') return 'supersonic';
  if (tp.id === 'es30') return 'electric_hybrid';
  if (tp.isFreighter || tp.category === 'cargo') {
    if (tp.cargoTon < 18) return 'cargo_feeder';
    return tp.cargoTon < 40 ? 'cargo_narrow' : 'cargo_wide';
  }
  if (tp.silhouetteType === 'turboprop_high' || tp.silhouetteType === 'turboprop_low') {
    if (tp.maxSeats <= 20) return 'prop_light';
    return tp.manufacturer === 'ATR' ? 'turboprop' : 'turboprop_heavy';
  }
  if (tp.category === 'regional') return tp.inProductionFrom < 2005 ? 'regional_classic' : 'regional_jet';
  if (tp.category === 'narrow') {
    if (tp.inProductionTo !== null && tp.inProductionTo < 2010) return 'narrow_classic';
    return tp.manufacturer === 'Boeing' ? 'narrow_boeing' : 'narrow_airbus';
  }
  if (tp.category === 'wide') {
    if (tp.inProductionTo !== null && tp.inProductionTo < 2012) return 'wide_classic';
    return tp.manufacturer === 'Boeing' ? 'wide_boeing' : 'wide_airbus';
  }
  return 'narrow_airbus';
}
