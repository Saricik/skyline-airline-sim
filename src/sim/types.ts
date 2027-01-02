/**
 * Pure TypeScript interfaces for SkyLine simulation core.
 * 100% compatible with legacy `skyline_airline_sim_v3` save state.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type { CrisisLogEntry } from './crisisPolicy';
import type { StationInvestmentState } from './stationInvestments';

export type RegionCode = 'EU' | 'AS' | 'NA' | 'SA' | 'AF' | 'OC';
export type ClimateCode = 'med' | 'temp' | 'nordic' | 'trop' | 'desert' | 'south';
export type WeatherCode = 'clear' | 'wind' | 'rain' | 'fog' | 'storm' | 'snow';

export type Difficulty = 'easy' | 'normal' | 'hard';
export type AircraftCategory = 'regional' | 'narrow' | 'wide' | 'cargo';
export type PilotCategory = 'regional' | 'narrow' | 'wide';
export type OwnershipType = 'owned' | 'lease' | 'wet';
export type WaveId = 'morning' | 'midday' | 'evening' | 'night';
export type GroundHandlingTier = 'economy' | 'standard' | 'self';
export type GateMode = 'contact' | 'remote';
export type SalaryTier = 'low' | 'market' | 'high';
export type CrewMode = 'ok' | 'layover' | 'reserve' | 'relief' | 'wet';
export type CreditRating = 'AAA' | 'AA' | 'A' | 'BBB' | 'BB';
export type MacroPhase = 'boom' | 'steady' | 'soft';
export type FfpTierId = 'none' | 'basic' | 'silver' | 'elite';
export type PartnershipTier = 'interline' | 'codeshare';
export type RivalStrategy = 'flag' | 'ulcc' | 'regional' | 'hub_connector';
export type CateringMode = 'paid' | 'light' | 'full';
export type LiveryPattern = 'stripe' | 'wave' | 'chevron' | 'minimal';

export type CabinPitch = 'tight' | 'standard' | 'spacious';
export type CabinWifi = 'none' | 'messaging' | 'highspeed';
export type CabinIfe = 'none' | 'byod' | 'hd';
export type CabinPower = 'none' | 'usb' | 'ac_usb';
export type CabinCatering = 'bob' | 'snack' | 'hotmeal';
export type CabinBaggage = 'basic' | 'standard' | 'flex';
export type DistanceTier = 'short' | 'medium' | 'long';

export type AirlineBusinessModel = 'full_service' | 'ulcc' | 'regional' | 'cargo';
export type SeasonalProfile = 'flat' | 'summer_peak' | 'winter_peak';

export interface BusinessModelSpec {
  id: AirlineBusinessModel;
  labelEn: string;
  labelTr: string;
  shortLabelEn: string;
  shortLabelTr: string;
  descEn: string;
  descTr: string;
  caskMult: number;
  premDemandMult: number;
  ecoElasticityMult: number;
  turnaroundMult: number;
  regionalFeeMult: number;
  psoBonusMult: number;
  cargoYieldMult: number;
  brandCeiling: number;
  starterAircraftId: string;
  shortRunwayStarterId?: string;
  starterEcoSeats?: number;
  starterCashMult: number;
  preferRemoteStand: boolean;
}

export const BUSINESS_MODEL_SPECS: Readonly<Record<AirlineBusinessModel, BusinessModelSpec>> = {
  full_service: {
    id: 'full_service',
    labelEn: 'Full-Service / Premium',
    labelTr: 'Premium / Tam Hizmet',
    shortLabelEn: 'FSC',
    shortLabelTr: 'Tam Hizmet',
    descEn: 'Balanced network carrier with stronger Business/First demand and a 5.0★ brand ceiling.',
    descTr: 'Güçlü Business/First talebi ve 5.0★ marka tavanı sunan tam hizmet ağ taşıyıcısı.',
    caskMult: 1.07,
    premDemandMult: 1.16,
    ecoElasticityMult: 0.96,
    turnaroundMult: 1.04,
    regionalFeeMult: 1.0,
    psoBonusMult: 1.0,
    cargoYieldMult: 1.0,
    brandCeiling: 5.0,
    starterAircraftId: 'a320neo',
    starterCashMult: 1.0,
    preferRemoteStand: false,
  },
  ulcc: {
    id: 'ulcc',
    labelEn: 'Ultra Low-Cost (ULCC)',
    labelTr: 'Düşük Bütçeli (ULCC)',
    shortLabelEn: 'ULCC',
    shortLabelTr: 'ULCC',
    descEn: 'Lowest unit cost, fast 186Y turns, remote-stand savings, and price-sensitive leisure demand.',
    descTr: 'En düşük birim maliyet, hızlı 186Y dönüşler, açık park tasarrufu ve fiyat odaklı yüksek talep.',
    caskMult: 0.84,
    premDemandMult: 0.65,
    ecoElasticityMult: 1.24,
    turnaroundMult: 0.84,
    regionalFeeMult: 0.92,
    psoBonusMult: 0.9,
    cargoYieldMult: 0.8,
    brandCeiling: 4.1,
    starterAircraftId: 'a320neo',
    starterEcoSeats: 186,
    starterCashMult: 0.92,
    preferRemoteStand: true,
  },
  regional: {
    id: 'regional',
    labelEn: 'Regional / Feeder',
    labelTr: 'Bölgesel / Besleyici',
    shortLabelEn: 'Regional',
    shortLabelTr: 'Bölgesel',
    descEn: 'Lower secondary-airport fees, strong PSO subsidies, and short-runway turboprop agility.',
    descTr: 'Düşük bölgesel meydan ücretleri, güçlü PSO destekleri ve kısa pist turboprop esnekliği.',
    caskMult: 0.94,
    premDemandMult: 0.95,
    ecoElasticityMult: 1.04,
    turnaroundMult: 0.92,
    regionalFeeMult: 0.78,
    psoBonusMult: 1.18,
    cargoYieldMult: 0.95,
    brandCeiling: 4.6,
    starterAircraftId: 'a220_100',
    shortRunwayStarterId: 'atr72',
    starterCashMult: 0.88,
    preferRemoteStand: false,
  },
  cargo: {
    id: 'cargo',
    labelEn: 'Dedicated Cargo',
    labelTr: 'Özel Kargo',
    shortLabelEn: 'Cargo',
    shortLabelTr: 'Kargo',
    descEn: 'High freight yields, belly/freighter focus, remote apron ramps, and resilient macro demand.',
    descTr: 'Yüksek kargo getirisi, freighter odaklı operasyon, açık apron ve dirençli ticari talep.',
    caskMult: 0.92,
    premDemandMult: 0.5,
    ecoElasticityMult: 0.7,
    turnaroundMult: 0.95,
    regionalFeeMult: 0.9,
    psoBonusMult: 0.8,
    cargoYieldMult: 1.24,
    brandCeiling: 4.5,
    starterAircraftId: 'b738f',
    shortRunwayStarterId: 'atr72f',
    starterCashMult: 1.05,
    preferRemoteStand: true,
  },
};


export interface AirportRef {
  code: string;
  name: string;
  city: string;
  country: string;
  region: RegionCode | string;
  lat: number;
  lon: number;
  tier: number;
  trafficTier: number;
  annualPaxM: number;
  contactGates: number;
  remoteStands: number;
  curfew?: boolean;
  runwayM: number;
  pop: number;
  gdp: number;
  tourism: number;
  currency: string;
  climate: ClimateCode | string;
  slotCap: number;
  landingFee: number;
  slotFee: number;
  taxPerPax: number;
  /** Optional Phase 2 airport elevation in meters (used for hot-and-high takeoff perf) */
  elevM?: number;
  /** Optional Phase 2 IATA slot level (1 = open, 2 = facilitated, 3 = coordinated) */
  slotLevel?: SlotLevel;
  /** Optional Phase 2 flag for island/water-separated airports with no HSR competition */
  isIsland?: boolean;
}

