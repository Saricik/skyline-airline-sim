/**
 * Verbatim port of all 24 engine packages across 8 propulsion groups from js/data.js,
 * plus strict per-variant compatibility lookup using explicit AircraftType.compatibleEngines[].
 * ZERO react, react-dom, DOM, or window.FL dependencies.
 */
import type { AircraftType, EngineGroupId, EngineOption } from './types';
import { AIRCRAFT_MAP } from './aircraft';

export const ENGINE_OPTIONS: Readonly<Record<EngineGroupId, readonly EngineOption[]>> = {
  turboprop: [
    { id: 'pw127m',      name: 'PW127M Turboprop',             fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.06,  priceDelta: 0 },
    { id: 'pw127xt',     name: 'PW127XT-M Next-Gen',           fuelMult: 0.97, maintMult: 0.96, noisePenalty: -0.02, priceDelta: 650000 },
    { id: 'pw127_quiet', name: 'PW127XT Low-Noise Blades',     fuelMult: 0.95, maintMult: 1.04, noisePenalty: -0.10, priceDelta: 1100000 },
  ],
  regional_jet: [
    { id: 'reg_std',  name: 'Standard Regional Turbofan',      fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0 },
    { id: 'cf34_eco', name: 'CF34-10E Eco-Kit',                fuelMult: 0.97, maintMult: 0.98, noisePenalty: -0.02, priceDelta: 950000 },
    { id: 'pw1500g',  name: 'PW1500G / PW1900G GTF',           fuelMult: 0.93, maintMult: 1.10, noisePenalty: -0.10, priceDelta: 1650000 },
  ],
  narrow_airbus: [
    { id: 'std_airbus', name: 'CFM56 / V2500 Baseline',        fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0 },
    { id: 'cfm_leap1a', name: 'CFM LEAP-1A',                   fuelMult: 0.96, maintMult: 1.0,  noisePenalty: 0,     priceDelta: 2200000 },
    { id: 'pw1100g',    name: 'Pratt & Whitney PW1100G GTF',   fuelMult: 0.92, maintMult: 1.14, noisePenalty: -0.10, priceDelta: 2800000 },
  ],
  narrow_boeing: [
    { id: 'std_boeing',     name: 'CFM56-7B / RB211 Baseline', fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0 },
    { id: 'cfm_leap1b',     name: 'CFM LEAP-1B',               fuelMult: 0.96, maintMult: 1.0,  noisePenalty: 0,     priceDelta: 2200000 },
    { id: 'cfm_leap1b_pip', name: 'CFM LEAP-1B Tech-Insertion',fuelMult: 0.93, maintMult: 1.08, noisePenalty: -0.08, priceDelta: 2900000 },
  ],
  wide_airbus: [
    { id: 'wide_ab_std',  name: 'Standard High-Bypass (Airbus)', fuelMult: 1.0,  maintMult: 0.95, noisePenalty: 0.08,  priceDelta: 0 },
    { id: 'rr_trent7000', name: 'Rolls-Royce Trent 7000 / 900',  fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.05, priceDelta: 4800000 },
    { id: 'rr_trent_xwb', name: 'Rolls-Royce Trent XWB-84/97',   fuelMult: 0.92, maintMult: 1.10, noisePenalty: -0.12, priceDelta: 6200000 },
  ],
  wide_boeing: [
    { id: 'wide_bo_std', name: 'Standard High-Bypass (Boeing)', fuelMult: 1.0,  maintMult: 0.95, noisePenalty: 0.08,  priceDelta: 0 },
    { id: 'ge_genx',     name: 'GE GEnx-1B / GEnx-2B',          fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.04, priceDelta: 4800000 },
    { id: 'ge_ge9x',     name: 'GE90-115B / GE9X Ultra-Bypass', fuelMult: 0.92, maintMult: 1.11, noisePenalty: -0.10, priceDelta: 6400000 },
  ],
  cargo_narrow: [
    { id: 'cn_std',   name: 'CFM56 / V2500 Freighter Spec',    fuelMult: 1.0,  maintMult: 0.92, noisePenalty: 0.10,  priceDelta: 0 },
    { id: 'cn_eco',   name: 'LEAP / Eco-Cruise Freighter',     fuelMult: 0.96, maintMult: 1.02, noisePenalty: 0,     priceDelta: 1400000 },
    { id: 'cn_quiet', name: 'Stage-4 Night-Cargo Hush Kit',    fuelMult: 0.95, maintMult: 1.06, noisePenalty: -0.14, priceDelta: 1900000 },
  ],
  cargo_wide: [
    { id: 'cw_std',   name: 'Widebody Freighter Workhorse',    fuelMult: 1.0,  maintMult: 0.92, noisePenalty: 0.12,  priceDelta: 0 },
    { id: 'cw_hi',    name: 'GE90 / Trent XWB-F High-Thrust',  fuelMult: 0.96, maintMult: 1.02, noisePenalty: 0,     priceDelta: 3400000 },
    { id: 'cw_quiet', name: 'Stage-4 Quiet-Climb Freighter',   fuelMult: 0.94, maintMult: 1.08, noisePenalty: -0.14, priceDelta: 4400000 },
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
};

/**
 * Returns the strict list of EngineOptions explicitly compatible with the given aircraft ID.
 * Prevents cross-generation engine mismatches (e.g. LEAP-1A on A320ceo or GE9X on 787-8/767-300ER).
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

/**
 * Convenience overload accepting an AircraftType object directly.
 */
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

/**
 * Retained helper returning the legacy propulsion group name for an aircraft type.
 */
export function getEngineGroupForType(tp: AircraftType | null | undefined): EngineGroupId {
  if (!tp) return 'narrow_airbus';
  if (tp.id === 'atr72') return 'turboprop';
  if (tp.isFreighter || tp.category === 'cargo') return (tp.cargoTon || 0) < 40 ? 'cargo_narrow' : 'cargo_wide';
  if (tp.category === 'regional') return 'regional_jet';
  if (tp.category === 'narrow') return tp.manufacturer === 'Boeing' ? 'narrow_boeing' : 'narrow_airbus';
  if (tp.category === 'wide') return tp.manufacturer === 'Boeing' ? 'wide_boeing' : 'wide_airbus';
  return 'narrow_airbus';
}
