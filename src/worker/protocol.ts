/**
 * Strict discriminated union message protocol between Main Thread UI / Map
 * and the Dedicated Simulation Web Worker (`src/worker/sim.worker.ts`).
 *
 * Pure TypeScript — ZERO react, react-dom, DOM, or window.FL imports.
 */

import type { DirectorId, FfpTierId, LiveryPatternId, WaveId } from '../data/types';
import type { CareerSlotId, CareerSlotMetadata, SaveStatusEvent } from '../sim/persistence';

export type SimSpeed = 1 | 3 | 10 | 30;
export type Difficulty = 'easy' | 'normal' | 'hard';
export type GroundTier = 'economy' | 'standard' | 'self';
export type GateMode = 'contact' | 'remote';
export type SalaryTier = 'low' | 'market' | 'high';
export type CrewRole = 'regional' | 'narrow' | 'wide' | 'cabin';
export type CheckKind = 'A' | 'C';
export type PartnershipTier = 'interline' | 'codeshare';
export type CateringMode = 'paid' | 'light' | 'full';

export interface RouteFaresPayload {
  eco: number;
  biz: number;
  first: number;
}

export type RmPolicy = 'yield' | 'balanced' | 'load';
export type OverbookingPct = 0 | 2 | 5;
export type DryLeaseTermMonths = 6 | 12 | 24 | 48;
export type RotationPattern = 'triangle' | 'tag_on' | 'w_pattern' | 'custom';
export type HangarSize = 'narrow' | 'wide';
export type FidsScope = 'airport' | 'hubs' | 'player';
export type CarrierTier = 1 | 2 | 3;

export interface CabinPayload {
  eco: number;
  biz: number;
  first: number;
  premEco?: number;
  euroBiz?: boolean;
  lavatories?: number;
  comfort?: string;
  pitch?: 'tight' | 'standard' | 'spacious';
  wifi?: 'none' | 'messaging' | 'highspeed';
  ife?: 'none' | 'byod' | 'hd';
  power?: 'none' | 'usb' | 'ac_usb';
  catering?: 'bob' | 'snack' | 'hotmeal';
  baggage?: 'basic' | 'standard' | 'flex';
  templateName?: string;
}

export type HistoricalEraId = '1970' | '1995' | '2010' | '2026';
export type AllianceId = 'starline' | 'onesky' | 'aeroteam';
export type MarketingScope = 'route' | 'hub' | 'event_sponsorship';
export type AirlineBusinessModel = 'full_service' | 'ulcc' | 'regional' | 'cargo';
export type SeasonalProfile = 'flat' | 'summer_peak' | 'winter_peak';
export type CrisisPolicyChoiceIndex = 0 | 1 | 2;
export type StationInvestmentKind = 'checkIn' | 'gse' | 'cargoFacility' | 'dedicatedGates' | 'dedicatedGate';
export type SubsidiaryArchetype =
  | 'ulcc'
  | 'premium'
  | 'regional_feeder'
  | 'leisure_charter'
  | 'cargo_express';

export interface SubsidiaryAutonomyPayload {
  autoFleet?: boolean;
  autoFreq?: boolean;
  autoPricing?: boolean;
}

export interface CargoTariffsPayload {
  general: number;
  express: number;
  cold_chain: number;
}

export interface NewGameOptionsPayload {
  name: string;
  iata: string;
  color: string;
  hubCode: string;
  difficulty: Difficulty;
  aiCount?: number;
  startYear?: number;
  startEra?: HistoricalEraId;
  openSkiesSandbox?: boolean;
  businessModel?: AirlineBusinessModel;
  logoId?: string;
}

export interface FleetGroupPayload {
  name: string;
  familyId?: string;
  typeId?: string;
  cabinTemplate?: CabinPayload;
  rmPolicy?: RmPolicy;
  overbookingPct?: OverbookingPct;
  autoReplaceAgeYears?: number;
}

export interface RotationPayload {
  name?: string;
  pattern: RotationPattern;
  routeIds: string[];
  wave: WaveId;
  freqPerDay?: number;
}