export interface CabinLayoutSpec {
  ecoCols: readonly number[];
  bizCols: readonly number[];
  firstCols: readonly number[];
  aisles: number;
  doubleDeck: boolean | 'hump';
  layoutLabel: string;
}

export interface AircraftTypeRef {
  id: string;
  name: string;
  manufacturer: string;
  category: AircraftCategory | string;
  isFreighter?: boolean;
  maxSeats: number;
  cabinUnits: number;
  defaultLavs: number;
  cargoTon?: number;
  rangeKm: number;
  speedKmh: number;
  cruiseAltFt: number;
  fuelBurnPerKm: number;
  climbFuelL: number;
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
  cabinLayout?: CabinLayoutSpec;
  compatibleEngines?: readonly string[];
  inProductionFrom?: number;
  inProductionTo?: number | null;
  familyId?: string;
  ccqGroup?: string;
  silhouetteType?: string;
  engineCount?: 1 | 2 | 3 | 4;
  mtowKg?: number;
  oewKg?: number;
  maxFuelKg?: number;
  maxPayloadKg?: number;
  steepApproach?: boolean;
  doubleDeck?: boolean;
  p2fTargetId?: string;
}

export interface EngineSpecRef {
  id: string;
  name: string;
  fuelMult: number;
  maintMult: number;
  noisePenalty: number;
  priceDelta: number;
  thrustMult?: number;
  hotHighRating?: number;
}

export interface WaveDef {
  id: WaveId;
  depHour: number;
  key: string;
  curfewSafe: boolean;
}

export interface FfpTierDef {
  id: FfpTierId;
  setupCost: number;
  dailyOpCost: number;
  bizBoost: number;
  milesRevPerMember: number;
}

export interface DirectorDef {
  id: string;
  key: string;
  monthlySalary: number;
  autoFlag?: keyof AutomationConfig;
}

