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
export type OpportunityScope = 'hub' | 'all' | 'cargo';
export type CateringMode = 'paid' | 'light' | 'full';

export interface RouteFaresPayload {
  eco: number;
  biz: number;
  first: number;
}

export interface CabinPayload {
  eco: number;
  biz: number;
  first: number;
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

export interface NewGameOptionsPayload {
  name: string;
  iata: string;
  color: string;
  hubCode: string;
  difficulty: Difficulty;
  aiCount?: number;
  startYear?: number;
}

export interface LiveryUpdatePayload {
  primary?: string;
  secondary?: string;
  pattern?: LiveryPatternId | string;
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
  | ({ type: 'LEASE_AIRCRAFT'; typeId: string; engineId?: string } & RequestMeta)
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
  | ({ type: 'SCAN_OPPORTUNITIES'; scope?: OpportunityScope; limit?: number } & RequestMeta)
  | ({ type: 'PREVIEW_ROUTE'; fromCode: string; toCode: string; typeId?: string; freq?: number; engineId?: string; fares?: RouteFaresPayload; cabin?: CabinPayload } & RequestMeta)
  | ({ type: 'SKIP_WEEKS'; weeks: number; pauseOnCrisis?: boolean } & RequestMeta)
  | ({ type: 'RESOLVE_CRISIS'; choiceId: string } & RequestMeta)
  | ({ type: 'GET_FIDS'; airportCode?: string } & RequestMeta)
  | ({ type: 'GET_ROUTE_ANALYSIS'; routeId: string } & RequestMeta)
  | ({ type: 'GET_FLIGHT_TELEMETRY'; flightIndex: number } & RequestMeta);

export type WorkerCommandType = WorkerCommand['type'];

// ---------------------------------------------------------------------------
// Worker -> Main Shared Payload Types
// ---------------------------------------------------------------------------

/**
 * Flight buffer binary stride (Float32 values per flight):
 * [lon, lat, bearingDeg, progress, flightIndex, isCargo]
 */
export const FLIGHT_BUFFER_STRIDE = 6;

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

export interface OpportunityRow {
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
  isPlayer: boolean;
  flightIndex: number | null;
}

export interface SkipProgressPayload {
  completedWeeks: number;
  totalWeeks: number;
  currentWeek: number;
  done: boolean;
  crisisHit: boolean;
  lastWeekSummary: {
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
  };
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
      type: 'OPPORTUNITIES_RESULT';
      scope: OpportunityScope;
      opportunities: OpportunityRow[];
    } & RequestMeta)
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
    } & RequestMeta);

export type WorkerEventType = WorkerEvent['type'];