export interface LiveryUpdatePayload {
  primary?: string;
  secondary?: string;
  pattern?: LiveryPatternId | string;
  logoId?: string;
}

export interface AncillaryUpdatePayload {
  baggageFee?: number;
  seatFee?: number;
  wifiFee?: number;
  cateringMode?: CateringMode;
}

export interface AutomationUpdatePayload {
  autoMaint?: boolean;
  autoPricing?: boolean;
  autoHedge?: boolean;
  autoCrew?: boolean;
}

export interface RequestMeta {
  requestId?: string;
}

// ---------------------------------------------------------------------------
// Main -> Worker Commands
// ---------------------------------------------------------------------------

export type WorkerCommand =
  | ({ type: 'INIT'; autoMigrateV3?: boolean } & RequestMeta)
  | ({ type: 'NEW_GAME'; options: NewGameOptionsPayload; slotId?: CareerSlotId } & RequestMeta)
  | ({ type: 'LOAD_SLOT'; slotId: CareerSlotId } & RequestMeta)
  | ({ type: 'SAVE_SLOT'; slotId: CareerSlotId; label?: string } & RequestMeta)
  | ({ type: 'DELETE_SLOT'; slotId: CareerSlotId } & RequestMeta)
  | ({ type: 'LIST_SLOTS' } & RequestMeta)
  | ({ type: 'EXPORT_SAVE'; slotId?: CareerSlotId; label?: string } & RequestMeta)
  | ({ type: 'IMPORT_SAVE'; bytes: ArrayBuffer; targetSlot?: CareerSlotId } & RequestMeta)
  | ({ type: 'SET_SPEED'; speed: SimSpeed } & RequestMeta)
  | ({ type: 'TOGGLE_PAUSE'; paused?: boolean } & RequestMeta)
  | ({ type: 'OPEN_ROUTE'; fromCode: string; toCode: string; fares?: RouteFaresPayload } & RequestMeta)
  | ({ type: 'CLOSE_ROUTE'; routeId: string } & RequestMeta)
  | ({ type: 'UPDATE_FARES'; routeId: string; fares: RouteFaresPayload } & RequestMeta)
  | ({ type: 'AUTO_OPTIMIZE_FARES' } & RequestMeta)
  | ({ type: 'ASSIGN_AIRCRAFT'; aircraftId: string; routeId: string; deltaFreq?: number; wave?: WaveId } & RequestMeta)
  | ({ type: 'UNASSIGN_AIRCRAFT'; aircraftId: string; routeId: string; freq?: number } & RequestMeta)
  | ({ type: 'MOVE_AIRCRAFT_ROUTE'; aircraftId: string; oldRouteId: string; newRouteId: string; freq?: number } & RequestMeta)
  | ({ type: 'SET_ASSIGNMENT_WAVE'; aircraftId: string; routeId: string; wave: WaveId } & RequestMeta)
  | ({ type: 'BUY_AIRCRAFT'; typeId: string; qty: number; engineId?: string } & RequestMeta)
  | ({ type: 'LEASE_AIRCRAFT'; typeId: string; engineId?: string; termMonths?: DryLeaseTermMonths } & RequestMeta)
  | ({ type: 'WET_LEASE_AIRCRAFT'; typeId: string; weeks: number; engineId?: string } & RequestMeta)
  | ({ type: 'SELL_AIRCRAFT'; aircraftId: string } & RequestMeta)
  | ({ type: 'SALE_LEASEBACK'; aircraftId: string } & RequestMeta)
  | ({ type: 'BUY_USED'; usedId: string } & RequestMeta)
  | ({ type: 'UPDATE_CABIN'; aircraftId: string; cabin: CabinPayload; chargeRefit?: boolean } & RequestMeta)
  | ({ type: 'SAVE_CABIN_TEMPLATE'; name: string; typeId: string; cabin: CabinPayload } & RequestMeta)
  | ({ type: 'DELETE_CABIN_TEMPLATE'; templateId: string } & RequestMeta)
  | ({ type: 'APPLY_CABIN_TEMPLATE'; typeId: string; cabin: CabinPayload } & RequestMeta)
  | ({ type: 'RUN_CHECK'; aircraftId: string; kind: CheckKind } & RequestMeta)
  | ({ type: 'RUN_MAINTENANCE'; aircraftId: string } & RequestMeta)
  | ({ type: 'MAINTAIN_ALL_FLEET'; thresholdPct?: number } & RequestMeta)
  | ({ type: 'SET_MAINT_BUDGET'; pct: number } & RequestMeta)
  | ({ type: 'UPGRADE_STATION'; airportCode: string; kind: 'ground' | 'gate' | 'lounge' | 'fastTrack'; tier?: GroundTier | GateMode } & RequestMeta)
  | ({ type: 'HIRE_DIRECTOR'; directorId: DirectorId } & RequestMeta)
  | ({ type: 'HIRE_CREW'; role: CrewRole; count: number } & RequestMeta)
  | ({ type: 'FIRE_CREW'; role: CrewRole; count: number } & RequestMeta)
  | ({ type: 'AUTO_FILL_CREW' } & RequestMeta)
  | ({ type: 'SET_CREW_POLICY'; salaryTier?: SalaryTier; autoHire?: boolean } & RequestMeta)
  | ({ type: 'SIGN_PARTNERSHIP'; rivalId: string; tier: PartnershipTier } & RequestMeta)
  | ({ type: 'TAKE_LOAN'; amount: number; termDays: number } & RequestMeta)
  | ({ type: 'REPAY_LOAN'; loanId: string } & RequestMeta)
  | ({ type: 'FUEL_HEDGE'; pct: number; weeks: number } & RequestMeta)
  | ({ type: 'UPGRADE_FFP'; name?: string; tier?: FfpTierId } & RequestMeta)
  | ({ type: 'UPDATE_LIVERY'; livery: LiveryUpdatePayload } & RequestMeta)
  | ({ type: 'UPDATE_BRAND'; ancillary?: AncillaryUpdatePayload; ifeTier?: number; automation?: AutomationUpdatePayload; quickStartDismissed?: boolean } & RequestMeta)
  | ({ type: 'PREVIEW_ROUTE'; fromCode: string; toCode: string; typeId?: string; freq?: number; engineId?: string; fares?: RouteFaresPayload; cabin?: CabinPayload } & RequestMeta)
  | ({
      type: 'PREVIEW_ROUTE_TIMETABLE';
      fromCode: string;
      toCode: string;
      fares?: Partial<RouteFaresPayload>;
      allocations: RouteTimetableAllocation[];
    } & RequestMeta)
  | ({
      type: 'OPEN_ROUTE_WITH_TIMETABLE';
      fromCode: string;
      toCode: string;
      fares?: Partial<RouteFaresPayload>;
      allocations: RouteTimetableAllocation[];
    } & RequestMeta)
  | ({
      type: 'UPDATE_ROUTE_TIMETABLE';
      routeId: string;
      fares?: Partial<RouteFaresPayload>;
      allocations: RouteTimetableAllocation[];
    } & RequestMeta)
  | ({ type: 'SKIP_WEEKS'; weeks: number; pauseOnCrisis?: boolean } & RequestMeta)
  | ({ type: 'CANCEL_SKIP_WEEKS' } & RequestMeta)
  | ({ type: 'RESOLVE_CRISIS'; choiceId: string } & RequestMeta)
  | ({ type: 'GET_FIDS'; airportCode?: string; scope?: FidsScope } & RequestMeta)
  | ({ type: 'GET_ROUTE_ANALYSIS'; routeId: string } & RequestMeta)
  | ({ type: 'GET_FLIGHT_TELEMETRY'; flightIndex: number } & RequestMeta)
  // Phase 2 Commands
  | ({ type: 'CONVERT_P2F'; aircraftId: string } & RequestMeta)
  | ({ type: 'CREATE_FLEET_GROUP'; group: FleetGroupPayload } & RequestMeta)
  | ({ type: 'UPDATE_FLEET_GROUP'; groupId: string; patch: Partial<FleetGroupPayload> } & RequestMeta)
  | ({ type: 'DELETE_FLEET_GROUP'; groupId: string } & RequestMeta)
  | ({ type: 'ASSIGN_TO_FLEET_GROUP'; aircraftIds: string[]; groupId: string | null } & RequestMeta)
  | ({ type: 'ASSIGN_ROTATION'; aircraftId: string; rotation: RotationPayload } & RequestMeta)
  | ({ type: 'REMOVE_ROTATION'; aircraftId: string; rotationId: string } & RequestMeta)
  | ({ type: 'LEASE_SLOTS'; airportCode: string; hour: number; count: number; useSecondaryMarket?: boolean } & RequestMeta)
  | ({ type: 'RELEASE_SLOTS'; airportCode: string; hour: number; count: number } & RequestMeta)
  | ({ type: 'COINVEST_TERMINAL'; airportCode: string; extraGates: number } & RequestMeta)
  | ({ type: 'UPGRADE_STATION_INVESTMENT'; airportCode: string; kind: StationInvestmentKind } & RequestMeta)
  | ({ type: 'SET_AIRCRAFT_BASE'; aircraftId: string; baseCode: string } & RequestMeta)
  | ({ type: 'BUILD_MRO_HANGAR'; airportCode: string; size: HangarSize; bays?: number } & RequestMeta)
  | ({ type: 'RUN_D_CHECK'; aircraftId: string } & RequestMeta)
  | ({ type: 'BUYOUT_LEASE'; aircraftId: string } & RequestMeta)
  | ({ type: 'RENEW_LEASE'; aircraftId: string; termMonths: DryLeaseTermMonths } & RequestMeta)
  | ({ type: 'ISSUE_BOND'; amount: number; termDays: number; couponApr?: number } & RequestMeta)
  | ({ type: 'SET_RM_POLICY'; routeId: string; rmPolicy: RmPolicy; overbookingPct: OverbookingPct } & RequestMeta)
  | ({ type: 'SET_ROUTE_SEASONAL_PROFILE'; routeId: string; profile: SeasonalProfile } & RequestMeta)
  | ({ type: 'GET_AIRPORT_INSPECTION'; airportCode: string } & RequestMeta)
  | ({ type: 'GET_BALANCE_SHEET' } & RequestMeta)
  | ({ type: 'SET_RIVAL_TRAFFIC_CAP'; maxCount: number; enabled?: boolean } & RequestMeta)
  // Phase 3 Commands
  | ({ type: 'JOIN_ALLIANCE'; allianceId: AllianceId } & RequestMeta)
  | ({ type: 'LEAVE_ALLIANCE' } & RequestMeta)
  | ({ type: 'ACCEPT_PSO_TENDER'; tenderId: string } & RequestMeta)
  | ({ type: 'SIGN_CHARTER_BLOCK'; offerId: string; seatSharePct?: number } & RequestMeta)
  | ({ type: 'BID_CORPORATE_RFP'; rfpId: string } & RequestMeta)
  | ({ type: 'LAUNCH_MARKETING'; scope: MarketingScope; target: string; durationDays?: number } & RequestMeta)
  | ({ type: 'CREATE_SUBSIDIARY'; name: string; iata: string; hubCode: string; archetype: SubsidiaryArchetype; primaryColor?: string; secondaryColor?: string; logoId?: string; capitalUsd?: number } & RequestMeta)
  | ({ type: 'ADD_SUBSIDIARY_ROUTE'; subsidiaryId: string; fromCode: string; toCode: string } & RequestMeta)
  | ({ type: 'REMOVE_SUBSIDIARY_ROUTE'; subsidiaryId: string; routeId: string } & RequestMeta)
  | ({ type: 'UPDATE_SUBSIDIARY_AUTONOMY'; subsidiaryId: string; autonomy: SubsidiaryAutonomyPayload } & RequestMeta)
  | ({ type: 'SET_CRISIS_POLICY'; crisisId: string; choiceIdx: CrisisPolicyChoiceIndex } & RequestMeta)
  | ({ type: 'GET_AIRLINE_DOSSIER'; rivalId: string } & RequestMeta)
  | ({ type: 'INSTALL_COLD_CHAIN_KIT'; aircraftId: string } & RequestMeta)
  | ({ type: 'SET_CARGO_TARIFFS'; routeId: string; tariffs: CargoTariffsPayload } & RequestMeta)
  | ({ type: 'REQUEST_FIFTH_FREEDOM'; fromCode: string; toCode: string } & RequestMeta)
  | ({ type: 'GET_WORLD_INTEL' } & RequestMeta);