export interface CabinConfig {
  eco: number;
  /** Optional Phase 2 Premium Economy seat count (1.35 cabin units/seat) */
  premEco?: number;
  biz: number;
  /** Optional Phase 2 Euro-Business seat count (1.5 cabin units/seat, 1-day curtain refit) */
  euroBiz?: boolean;
  first: number;
  lavatories: number;
  comfort: 'lcc' | 'std' | 'premium' | string;
  pitch: CabinPitch;
  wifi: CabinWifi;
  ife: CabinIfe;
  power: CabinPower;
  catering: CabinCatering;
  baggage: CabinBaggage;
  templateName: string;
}

export interface CabinTemplate {
  id: string;
  name: string;
  typeId: string;
  cabin: CabinConfig;
}

export interface CabinEvalResult {
  cabin: CabinConfig;
  comfortScore: number;
  comfortMult: number;
  bizBonus: number;
  tourBonus: number;
  fuelWeightMult: number;
  turnaroundDeltaMin: number;
  dailyAmenityCost: number;
  caterCostPerPax: number;
  ancillaryPerPax: number;
  paxPerLav: number;
  lavCrowded: boolean;
}

export interface TurnaroundBreakdown {
  totalMin: number;
  deboardCleanMin: number;
  cateringMin: number;
  refuelTechMin: number;
  boardingBagMin: number;
  crewPrepMin: number;
  busMin: number;
  ghAdj: number;
}

export interface SectorOpsCharges {
  atcCost: number;
  feeModA: number;
  feeModB: number;
  deicingCost: number;
  isDeicing: boolean;
  remoteComfortDelta: number;
  badWeatherRemote: boolean;
}

export interface Livery {
  primary: string;
  secondary: string;
  pattern: LiveryPattern | string;
}

export interface AncillaryConfig {
  baggageFee: number;
  seatFee: number;
  wifiFee: number;
  cateringMode: CateringMode | string;
}

export interface AutomationConfig {
  autoMaint: boolean;
  autoPricing: boolean;
  autoHedge: boolean;
  autoCrew: boolean;
}

export interface LoungeConfig {
  loungeTier: number;
  fastTrack: boolean;
}

export interface Airline {
  name: string;
  iata: string;
  color: string;
  hubCode: string;
  businessModel?: AirlineBusinessModel;
  logoId?: string;
  cash: number;
  reputation: number;
  repModifier: number;
  rating: number;
  otpPct: number;
  creditRating: CreditRating | string;
  livery: Livery;
  ifeTier: number;
  lounges: Record<string, LoungeConfig>;
  ancillary: AncillaryConfig;
  maintBudgetPct: number;
  crewPolicy: string;
  automation: AutomationConfig;
}

export interface ClockState {
  day: number;
  week: number;
  minuteOfDay: number;
  year: number;
  month: number;
  dayOfMonth: number;
  speed: number;
  paused: boolean;
}

export interface MacroState {
  demandIndex: number;
  oilMomentum: number;
  phase: MacroPhase | string;
}

export interface RouteFares {
  eco: number;
  biz: number;
  first: number;
}

export interface RouteDayStats {
  directPax: number;
  connectPax: number;
  bizSegPax: number;
  tourSegPax: number;
  ecoPax: number;
  bizPax: number;
  firstPax: number;
  capacity: number;
  loadFactor: number;
  breakEvenLF: number;
  isCargoOnly?: boolean;
  cargoTonCap?: number;
  cargoTonCarried?: number;
  cargoLoadPct?: number;
  ecoRev: number;
  premRev: number;
  cargoRev?: number;
  ancillaryRev: number;
  ticketRev: number;
  fuelCost: number;
  airportCost: number;
  atcCost: number;
  deicingCost: number;
  curfewCost: number;
  crewCost: number;
  maintCost: number;
  amenityCost?: number;
  leaseAlloc: number;
  delayCompCost: number;
  crewMaintCost?: number;
  avgComfortScore?: number;
  profit: number;
  marketShare: number;
  otpPct: number;
  avgDelayMin: number;
  /** Optional Phase 2 passenger leakage & capture attribution */
  leakage?: MarketLeakageBreakdown;
}

export interface Route {
  id: string;
  from: string;
  to: string;
  distKm: number;
  fares: RouteFares;
  lastDayStats: RouteDayStats;
  /** Optional Phase 2 booking-curve RM policy */
  rmPolicy?: RmPolicy;
  /** Optional Phase 2 overbooking percentage (0 | 2 | 5) */
  overbookingPct?: OverbookingPct;
  /** Optional Phase 2 cargo rate multiplier */
  cargoRateMult?: number;
  /** Optional seasonal route demand profile */
  seasonalProfile?: SeasonalProfile;
}

export interface Assignment {
  routeId: string;
  freqPerDay: number;
  wave: WaveId;
  /** Optional Phase 2 departure hour override (0-23) */
  depHour?: number;
  /** Explicit per-frequency UTC departure hours (0-23), e.g. [7, 15] */
  departureHours?: number[];
}

