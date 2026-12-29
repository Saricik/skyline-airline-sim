/**
 * Strict TypeScript interfaces for SkyLine static datasets and shared domain primitives.
 * Pure data types only — ZERO react, react-dom, DOM, or window.FL dependencies.
 */

export type Lang = 'en' | 'tr';
export type Theme = 'light' | 'dark';

export type ClimateZone = 'med' | 'temp' | 'nordic' | 'trop' | 'south' | 'desert';
export type RegionCode = 'EU' | 'AS' | 'NA' | 'SA' | 'OC' | 'AF';
export type TrafficTier = 1 | 2 | 3;

export type RawAirportTuple = readonly [
  code: string,
  name: string,
  city: string,
  country: string,
  continent: string,
  lat: number,
  lon: number,
  tier: TrafficTier,
  runwayM: number,
];

export interface CountryMeta {
  gdp: number;
  tour: number;
  cur: string;
  clim: ClimateZone;
}

export interface HubOverride {
  city?: string;
  pop: number;
  gdp: number;
  tour: number;
  slotCap: number;
  fee: number;
  tax: number;
  annualPaxM: number;
  trafficTier: TrafficTier;
  contactGates: number;
  remoteStands: number;
  curfew?: boolean;
}

export interface Airport {
  code: string;
  name: string;
  city: string;
  country: string;
  region: RegionCode;
  lat: number;
  lon: number;
  /** Legacy inverted tier: 1 = major hub, 2 = medium, 3 = small regional */
  tier: TrafficTier;
  /** Strict traffic tier: 3 = High (>=10M), 2 = Med (2-10M), 1 = Low (<2M) */
  trafficTier: TrafficTier;
  annualPaxM: number;
  contactGates: number;
  remoteStands: number;
  curfew: boolean;
  runwayM: number;
  pop: number;
  gdp: number;
  tourism: number;
  currency: string;
  climate: ClimateZone;
  slotCap: number;
  landingFee: number;
  slotFee: number;
  taxPerPax: number;
}

export interface WorldCountryGeo {
  /** ISO-like country code from Natural Earth */
  c: string;
  /** Country display name */
  n: string;
  /** Polygon rings: [ring][point][lon, lat] */
  r: readonly (readonly (readonly [number, number])[])[];
}

export type AircraftCategory = 'regional' | 'narrow' | 'wide' | 'cargo';
export type AircraftManufacturer = 'ATR' | 'Bombardier' | 'Embraer' | 'Airbus' | 'Boeing';

export interface CabinLayoutSpec {
  ecoCols: readonly number[];
  bizCols: readonly number[];
  firstCols: readonly number[];
  aisles: number;
  doubleDeck: boolean | 'hump';
  layoutLabel: string;
}

export interface AircraftType {
  id: string;
  name: string;
  manufacturer: AircraftManufacturer;
  category: AircraftCategory;
  isFreighter?: boolean;
  maxSeats: number;
  cabinUnits: number;
  defaultLavs: number;
  rangeKm: number;
  speedKmh: number;
  cruiseAltFt: number;
  fuelBurnPerKm: number;
  climbFuelL: number;
  cargoTon: number;
  pilotsPerSet: number;
  cabinPerSet: number;
  minRunwayM: number;
  turnaroundMin: number;
  listPrice: number;
  monthlyLease: number;
  wetLeaseWeekly: number;
  maintPerFh: number;
  crewPerFh: number;
  crewCount: number;
  cabinLayout: CabinLayoutSpec;
  /** Explicit per-variant compatible engine IDs (fixes cross-generation mismatches) */
  compatibleEngines: readonly string[];
  /** First year of OEM production / entry-into-service */
  inProductionFrom: number;
  /** Final year of OEM factory production (null = currently in production) */
  inProductionTo: number | null;
  /** Fleet family & CCQ commonality group identifier */
  familyId: string;
}

export type EngineGroupId =
  | 'turboprop'
  | 'regional_jet'
  | 'narrow_airbus'
  | 'narrow_boeing'
  | 'wide_airbus'
  | 'wide_boeing'
  | 'cargo_narrow'
  | 'cargo_wide';