export type WorkerCommandType = WorkerCommand['type'];

// ---------------------------------------------------------------------------
// Worker -> Main Shared Payload Types
// ---------------------------------------------------------------------------

/**
 * Flight buffer binary stride (Float32 values per flight):
 * [lon, lat, bearingDeg, progress, flightIndex, isCargo]
 */
export const FLIGHT_BUFFER_STRIDE = 6;

/**
 * Ambient rival flight buffer binary stride (Float32 values per flight):
 * [lon, lat, bearingDeg, progress, carrierTier, isCargo]
 */
export const RIVAL_FLIGHT_BUFFER_STRIDE = 6;

export interface StructuredNewsPayload {
  day: number;
  key?: string;
  params?: Record<string, string | number | boolean>;
  tr?: string;
  en?: string;
}

export interface ClockTickPayload {
  day: number;
  week: number;
  year: number;
  month: number;
  dayOfMonth: number;
  minuteOfDay: number;
  speed: SimSpeed;
  paused: boolean;
}

export interface RouteTimetableAllocation {
  aircraftId: string;
  freq: number;
  departureHours: number[];
  replaceRouteId?: string;
}

export interface RouteTimetableFrequencyPoint {
  freq: number;
  rev: number;
  cost: number;
  net: number;
  lfPct: number;
  pax: number;
}