export interface Aircraft {
  id: string;
  reg: string;
  typeId: string;
  engineId: string;
  ownership: OwnershipType;
  purchasePrice?: number;
  leaseMonthly: number;
  wetWeekly: number;
  wetDaysLeft: number;
  baseCode: string;
  ageYears: number;
  condition: number;
  flightHours: number;
  fhSinceA: number;
  fhSinceC: number;
  /** Optional Phase 2 flight hours since structural D-Check (due every 22,000 FH) */
  fhSinceD?: number;
  groundedDays: number;
  cabin: CabinConfig;
  configured: boolean;
  assignments: Assignment[];
  lastDutyHours: number;
  lastCrewMode: CrewMode | string;
  lastDelayMin: number;
  weeklyMaintDay: number;
  /** Optional Phase 2 dry lease contract term & expiration */
  leaseTermMonths?: DryLeaseTermMonths;
  leaseDaysLeft?: number;
  leaseStartDay?: number;
  leaseAutoRenew?: boolean;
  /** Optional Phase 2 sub-fleet group membership */
  fleetGroupId?: string;
  /** Optional Phase 2 multi-leg closed rotations */
  rotations?: RotationChain[];
  /** Optional Phase 2 pending P2F freighter conversion */
  p2fPending?: { targetTypeId: string; daysLeft: number; costPaid: number } | null;
}

export interface AircraftOrder {
  id: string;
  typeId: string;
  typeName: string;
  engineId: string;
  engineName: string;
  qty: number;
  discount: number;
  unitPrice: number;
  totalPrice: number;
  depositPaid: number;
  balanceDue: number;
  totalDays: number;
  daysLeft: number;
  orderedDay: number;
}

export interface UsedAircraft {
  id: string;
  typeId: string;
  engineId: string;
  ageYears: number;
  condition: number;
  flightHours: number;
  price: number;
  cabin: CabinConfig;
  fromBankrupt?: string;
}

export interface CrewSetPlan {
  id: number;
  dutyH: number;
  restH: number;
}

export interface CrewLegPlan {
  label: string;
  freq: number;
  legH: number;
  taMin: number;
}

export interface CrewPlan {
  setsNeeded: number;
  reliefNeeded: boolean;
  dutyPerSetH: number;
  restRequiredH: number;
  maxFdpH: number;
  totalFlightH: number;
  totalTurnMin: number;
  totalDutyH: number;
  avgTurnMin: number;
  sectors: number;
  pilotsNeeded: number;
  cabinNeeded: number;
  sets: CrewSetPlan[];
  legs: CrewLegPlan[];
}

export interface CrewState {
  pilots: Record<PilotCategory, number>;
  cabin: number;
  salaryTier: SalaryTier | string;
  morale: number;
  autoHire: boolean;
}

export interface CrewRequirements {
  regional: number;
  narrow: number;
  wide: number;
  cabin: number;
  shortage: number;
}

export interface FfpState {
  name: string;
  tier: FfpTierId;
  members: number;
}

export interface PriceWarState {
  discount: number;
  daysLeft: number;
}

export interface RivalRoute {
  from: string;
  to: string;
  freq: number;
  weeklyProfit: number;
}

export interface Rival {
  id: string;
  name: string;
  iata: string;
  color: string;
  hub: string;
  strategy: RivalStrategy | string;
  tier?: 1 | 2 | 3;
  isCargoOnly?: boolean;
  priceIndex: number;
  quality: number;
  cash: number;
  fleetCount: number;
  targetRoutes: number;
  weeklyProfit: number;
  weeklyRev?: number;
  weeklyCost?: number;
  totalPaxWeek: number;
  avgLF?: number;
  lossStreaks: Record<string, number>;
  bankrupt: boolean;
  bankruptStreak: number;
  routes: RivalRoute[];
  priceWars: Record<string, PriceWarState>;
  _dRev?: number;
  _dCost?: number;
  _dPax?: number;
  _dDays?: number;
}

export interface RivalOnPair {
  id: string;
  name: string;
  iata: string;
  color: string;
  strategy: RivalStrategy | string;
  freq: number;
  priceIndex: number;
  priceWar: PriceWarState | null;
  quality: number;
}

export interface RivalMatch {
  rv: Rival;
  rt: RivalRoute;
}

export interface Station {
  code: string;
  groundHandling: GroundHandlingTier;
  gateMode: GateMode;
  leasedGate: boolean;
  loungeTier: number;
  fastTrack: boolean;
}

export interface PlayerStationStat {
  routeCount: number;
  dailyDeps: number;
  hourlyDeps: Uint16Array;
}

export interface RivalAirportTraffic {
  rivalDeps: number;
  carriers: Set<string>;
  rivalCarriers: number;
}

export interface AirportTraffic {
  rivalDeps: number;
  playerDeps: number;
  baselineDeps: number;
  totalDailyDeps: number;
  carriersServing: number;
  contactGatesTotal: number;
  remoteStandsTotal: number;
  contactGatesUsed: number;
  gateOccupancyPct: number;
  slotCongestionPct: number;
}

export interface Loan {
  id: string;
  principal: number;
  remaining: number;
  apr: number;
  dailyPayment: number;
  daysLeft: number;
}

