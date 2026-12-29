/**
 * Pure TypeScript interfaces for SkyLine simulation core.
 * 100% compatible with legacy `skyline_airline_sim_v3` save state.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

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
}

export interface EngineSpecRef {
  id: string;
  name: string;
  fuelMult: number;
  maintMult: number;
  noisePenalty: number;
  priceDelta: number;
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
  biz: number;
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
}

export interface Route {
  id: string;
  from: string;
  to: string;
  distKm: number;
  fares: RouteFares;
  lastDayStats: RouteDayStats;
}

export interface Assignment {
  routeId: string;
  freqPerDay: number;
  wave: WaveId;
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
  groundedDays: number;
  cabin: CabinConfig;
  configured: boolean;
  assignments: Assignment[];
  lastDutyHours: number;
  lastCrewMode: CrewMode | string;
  lastDelayMin: number;
  weeklyMaintDay: number;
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