export interface DisplacedRouteImpact {
  routeId: string;
  label: string;
  currentNet: number;
  afterNet: number;
  netDelta: number;
}

export interface AircraftTimetableBlock {
  routeId: string;
  label: string;
  startHour: number;
  durationH: number;
  endHour: number;
  freq: number;
  routeDailyNet: number;
  routeTotalFreq?: number;
}

export interface AircraftTimetableRouteSummary {
  routeId: string;
  label: string;
  totalFreq: number;
  routeDailyNet: number;
  durationH: number;
}

export interface AircraftTimetableInfo {
  aircraftId: string;
  compatible: boolean;
  reason?: string;
  blockRoundTripH: number;
  existingUsedH: number;
  existingBlocks: AircraftTimetableBlock[];
  uniqueRoutes?: AircraftTimetableRouteSummary[];
}

export interface RouteTimetablePreviewPayload {
  fromCode: string;
  toCode: string;
  distKm: number;
  demand: {
    total: number;
    bizSeg: number;
    tourSeg: number;
    eco: number;
    biz: number;
    first: number;
    distKm: number;
  };
  refFares: RouteFaresPayload;
  hsr: {
    mode: 'hsr' | 'ground';
    railMinutes: number;
    railFareUsd: number;
    railFreqPerDay: number;
    competitiveness: number;
  } | null;
  fromSlotLevel: 1 | 2 | 3;
  toSlotLevel: 1 | 2 | 3;
  airFreedom: {
    allowed: boolean;
    freedomLevel: number;
    requiresPermit: boolean;
    reason?: string;
  };
  routeExpectedRev: number;
  routeExpectedCost: number;
  routeExpectedNet: number;
  expectedLfPct: number;
  expectedPax: number;
  totalSeats: number;
  frequencyCurve: RouteTimetableFrequencyPoint[];
  displacedRoutes: DisplacedRouteImpact[];
  totalDisplacedDelta: number;
  totalAirlineNetDelta: number;
  aircraftTimetables: AircraftTimetableInfo[];
  curfewSurchargeUsd?: number;
  curfewWarnings?: Array<{
    airportCode: string;
    hour: number;
    surchargeUsd: number;
    restricted: boolean;
    noiseClass: string;
  }>;
}