export interface FuelHedge {
  id: string;
  pct: number;
  lockedPrice: number;
  daysLeft: number;
  totalDays: number;
}

export interface ActiveEvent {
  id: string;
  region: string | null;
  fuelMult: number;
  demandMult: number;
  delayBoost: number;
  daysLeft: number;
  key?: string;
  params?: Record<string, string | number | boolean>;
  tr?: string;
  en?: string;
}

export interface CrisisChoice {
  id: string;
  tr?: string;
  en?: string;
  labelKey?: string;
  cash: number;
  rep: number;
  fuelMult?: number;
  demandMult?: number;
  delayBoost?: number;
  demandDays?: number;
}

export interface ActiveCrisis {
  id: string;
  icon: string;
  region: string | null;
  titleKey?: string;
  descKey?: string;
  trTitle?: string;
  enTitle?: string;
  trDesc?: string;
  enDesc?: string;
  choices: CrisisChoice[];
}

export interface MilestoneRecord {
  day: number;
}

/**
 * Structured news entry (decoupled from UI localization).
 * Keeps optional `tr`/`en` for backward compatibility with legacy v3 saves.
 */
export interface NewsEntry {
  day: number;
  key?: string;
  params?: Record<string, string | number | boolean>;
  category?: 'ops' | 'rival' | 'fleet' | 'event' | 'milestone' | 'crisis' | 'market';
  tr?: string;
  en?: string;
}

export interface PLStatement {
  day: number;
  ticketRev: number;
  cargoRev: number;
  ancillaryRev: number;
  ffpRev: number;
  hedgeDelta: number;
  fxDelta: number;
  fuelCost: number;
  airportCost: number;
  atcCost: number;
  deicingCost: number;
  curfewCost: number;
  crewMaintCost: number;
  amenityCost: number;
  delayCompCost: number;
  leaseCost: number;
  loanCost: number;
  ffpCost: number;
  directorCost: number;
  totalCost: number;
  totalRev: number;
  netProfit: number;
  totalPax: number;
  bizPax: number;
  tourPax: number;
  transferPax: number;
  totalCap: number;
  totalASK: number;
  totalRPK: number;
  avgLF: number;
  otpPct: number;
  macroIndex: number;
}

export interface HistoryEntry {
  day: number;
  rev: number;
  cost: number;
  profit: number;
  cash: number;
  pax: number;
  bizPax: number;
  tourPax: number;
  transferPax: number;
  avgLF: number;
  otpPct: number;
  fuelPrice: number;
  macroIndex: number;
}

export interface WeeklyHistoryEntry {
  week: number;
  rev: number;
  cost: number;
  profit: number;
  pax: number;
  avgLF: number;
  otp: number;
  cash: number;
  macroIndex: number;
  rank: number;
  events?: NewsEntry[];
  crisisHit?: boolean;
}

export type WeeklySummary = WeeklyHistoryEntry;

export interface GameState {
  version: number;
  difficulty: Difficulty;
  aiCount: number;
  airline: Airline;
  clock: ClockState;
  fuelPrice: number;
  baseFuelPrice: number;
  fuelHedges: FuelHedge[];
  fxRates: Record<string, number>;
  fxPrev: Record<string, number>;
  regionWeather: Record<string, WeatherCode | string>;
  fleet: Aircraft[];
  aircraftOrders: AircraftOrder[];
  ffp: FfpState;
  directors: Record<string, boolean>;
  crew: CrewState;
  groundHandling: Record<string, GroundHandlingTier>;
  stationGates: Record<string, GateMode>;
  leasedGates: Record<string, boolean>;
  partnerships: Record<string, PartnershipTier>;
  cabinTemplates: CabinTemplate[];
  macro: MacroState;
  routes: Route[];
  rivals: Rival[];
  loans: Loan[];
  usedMarket: UsedAircraft[];
  lastUsedRefreshDay: number;
  history: HistoryEntry[];
  weeklyHistory: WeeklyHistoryEntry[];
  lastPL: PLStatement | null;
  lastHubTransfers?: Record<string, number>;
  activeEvents: ActiveEvent[];
  activeCrisis: ActiveCrisis | null;
  crisisCooldown: number;
  milestones: Record<string, MilestoneRecord>;
  newsLog: NewsEntry[];
  quickStartDismissed: boolean;
  totalPaxAllTime: number;
  _deepDays?: number;
  /** Optional Phase 2 IATA hourly slot portfolios keyed by airport code */
  slotPortfolios?: Record<string, SlotPortfolio>;
  /** Optional Phase 2 terminal/contact-gate co-investments keyed by airport code */
  terminalCoInvestments?: Record<string, TerminalCoInvestment>;
  /** Optional Phase 2 sub-fleet groups and policy templates */
  fleetGroups?: FleetGroup[];
  /** Optional Phase 2 MRO hangar bases keyed by airport code */
  mroHangars?: Record<string, MroHangar>;
  /** Optional Phase 2 active secondary operating bases */
  secondaryBases?: string[];
  /** Optional Phase 2 corporate bonds issued at AA/AAA ratings */
  bonds?: CorporateBond[];
  /** Optional Phase 2 OEM manufacturer cumulative order counts */
  oemOrdersByMfr?: Record<string, number>;
  /** Optional Phase 2 stored equity/retained earnings anchor for exact BS */
  initialEquity?: number;
  /** Optional Phase 2 cumulative retained earnings / capital contributions */
  retainedEarnings?: number;
  /** Standing crisis playbook policies (0=safe, 1=balanced default, 2=aggressive) */
  crisisPolicies?: Record<string, number>;
  /** Background crisis auto-resolution log */
  crisisHistory?: CrisisLogEntry[];
  /** Airport station infrastructure investments keyed by airport code */
  stationInvestments?: Record<string, StationInvestmentState>;
}

