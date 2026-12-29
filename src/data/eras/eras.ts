/**
 * Phase 3.6: Historical Starting Eras (1970 / 1995 / 2010 / 2026) rulesets.
 * Filters factory OEM availability, fuel baseline, demand scale, and inflation across eras.
 * ZERO react, react-dom, DOM, or window.FL dependencies.
 */
import type { AircraftType, Lang } from '../types';
import { AIRCRAFT_TYPES } from '../aircraft';

export type HistoricalEraId = '1970' | '1995' | '2010' | '2026';

export interface HistoricalEraDef {
  id: HistoricalEraId;
  startYear: number;
  nameEn: string;
  nameTr: string;
  eraDescriptionEn: string;
  eraDescriptionTr: string;
  fuelPriceBaseline: number;
  demandScale: number;
  inflationMult: number;
  startingCashMult: number;
  /** Preferred starter aircraft ID if runway allows */
  defaultStarterAircraft: string;
  featuredAircraftIds: readonly string[];
  accentColor: string;
}

export const HISTORICAL_ERAS: readonly HistoricalEraDef[] = [
  {
    id: '1970',
    startYear: 1970,
    nameEn: '1970 · Classic Jet Age',
    nameTr: '1970 · Klasik Jet Çağı',
    eraDescriptionEn: 'Dawn of the Jumbo Jet and supersonic ambition. Low-bypass trijets, noisy classics, cheap kerosene, and regulated flag-carrier skies.',
    eraDescriptionTr: 'Jumbo Jet ve süpersonik dönemin şafağı. Klasik trijetler, düşük yakıt fiyatları ve regüle bayrak taşıyıcı gökyüzü.',
    fuelPriceBaseline: 0.42,
    demandScale: 0.56,
    inflationMult: 0.34,
    startingCashMult: 0.55,
    defaultStarterAircraft: 'b732',
    featuredAircraftIds: ['b741', 'dc9_30', 'b727_2', 'b732', 'dc10_10', 'concorde', 'dhc6', 'bn2'],
    accentColor: '#b4690e',
  },
  {
    id: '1995',
    startYear: 1995,
    nameEn: '1995 · Deregulation & Quadjet Peak',
    nameTr: '1995 · Deregülasyon & Dört Motorlu Zirve',
    eraDescriptionEn: 'Golden era of the 747-400, A340, MD-11, and early A320/737 Classics. Hub-and-spoke megahubs dominate global intercontinental travel.',
    eraDescriptionTr: '747-400, A340, MD-11 ve ilk A320/737 Classic dönemi. Kıtalararası ağlarda hub-and-spoke devleri hüküm sürüyor.',
    fuelPriceBaseline: 0.62,
    demandScale: 0.78,
    inflationMult: 0.64,
    startingCashMult: 0.75,
    defaultStarterAircraft: 'a320',
    featuredAircraftIds: ['b744', 'a343', 'md11', 'b772_std', 'b733', 'b752', 'a320', 'crj100'],
    accentColor: '#1d4f91',
  },
  {
    id: '2010',
    startYear: 2010,
    nameEn: '2010 · LCC Boom & Superjumbo Era',
    nameTr: '2010 · Düşük Maliyet Patlaması & A380 Çağı',
    eraDescriptionEn: 'Ultra-low-cost carriers sweep Europe, Asia & the Americas while the A380, 777-300ER, and early 787 reshape long-haul trunk competition.',
    eraDescriptionTr: 'ULCC havayolları Avrupa, Asya ve Amerika’yı sararken A380, 777-300ER ve 787 uzun menzil rekabetini yeniden şekillendiriyor.',
    fuelPriceBaseline: 0.96,
    demandScale: 0.92,
    inflationMult: 0.84,
    startingCashMult: 0.90,
    defaultStarterAircraft: 'b738',
    featuredAircraftIds: ['a380', 'b77w', 'b788', 'a333', 'b738', 'a320', 'e190', 'dh8_q400'],
    accentColor: '#0f766e',
  },
  {
    id: '2026',
    startYear: 2026,
    nameEn: '2026 · Next-Gen Modern',
    nameTr: '2026 · Yeni Nesil Modern',
    eraDescriptionEn: 'Ultra-efficient LEAP/GTF/XWB twinjets, long-range A321XLR narrowbodies, STOL commuters, and the upcoming hybrid-electric Heart ES-30.',
    eraDescriptionTr: 'Ultra verimli LEAP/GTF/XWB çift motorlular, uzun menzilli A321XLR, STOL bölgesel uçaklar ve hibrit-elektrikli Heart ES-30.',
    fuelPriceBaseline: 0.88,
    demandScale: 1.00,
    inflationMult: 1.00,
    startingCashMult: 1.00,
    defaultStarterAircraft: 'a320neo',
    featuredAircraftIds: ['a35k', 'b779', 'b789', 'a321xlr', 'a320neo', 'b38m200', 'a220', 'atr42_6s'],
    accentColor: '#1c7c54',
  },
];