export interface FidsRow {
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
  statusKey: string;
  progress: number;
  carrierIata?: string;
  carrierName?: string;
  carrierColor?: string;
  carrierTier?: CarrierTier;
  direction?: 'dep' | 'arr';
  scheduledTime?: string;
  isPlayer: boolean;
  flightIndex: number | null;
}

export interface AirportCarrierShare {
  id: string;
  name: string;
  iata: string;
  color: string;
  tier: CarrierTier;
  isPlayer: boolean;
  isCargoOnly?: boolean;
  dailyDeps: number;
  routeCount: number;
  sharePct: number;
}

export interface StationInvestmentPayload {
  airportCode: string;
  checkInTier: 0 | 1 | 2;
  gseTier: 0 | 1 | 2;
  cargoFacilityTier: 0 | 1 | 2;
  dedicatedGates: number;
}

export interface AirportHourlySlotAvailabilityPayload {
  capacity: number;
  incumbentUsed: number;
  freePoolRemaining: number;
  secondaryMarketAvailable: number;
  poolLeasePriceUsd: number;
  secondaryPriceUsd: number;
  isPeakHour: boolean;
  congested: boolean;
}

export interface AirportGateBreakdownPayload {
  contactGatesTotal: number;
  contactGatesUsed: number;
  remoteStandsTotal: number;
  dedicatedGates: number;
  contactOccupancyPct: number;
  bumpToRemoteActive: boolean;
  remoteTurnDeltaMin: number;
  remoteFeeDeltaUsd: number;
  remoteSatDelta: number;
}