export interface DemandBreakdown {
  total: number;
  bizSeg: number;
  tourSeg: number;
  eco: number;
  biz: number;
  first: number;
  distKm: number;
}

export interface ReferenceFares {
  eco: number;
  biz: number;
  first: number;
}

export interface CorridorBreakdown {
  ecoRev: number;
  premRev: number;
  cargoRev: number;
  ancRev: number;
  fuelCost: number;
  airportCost: number;
  atcCost: number;
  deicingCost: number;
  curfewCost: number;
  crewCost: number;
  maintCost: number;
  amenityCost: number;
  leaseAlloc: number;
  delayCompCost: number;
  profit: number;
  pax: number;
  ecoPax?: number;
  bizPax?: number;
  firstPax?: number;
  cargoTonCarried?: number;
  lf: number;
  breakEvenLF: number;
  marketSharePct?: number;
}

export interface CorridorEvalInput {
  fromAp: AirportRef;
  toAp: AirportRef;
  distKm: number;
  aircraftType: AircraftTypeRef;
  engine: EngineSpecRef;
  cabin: CabinConfig;
  freq: number;
  fares?: RouteFares;
  rivals: RivalOnPair[];
  rating: number;
  otpPct?: number;
  fuelPrice: number;
  macroDemandIndex: number;
  eventDemandMult: number;
  dowBizMult?: number;
  dowTourMult?: number;
  metroCatchBoost?: number;
  loungeBonus?: number;
  ffpBizBoost?: number;
  baseAncPerPax: number;
  ancSatDelta: number;
  gateA: GateMode;
  gateB: GateMode;
  opsCharges: SectorOpsCharges;
  dirPricingMult?: number;
  dirFuelMult?: number;
  dirMaintMult?: number;
  maintBudgetMult?: number;
  salMult?: number;
  groundTier?: GroundHandlingTier;
  launchCostTotal?: number;
  hasRival1Stop?: RivalOnPair[];
}

export interface CorridorEvalResult {
  distKm: number;
  baseDemand: DemandBreakdown;
  refFares: ReferenceFares;
  rivals: RivalOnPair[];
  cabinEval: CabinEvalResult;
  engine: EngineSpecRef;
  isCargo: boolean;
  cargoTon: number;
  cargoDemandTon: number;
  gateA: GateMode;
  gateB: GateMode;
  opsCharges: SectorOpsCharges;
  pessimistic: number;
  expected: number;
  optimistic: number;
  pessimisticBreakdown: CorridorBreakdown;
  breakdown: CorridorBreakdown;
  optimisticBreakdown: CorridorBreakdown;
  fitsRange: boolean;
  fitsRunway: boolean;
  marketSharePct: number;
  classShares: {
    eco: number;
    biz: number;
    first: number;
  };
}

export interface TransferItinerary {
  hubCode: string;
  r1Id: string;
  r2Id: string;
  r1DistKm: number;
  r2DistKm: number;
  totalDistKm: number;
  waveSyncMult: number;
  r1Fare: RouteFares;
  r2Fare: RouteFares;
  comfort: number;
  otpPct: number;
  minFreq: number;
}

export interface TransferAllocationResult {
  uniqueTransferPax: number;
  hubTransfers: Record<string, number>;
  pairsCleared: number;
}

export interface ActiveFlight {
  id: string;
  callsign: string;
  reg: string;
  typeId: string;
  typeName: string;
  isFreighter: boolean;
  cargoTon: number;
  cargoOnboardTon: number;
  from: string;
  to: string;
  routeId: string;
  lat: number;
  lon: number;
  bearingRad: number;
  bearingDeg: number;
  progress: number;
  altitudeFt: number;
  speedKmh: number;
  speedKt: number;
  etaMin: number;
  paxOnboard: number;
  seatsTotal: number;
  lf: number;
  gate: string;
  statusKey: 'stClimbing' | 'stDescending' | 'stCruising' | 'stBoarding';
  distKm: number;
  delayMin: number;
}

export type FlightTelemetry = ActiveFlight;