export const HISTORICAL_ERA_MAP: Readonly<Record<HistoricalEraId, HistoricalEraDef>> = {
  '1970': HISTORICAL_ERAS[0],
  '1995': HISTORICAL_ERAS[1],
  '2010': HISTORICAL_ERAS[2],
  '2026': HISTORICAL_ERAS[3],
};

export function getHistoricalEra(idOrYear: HistoricalEraId | number): HistoricalEraDef {
  if (typeof idOrYear === 'string' && idOrYear in HISTORICAL_ERA_MAP) {
    return HISTORICAL_ERA_MAP[idOrYear];
  }
  const yr = typeof idOrYear === 'number' ? idOrYear : 2026;
  if (yr < 1985) return HISTORICAL_ERA_MAP['1970'];
  if (yr < 2005) return HISTORICAL_ERA_MAP['1995'];
  if (yr < 2020) return HISTORICAL_ERA_MAP['2010'];
  return HISTORICAL_ERA_MAP['2026'];
}

export function getEraName(era: HistoricalEraDef, lang: Lang): string {
  return lang === 'tr' ? era.nameTr : era.nameEn;
}

export function getEraDescription(era: HistoricalEraDef, lang: Lang): string {
  return lang === 'tr' ? era.eraDescriptionTr : era.eraDescriptionEn;
}

/**
 * Returns true if the aircraft is available for factory OEM order in `year`.
 */
export function isAircraftAvailableInYear(acType: AircraftType, year: number): boolean {
  if (year < acType.inProductionFrom) return false;
  if (acType.inProductionTo !== null && year > acType.inProductionTo) return false;
  return true;
}

/**
 * Returns true if the aircraft can appear on the used/secondary market in `year`
 * (built on or before `year`, even if factory production has already ended).
 */
export function isAircraftEligibleUsedInYear(acType: AircraftType, year: number): boolean {
  return year >= acType.inProductionFrom;
}

export function getEraAvailableAircraft(year: number): AircraftType[] {
  return AIRCRAFT_TYPES.filter((tp) => isAircraftAvailableInYear(tp, year));
}

export function getEraCatalogSummary(year: number): {
  year: number;
  eraId: HistoricalEraId;
  newOemCount: number;
  usedPoolCount: number;
  futureLockedCount: number;
} {
  let newOemCount = 0;
  let usedPoolCount = 0;
  let futureLockedCount = 0;
  for (const tp of AIRCRAFT_TYPES) {
    if (isAircraftAvailableInYear(tp, year)) newOemCount += 1;
    if (isAircraftEligibleUsedInYear(tp, year)) usedPoolCount += 1;
    if (year < tp.inProductionFrom) futureLockedCount += 1;
  }
  return {
    year,
    eraId: getHistoricalEra(year).id,
    newOemCount,
    usedPoolCount,
    futureLockedCount,
  };
}