export interface AirportCurfewInfoPayload {
  hasCurfew: boolean;
  startHour?: number;
  endHour?: number;
  strictBanNoisy?: boolean;
  baseSurchargeUsd?: number;
  labelEn?: string;
  labelTr?: string;
}

export interface AirlineDossierPayload {
  id: string;
  name: string;
  iata: string;
  tier: CarrierTier;
  strategy: string;
  homeHub: string;
  focusCities: string[];
  allianceId: string | null;
  allianceName: string | null;
  primaryColor: string;
  fleetCount: number;
  fleetBreakdown: Array<{ typeId: string; name: string; count: number }>;
  routeCount: number;
  topRoutes: Array<{ from: string; to: string; freq: number; distKm: number; competesWithPlayer: boolean }>;
  overlapRoutesCount: number;
  avgPriceIndex: number;
  quality: number;
  weeklyRev: number;
  weeklyProfit: number;
  estimatedCash: number;
  hubMarketSharePct: number;
  bankrupt: boolean;
}

export interface AirportInspectionPayload {
  airportCode: string;
  slotLevel: 1 | 2 | 3;
  dailyDeps: number;
  carriersServing: number;
  contactGatesTotal: number;
  contactGatesUsed: number;
  extraPlayerGates: number;
  remoteStandsTotal: number;
  gateOccupancyPct: number;
  slotCongestionPct: number;
  hourlyArrivals: number[];
  hourlyDepartures: number[];
  hourlySlotCap: number;
  playerSlotsHeld: number[];
  residentCarriers: AirportCarrierShare[];
  fids: FidsRow[];
  hasMroHangar: boolean;
  hsrRoutes: Array<{ dest: string; railMinutes: number; railFareUsd: number; railFreqPerDay: number }>;
  stationInvestments?: StationInvestmentPayload;
  hourlySlotAvailability?: AirportHourlySlotAvailabilityPayload[];
  gateBreakdown?: AirportGateBreakdownPayload;
  curfewInfo?: AirportCurfewInfoPayload;
}

export interface SkipWeekSummary {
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
  events: StructuredNewsPayload[];
  crisisHit: boolean;
}

export interface SkipProgressPayload {
  completedWeeks: number;
  totalWeeks: number;
  currentWeek: number;
  done: boolean;
  crisisHit: boolean;
  cancelled?: boolean;
  blockedByExistingCrisis?: boolean;
  weeks: SkipWeekSummary[];
  lastWeekSummary: SkipWeekSummary;
}