export interface CompiledLeg {
  legIndex: number;
  flightId: string;
  acId: string;
  acIndex: number;
  routeId: string;
  callsign: string;
  reg: string;
  typeId: string;
  typeName: string;
  from: string;
  to: string;
  isReturn: boolean;
  isFreighter: boolean;
  cargoTon: number;
  seatsTotal: number;
  cruiseAltFt: number;
  speedKmh: number;
  distKm: number;
  wave: WaveId;
  startMin: number;
  legMin: number;
  cycleLen: number;
  gate: string;
  /**
   * Pre-sampled great-circle waypoints as packed Float32Array:
   * [lon0, lat0, bearingDeg0, lon1, lat1, bearingDeg1, ...]
   */
  waypoints: Float32Array;
  waypointCount: number;
}

export interface CompiledSchedule {
  version: number;
  compiledAtDay: number;
  legs: CompiledLeg[];
  /** Number of aircraft legs (index ceiling for flightIndex) */
  legCount: number;
  /** Recommended Float32Array length = max(legs.length, 1) * FLIGHT_BUFFER_STRIDE */
  bufferCapacity: number;
  /** Maps acIndex -> leg indices sharing that aircraft for fast overlap guard */
  legsByAircraft: Map<string, number[]>;
  /** Quick lookup by flightId */
  legIndexByFlightId: Map<string, number>;
}

export interface DepartureBoardRow {
  callsign: string;
  from: string;
  to: string;
  reg: string;
  typeId: string;
  typeName: string;
  isFreighter: boolean;
  cargoTon: number;
  cargoOnboardTon: number;
  gate: string;
  lf: number;
  seatsTotal: number;
  paxOnboard: number;
  statusKey: 'stClimbing' | 'stDescending' | 'stCruising' | 'stBoarding';
  progress: number;
  flight: ActiveFlight | null;
}

export interface OpportunityResult {
  from: string;
  to: string;
  fromCity: string;
  toCity: string;
  distKm: number;
  demand: number;
  paxDemand: number;
  cargoDemandTon: number;
  rivalsCount: number;
  expected: number;
  pessimistic: number;
  optimistic: number;
  breakEvenLF: number;
  launchCost: number;
  bestTypeId: string;
  bestTypeName: string;
  isCargo: boolean;
}

export interface RoutePreview {
  distKm: number;
  baseDemand: DemandBreakdown;
  refFares: ReferenceFares;
  rivals: RivalOnPair[];
  estPax: { eco: number; biz: number; first: number; total: number };
  estRev: number;
  marketSharePct?: number;
}

export interface AlertItem {
  kind: 'info' | 'warn' | 'bad' | 'ok';
  tab: 'fleet' | 'routes' | 'finance' | 'ops' | 'market';
  key: string;
  params: Record<string, string | number>;
}

export interface AssignmentRef {
  acId: string;
  routeId: string;
  freqPerDay: number;
  wave: WaveId;
}

// ===================== PHASE 2 DOMAIN INTERFACES =====================

export type SlotLevel = 1 | 2 | 3;
export type RmPolicy = 'yield' | 'balanced' | 'load';
export type OverbookingPct = 0 | 2 | 5;
export type DryLeaseTermMonths = 6 | 12 | 24 | 48;
export type RotationPattern = 'triangle' | 'tag_on' | 'w_pattern' | 'custom';

export interface TakeoffPerformanceResult {
  requiredRunwayM: number;
  availableRunwayM: number;
  airportElevM: number;
  densityAltM: number;
  mtowKg: number;
  oewKg: number;
  tripFuelKg: number;
  requestedPayloadKg: number;
  maxTakeoffPayloadKg: number;
  payloadCapPct: number;
  maxPaxCapped: number;
  allowed: boolean;
  reason?: 'runwayTooShort' | 'rangeExceeded' | 'hotHighLimited' | 'steepApproachRequired';
}

export interface P2FConversionQuote {
  ok: boolean;
  reason?: 'alreadyFreighter' | 'noConversionProgram' | 'notOwned' | 'alreadyPending';
  sourceTypeId: string;
  targetTypeId: string | null;
  cost: number;
  downtimeDays: number;
}

export interface OemStanding {
  manufacturer: string;
  fleetCount: number;
  cumulativeOrders: number;
  volumeDiscountPct: number;
  priorityLeadDaysBonus: number;
  optionRights: number;
  tier: 'standard' | 'preferred' | 'strategic' | 'launch_partner';
}

export interface HsrCorridorDef {
  from: string;
  to: string;
  railMinutes: number;
  railFareUsd: number;
  railFreqPerDay: number;
}

export interface CatchmentOffer {
  kind: 'player_direct' | 'player_1stop' | 'rival_direct' | 'rival_1stop' | 'hsr' | 'ground';
  airportFrom: string;
  airportTo: string;
  fareUsd: number;
  accessMin: number;
  flightOrRailMin: number;
  connWaitMin: number;
  comfort: number;
  loyaltyBonus: number;
  utility: number;
  share: number;
}