export interface EngineOption {
  id: string;
  name: string;
  fuelMult: number;
  maintMult: number;
  noisePenalty: number;
  priceDelta: number;
}

export type WaveId = 'morning' | 'midday' | 'evening' | 'night';

export interface WaveDef {
  id: WaveId;
  depHour: number;
  key: string;
  curfewSafe: boolean;
}

export type DirectorId = 'vp_pricing' | 'vp_maint' | 'vp_ops' | 'vp_fuel';
export type DirectorAutoFlag = 'autoPricing' | 'autoMaint' | 'autoCrew' | 'autoHedge';

export interface DirectorDef {
  id: DirectorId;
  key: string;
  monthlySalary: number;
  autoFlag: DirectorAutoFlag;
}

export type FfpTierId = 'none' | 'basic' | 'silver' | 'elite';

export interface FfpTierDef {
  id: FfpTierId;
  setupCost: number;
  dailyOpCost: number;
  bizBoost: number;
  milesRevPerMember: number;
}

export interface CurrencyDef {
  code: string;
  base: number;
  vol: number;
}

export type RivalStrategy = 'hub_connector' | 'flag' | 'ulcc' | 'regional';
export type RoutePair = readonly [origin: string, dest: string];

export interface RivalScaleSpec {
  target: number;
  fleet: number;
  cash: number;
  focusBases?: readonly string[];
}

export interface RivalTemplate {
  id: string;
  name: string;
  iata: string;
  color: string;
  hub: string;
  strategy: RivalStrategy;
  priceIndex: number;
  quality: number;
  startFleet: number;
  startCash: number;
  routes: RoutePair[];
  targetRoutes?: number;
  focusBases?: string[];
}

export interface CrisisChoiceDef {
  id: string;
  tr: string;
  en: string;
  cash: number;
  rep: number;
  delayBoost?: number;
  fuelMult?: number;
  demandDays: number;
  demandMult: number;
}

export interface CrisisDef {
  id: string;
  icon: string;
  region: RegionCode | null;
  trTitle: string;
  enTitle: string;
  trDesc: string;
  enDesc: string;
  choices: readonly CrisisChoiceDef[];
}

export interface LocalEventDef {
  region: RegionCode | null;
  mult: number;
  days: number;
  tr: string;
  en: string;
}

export type LiveryPatternId = 'stripe' | 'wave' | 'chevron' | 'minimal';

export interface LiveryPatternDef {
  id: LiveryPatternId;
  tr: string;
  en: string;
}

export interface LiveryConfig {
  primary?: string;
  secondary?: string;
  pattern?: LiveryPatternId | string;
  iata?: string;
}

export interface CabinConfig {
  eco?: number;
  biz?: number;
  first?: number;
  lavatories?: number;
}

export interface MilestoneDef {
  id: string;
  reward: number;
  key: string;
}

export interface AllianceDef {
  id: string;
  name: string;
  color: string;
  hubBonus: number;
  minRating: number;
  joinFee: number;
}

export interface ClockState {
  year: number;
  month: number;
  dayOfMonth: number;
  minuteOfDay: number;
}

export interface GameConstants {
  SAVE_KEY: string;
  CURRENT_YEAR: number;
  MAX_DAILY_H: number;
  MAX_DAILY_H_ULH: number;
  DEFAULT_START_YEAR: number;
  DEFAULT_FUEL_PRICE: number;
  AIRPORT_COUNT: number;
  MIN_RUNWAY_M: number;
  USED_MARKET_REFRESH_DAYS: number;
  ORDER_DEPOSIT_RATIO: number;
  OEM_DELIVERY_DAYS_REGIONAL: readonly [number, number];
  OEM_DELIVERY_DAYS_NARROW: readonly [number, number];
  OEM_DELIVERY_DAYS_WIDE: readonly [number, number];
  CABIN_REFIT_DAYS_MIN: number;
  CABIN_REFIT_DAYS_MAX: number;
  DIFFICULTY_PRESETS: Readonly<Record<'easy' | 'normal' | 'hard', { cash: number; starterAircraft: string }>>;
  AI_COUNT_OPTIONS: readonly number[];
}