export interface WorkerActionResult {
  ok: boolean;
  reason?: string;
  data?: unknown;
}

export interface WorkerErrorPayload {
  code: string;
  message: string;
  commandType?: WorkerCommandType;
}

// ---------------------------------------------------------------------------
// Worker -> Main Events
// ---------------------------------------------------------------------------

export type WorkerEvent =
  | ({
      type: 'READY';
      hasAutosave: boolean;
      slots: CareerSlotMetadata[];
      migratedFromV3: boolean;
    } & RequestMeta)
  | ({
      type: 'STATE_SNAPSHOT';
      state: unknown;
      lastId: number;
      globalRank: number;
      activeSlotId: CareerSlotId;
      actionResult?: WorkerActionResult;
    } & RequestMeta)
  | ({
      type: 'DAY_COMMITTED';
      state: unknown;
      day: number;
      week: number;
      pl: unknown;
      globalRank: number;
      milestonesUnlocked: Array<{ id: string; key: string; reward: number; day: number }>;
      newsAdded: StructuredNewsPayload[];
      crisisActive: boolean;
    } & RequestMeta)
  | ({
      type: 'CLOCK_TICK';
      clock: ClockTickPayload;
    })
  | ({
      type: 'FLIGHT_BUFFER';
      /**
       * Transferable Float32Array packed with FLIGHT_BUFFER_STRIDE = 6 floats per flight:
       * [lon, lat, bearingDeg, progress, flightIndex, isCargo]
       */
      buffer: Float32Array;
      count: number;
      minuteOfDay: number;
      day: number;
    })
  | ({
      type: 'SLOTS_LIST';
      slots: CareerSlotMetadata[];
    } & RequestMeta)
  | ({
      type: 'EXPORT_READY';
      bytes: ArrayBuffer;
      filename: string;
      mimeType: string;
      compressed: boolean;
    } & RequestMeta)
  | ({
      type: 'ROUTE_TIMETABLE_PREVIEW_RESULT';
    } & RouteTimetablePreviewPayload &
      RequestMeta)
  | ({
      type: 'ROUTE_PREVIEW_RESULT';
      fromCode: string;
      toCode: string;
      preview: unknown;
      estimate: unknown;
    } & RequestMeta)
  | ({
      type: 'ROUTE_ANALYSIS_RESULT';
      routeId: string;
      analysis: unknown;
    } & RequestMeta)
  | ({
      type: 'FIDS_RESULT';
      airportCode: string | null;
      rows: FidsRow[];
    } & RequestMeta)
  | ({
      type: 'FLIGHT_TELEMETRY_RESULT';
      flightIndex: number;
      telemetry: unknown | null;
    } & RequestMeta)
  | ({
      type: 'SKIP_PROGRESS';
      progress: SkipProgressPayload;
    } & RequestMeta)
  | ({
      type: 'SAVE_STATUS';
      status: SaveStatusEvent;
    } & RequestMeta)
  | ({
      type: 'ERROR';
      error: WorkerErrorPayload;
    } & RequestMeta)
  // Phase 2 Events
  | ({
      type: 'RIVAL_FLIGHT_BUFFER';
      /**
       * Transferable Float32Array packed with RIVAL_FLIGHT_BUFFER_STRIDE = 6 floats per flight:
       * [lon, lat, bearingDeg, progress, carrierTier, isCargo]
       */
      buffer: Float32Array;
      count: number;
      minuteOfDay: number;
      day: number;
    })
  | ({
      type: 'AIRPORT_INSPECTION_RESULT';
      airportCode: string;
      inspection: AirportInspectionPayload;
    } & RequestMeta)
  | ({
      type: 'BALANCE_SHEET_RESULT';
      statements: unknown;
    } & RequestMeta)
  | ({
      type: 'WORLD_INTEL_RESULT';
      intel: unknown;
    } & RequestMeta)
  | ({
      type: 'AIRLINE_DOSSIER_RESULT';
      rivalId: string;
      dossier: AirlineDossierPayload | null;
    } & RequestMeta);

export type WorkerEventType = WorkerEvent['type'];