export interface MarketLeakageBreakdown {
  captured: {
    directLocal: number;
    ownHubFeed: number;
    allianceFeed: number;
    contractBlock: number;
  };
  leaked: {
    nonstopRivals: number;
    oneStopRivalHubs: number;
    siblingCatchment: number;
    highSpeedRail: number;
    pricedOutOrSpilled: number;
  };
  totalAddressableMarket: number;
}

export interface SlotPortfolio {
  airportCode: string;
  slotLevel: SlotLevel;
  /** Number of owned/leased weekly slot pairs per UTC hour (length 24) */
  ownedHourly: number[];
  /** Number of scheduled flights actually operated per UTC hour in current week (length 24) */
  usedHourly: number[];
  /** Total weekly slots leased (sum of ownedHourly) */
  leasedCostPerSlot: number;
  /** Whether airport is currently meeting the 80/20 use-it-or-lose-it rule */
  compliant8020: boolean;
  /** Weekly utilization ratio (0..1) */
  weeklyUtilization: number;
  /** Hours flagged below 80% usage risking revocation */
  atRiskHours: number[];
  /** Consecutive weeks below 80% utilization per UTC hour (length 24) */
  lowUtilWeeksByHour?: number[];
  /** Cumulative slots reclaimed under 80/20 rule */
  reclaimedTotal?: number;
}

export interface TerminalCoInvestment {
  airportCode: string;
  extraContactGates: number;
  totalInvested: number;
  builtDay: number;
}

export interface HourlyBankCongestion {
  hourlyMovements: Uint16Array;
  hourlyCapacity: number;
  hourlyOccupancyPct: number[];
  hourlyDelayProb: number[];
  peakHour: number;
  peakOccupancyPct: number;
}

export interface RotationLeg {
  from: string;
  to: string;
  routeId?: string;
  distKm: number;
  depHour?: number;
  wave?: WaveId;
}

export interface RotationChain {
  id: string;
  name: string;
  pattern: RotationPattern;
  homeBase: string;
  legs: RotationLeg[];
  freqPerDay: number;
  wave: WaveId;
}

export interface RotationValidationResult {
  valid: boolean;
  pattern: RotationPattern;
  isClosedLoop: boolean;
  totalDistKm: number;
  totalBlockHours: number;
  totalTurnaroundMin: number;
  totalCycleHours: number;
  maxAllowedHours: number;
  errors: string[];
}

export interface FleetGroup {
  id: string;
  name: string;
  typeId: string;
  cabinTemplate?: CabinConfig;
  rmPolicy: RmPolicy;
  overbookingPct: OverbookingPct;
  retireAtAgeYears?: number;
  autoReplace?: boolean;
}

export interface FleetCommonalityResult {
  familyCounts: Record<string, number>;
  uniqueFamilies: number;
  dominantFamily: string | null;
  fragmentedSubFleets: string[];
  /** Maintenance & spares cost multiplier (0.88 = -12% savings, up to 1.18 = +18% overhead) */
  maintCostMult: number;
  /** Reserve crew buffer ratio (0.08..0.22) */
  reserveCrewRatio: number;
  sparesDiscountPct: number;
}

export interface MroHangar {
  airportCode: string;
  narrowBays: number;
  wideBays: number;
  totalInvested: number;
  dailyOpCost: number;
  builtDay: number;
}

export interface LeaseBuyoutQuote {
  ok: boolean;
  reason?: 'notLeased' | 'notFound';
  aircraftId: string;
  termMonths: DryLeaseTermMonths;
  daysRemaining: number;
  buyoutPrice: number;
  earlyReturnPenalty: number;
  monthlyLease: number;
}

export interface LeaseExpiryAlert {
  aircraftId: string;
  reg: string;
  typeId: string;
  daysLeft: number;
  monthlyLease: number;
  termMonths: DryLeaseTermMonths;
}

export interface CorporateBond {
  id: string;
  principal: number;
  couponApr: number;
  dailyInterest: number;
  daysLeft: number;
  totalDays: number;
  issuedRating: CreditRating | string;
}

export interface IncomeStatement {
  periodDays: number;
  label: string;
  revenue: {
    passenger: number;
    cargo: number;
    ancillary: number;
    ffp: number;
    hedgeFx: number;
    total: number;
  };
  opex: {
    fuel: number;
    airportAtc: number;
    crewMaint: number;
    deicingDelay: number;
    amenity: number;
    overhead: number;
    leaseRentals: number;
    totalCashOpex: number;
  };
  ebitdar: number;
  ebitda: number;
  depreciation: number;
  ebit: number;
  interestExpense: number;
  netIncome: number;
}

export interface BalanceSheet {
  assets: {
    cash: number;
    fleetBookValue: number;
    oemDeposits: number;
    hangarTerminalAssets: number;
    totalAssets: number;
  };
  liabilities: {
    loans: number;
    corporateBonds: number;
    leaseObligationsPV: number;
    totalLiabilities: number;
  };
  equity: {
    totalEquity: number;
  };
  balanced: boolean;
}

export interface FinancialStatements {
  incomeStatement: IncomeStatement;
  balanceSheet: BalanceSheet;
}

