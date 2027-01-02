/**
 * SkyLine Central Zustand Store & Non-Reactive 60Hz Telemetry Registry.
 *
 * Hard Architectural Invariant 1:
 * - NEVER stores 60Hz flight coordinates inside Zustand reactive state.
 * - Uses an imperative subscriber registry (`subscribeFlightBuffer` / `getLatestFlightBuffer`)
 *   so `MapViewport` updates `deck.gl` `IconLayer` directly with ZERO React re-renders.
 * - Isolates `clock` (`day`, `week`, `year`, `month`, `dayOfMonth`, `minuteOfDay`, `paused`, `speed`)
 *   so only `<ClockText />` re-renders on `CLOCK_TICK`.
 * - Updates `gameState` and normalized lookup maps ONLY on `STATE_SNAPSHOT` / `DAY_COMMITTED`.
 * - Crises execute autonomously in the background via standing Crisis Management Policies
 *   without ever interrupting active modals or the simulation clock.
 */

import { create } from 'zustand';
import type {
  Aircraft,
  CorridorEvalResult,
  FinancialStatements,
  FlightTelemetry,
  GameState,
  NewsEntry,
  Rival,
  Route,
  RoutePreview,
} from '../sim/types';
import { pairKey } from '../sim/indexes';
import type {
  CareerSlotId,
  CareerSlotMetadata,
  SaveStatusEvent,
} from '../sim/persistence';
import {
  getLang,
  getTheme,
  setLang as applyDomLang,
  setTheme as applyDomTheme,
  t as translate,
  type Lang,
  type Theme,
  type TranslationParams,
} from '../i18n/i18n';
import {
  isMuted as getAudioMuted,
  playChime,
  playMilestone,
  toggleMute as toggleAudioMute,
} from '../audio/soundEngine';
import type {
  AirlineDossierPayload,
  AirportInspectionPayload,
  AllianceId,
  AncillaryUpdatePayload,
  AutomationUpdatePayload,
  CabinPayload,
  CargoTariffsPayload,
  CheckKind,
  ClockTickPayload,
  CrewRole,
  CrisisPolicyChoiceIndex,
  DryLeaseTermMonths,
  FidsRow,
  FidsScope,
  FleetGroupPayload,
  GateMode,
  GroundTier,
  HangarSize,
  LiveryUpdatePayload,
  MarketingScope,
  NewGameOptionsPayload,
  OverbookingPct,
  PartnershipTier,
  RmPolicy,
  RotationPayload,
  RouteFaresPayload,
  RouteTimetableAllocation,
  RouteTimetablePreviewPayload,
  SalaryTier,
  SeasonalProfile,
  SimSpeed,
  SkipProgressPayload,
  StationInvestmentKind,
  StructuredNewsPayload,
  SubsidiaryArchetype,
  SubsidiaryAutonomyPayload,
  WorkerCommand,
  WorkerEvent,
} from '../worker/protocol';
import type { DirectorId, FfpTierId, WaveId } from '../data/types';

// ---------------------------------------------------------------------------
// Exported Types
// ---------------------------------------------------------------------------

export type NavTab =
  | 'routes'
  | 'fleet'
  | 'ops'
  | 'gantt'
  | 'market'
  | 'finance'
  | 'world'
  | 'brand';

export type SheetSnap = 'peek' | 'half' | 'full';

export type ModalType =
  | 'cabin'
  | 'fare'
  | 'routeAnalysis'
  | 'routeStudio'
  | 'fids'
  | 'skipWeeks'
  | 'saves'
  | 'wizard'
  | 'news'
  | 'airlineDossier';

export interface RouteStudioModalPayload {
  fromCode?: string;
  toCode?: string;
  editRouteId?: string;
  preselectAircraftId?: string;
}

export interface ActiveModal {
  type: ModalType;
  payload?: Record<string, unknown> & RouteStudioModalPayload;
}

export type MapProjection = '2d' | '3d';
export type MapStyleId = 'light' | 'dark' | 'terrain';
export type LodMode = 'auto' | 'low' | 'balanced' | 'ultra';
export type AirportFilterId =
  | 'all'
  | 'hubs'
  | 'stol'
  | 'unserved'
  | 'stations'
  | 'slot1'
  | 'slot3';

export interface MapLayersState {
  network: boolean;
  rivals: boolean;
  rivalTraffic: boolean;
  demand: boolean;
  heatmap: boolean;
  range: boolean;
  weather: boolean;
  solar: boolean;
  hsr: boolean;
  airspace: boolean;
}

export interface MapFocusRequest {
  code?: string;
  routeId?: string;
  flightIndex?: number;
  lat?: number;
  lon?: number;
  zoom?: number;
  nonce: number;
}

export interface MapState {
  projection: MapProjection;
  style: MapStyleId;
  layers: MapLayersState;
  drawMode: boolean;
  drawOriginCode: string | null;
  airportFilter: AirportFilterId;
  lodMode: LodMode;
  showAllAirports: boolean;
  autoOpenPlanner: boolean;
  cursorCoords: { lat: number; lon: number } | null;
  focusRequest: MapFocusRequest | null;
}

export type ToastKind = 'info' | 'ok' | 'warn' | 'bad';

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
  createdAt: number;
}

export interface StationIndexEntry {
  routeCount: number;
  dailyDeps: number;
}

export interface RouteTimetablePreviewSlice {
  fromCode: string;
  toCode: string;
  data: RouteTimetablePreviewPayload | null;
  loading: boolean;
}

export interface RoutePreviewSlice {
  fromCode: string;
  toCode: string;
  preview: RoutePreview | null;
  estimate: CorridorEvalResult | null;
  loading: boolean;
}

export interface RouteAnalysisSlice {
  routeId: string;
  analysis: Record<string, unknown> | null;
  loading: boolean;
}

export interface FidsSlice {
  airportCode: string | null;
  scope?: FidsScope;
  rows: FidsRow[];
  loading: boolean;
}

export interface AirportInspectionSlice {
  airportCode: string;
  data: AirportInspectionPayload | null;
  loading: boolean;
}

export interface BalanceSheetSlice {
  statements: FinancialStatements | null;
  loading: boolean;
}

export interface WorldIntelSlice {
  intel: Record<string, unknown> | null;
  loading: boolean;
}

export interface AirlineDossierSlice {
  rivalId: string;
  data: AirlineDossierPayload | null;
  loading: boolean;
}

export interface RouteBuilderState {
  open: boolean;
  from: string;
  to: string;
}

// ---------------------------------------------------------------------------
// Non-Reactive 60Hz Flight Buffer Registry (Bypasses React & Zustand!)
// ---------------------------------------------------------------------------

export type FlightBufferListener = (
  buffer: Float32Array,
  count: number,
  minuteOfDay: number,
  day: number,
) => void;

export interface FlightBufferSnapshot {
  buffer: Float32Array;
  count: number;
  minuteOfDay: number;
  day: number;
}

let latestFlightBuffer: Float32Array = new Float32Array(0);
let latestFlightCount = 0;
let latestFlightMinuteOfDay = 420;
let latestFlightDay = 1;

const flightBufferListeners = new Set<FlightBufferListener>();

/**
 * Subscribe directly to worker Float32Array flight telemetry frames.
 * Called outside React render cycles for zero-overhead WebGL2 updates.
 */
export function subscribeFlightBuffer(cb: FlightBufferListener): () => void {
  flightBufferListeners.add(cb);
  if (latestFlightCount > 0) {
    cb(latestFlightBuffer, latestFlightCount, latestFlightMinuteOfDay, latestFlightDay);
  }
  return () => {
    flightBufferListeners.delete(cb);
  };
}

/** Read the latest packed flight telemetry buffer without subscribing. */
export function getLatestFlightBuffer(): FlightBufferSnapshot {
  return {
    buffer: latestFlightBuffer,
    count: latestFlightCount,
    minuteOfDay: latestFlightMinuteOfDay,
    day: latestFlightDay,
  };
}

/** Push a new transferred flight buffer frame to all imperative listeners. */
export function emitFlightBuffer(
  buffer: Float32Array,
  count: number,
  minuteOfDay: number,
  day: number,
): void {
  latestFlightBuffer = buffer;
  latestFlightCount = count;
  latestFlightMinuteOfDay = minuteOfDay;
  latestFlightDay = day;
  flightBufferListeners.forEach((cb) => {
    try {
      cb(buffer, count, minuteOfDay, day);
    } catch (err) {
      // Never let a single subscriber break telemetry delivery
      console.error('[flightBuffer listener error]', err);
    }
  });
}

// Non-reactive ambient global rival flight buffer registry (bypasses React/Zustand!)
let latestRivalFlightBuffer: Float32Array = new Float32Array(0);
let latestRivalFlightCount = 0;
let latestRivalFlightMinuteOfDay = 420;
let latestRivalFlightDay = 1;

const rivalFlightBufferListeners = new Set<FlightBufferListener>();

/** Subscribe directly to worker Float32Array ambient rival flight frames. */
export function subscribeRivalFlightBuffer(cb: FlightBufferListener): () => void {
  rivalFlightBufferListeners.add(cb);
  if (latestRivalFlightCount > 0) {
    cb(
      latestRivalFlightBuffer,
      latestRivalFlightCount,
      latestRivalFlightMinuteOfDay,
      latestRivalFlightDay,
    );
  }
  return () => {
    rivalFlightBufferListeners.delete(cb);
  };
}

/** Read the latest packed ambient rival flight buffer without subscribing. */
export function getLatestRivalFlightBuffer(): FlightBufferSnapshot {
  return {
    buffer: latestRivalFlightBuffer,
    count: latestRivalFlightCount,
    minuteOfDay: latestRivalFlightMinuteOfDay,
    day: latestRivalFlightDay,
  };
}

/** Push a new transferred ambient rival flight buffer frame to all imperative listeners. */
export function emitRivalFlightBuffer(
  buffer: Float32Array,
  count: number,
  minuteOfDay: number,
  day: number,
): void {
  latestRivalFlightBuffer = buffer;
  latestRivalFlightCount = count;
  latestRivalFlightMinuteOfDay = minuteOfDay;
  latestRivalFlightDay = day;
  rivalFlightBufferListeners.forEach((cb) => {
    try {
      cb(buffer, count, minuteOfDay, day);
    } catch (err) {
      console.error('[rivalFlightBuffer listener error]', err);
    }
  });
}

// ---------------------------------------------------------------------------
// Normalization Helpers (O(1) UI lookups on day/snapshot boundary)
// ---------------------------------------------------------------------------

interface NormalizedStateMaps {
  routesById: Record<string, Route>;
  routesByPair: Record<string, Route>;
  aircraftById: Record<string, Aircraft>;
  rivalsById: Record<string, Rival>;
  stationsByCode: Record<string, StationIndexEntry>;
}

function normalizeGameState(state: GameState | null): NormalizedStateMaps {
  const routesById: Record<string, Route> = {};
  const routesByPair: Record<string, Route> = {};
  const aircraftById: Record<string, Aircraft> = {};
  const rivalsById: Record<string, Rival> = {};
  const stationsByCode: Record<string, StationIndexEntry> = {};

  if (!state) {
    return { routesById, routesByPair, aircraftById, rivalsById, stationsByCode };
  }

  for (const r of state.routes || []) {
    routesById[r.id] = r;
    routesByPair[pairKey(r.from, r.to)] = r;

    if (!stationsByCode[r.from]) stationsByCode[r.from] = { routeCount: 0, dailyDeps: 0 };
    if (!stationsByCode[r.to]) stationsByCode[r.to] = { routeCount: 0, dailyDeps: 0 };
    stationsByCode[r.from].routeCount += 1;
    stationsByCode[r.to].routeCount += 1;
  }

  for (const ac of state.fleet || []) {
    aircraftById[ac.id] = ac;
    for (const asg of ac.assignments || []) {
      const r = routesById[asg.routeId];
      if (!r) continue;
      if (!stationsByCode[r.from]) stationsByCode[r.from] = { routeCount: 0, dailyDeps: 0 };
      if (!stationsByCode[r.to]) stationsByCode[r.to] = { routeCount: 0, dailyDeps: 0 };
      stationsByCode[r.from].dailyDeps += asg.freqPerDay || 0;
      stationsByCode[r.to].dailyDeps += asg.freqPerDay || 0;
    }
  }

  for (const rv of state.rivals || []) {
    rivalsById[rv.id] = rv;
  }

  return { routesById, routesByPair, aircraftById, rivalsById, stationsByCode };
}

// ---------------------------------------------------------------------------
// Store Shape
// ---------------------------------------------------------------------------

export interface SimStoreState {
  // Lifecycle & persistence
  ready: boolean;
  workerError: string | null;
  hasAutosave: boolean;
  migratedFromV3: boolean;
  activeSlotId: CareerSlotId;
  slots: CareerSlotMetadata[];
  saveStatus: SaveStatusEvent | null;

  // Isolated clock slice (updated on CLOCK_TICK; read only by <ClockText />)
  clock: ClockTickPayload;

  // Discrete simulation state (updated ONLY on STATE_SNAPSHOT / DAY_COMMITTED)
  gameState: GameState | null;
  lastId: number;
  globalRank: number;
  routesById: Record<string, Route>;
  routesByPair: Record<string, Route>;
  aircraftById: Record<string, Aircraft>;
  rivalsById: Record<string, Rival>;
  stationsByCode: Record<string, StationIndexEntry>;
  latestNews: StructuredNewsPayload[];

  // Async worker query slices
  routeTimetablePreview: RouteTimetablePreviewSlice | null;
  routePreview: RoutePreviewSlice | null;
  routeAnalysis: RouteAnalysisSlice | null;
  fids: FidsSlice | null;
  airportInspection: AirportInspectionSlice | null;
  balanceSheet: BalanceSheetSlice | null;
  worldIntel: WorldIntelSlice | null;
  airlineDossier: AirlineDossierSlice | null;
  skipProgress: SkipProgressPayload | null;
  trackedFlightTelemetry: FlightTelemetry | null;

  // UI view state
  activeTab: NavTab | null;
  drawerSheetSnap: SheetSnap;
  drawerWidth: number;
  selectedAirportCode: string | null;
  selectedRouteId: string | null;
  trackedFlightId: string | null;
  trackedFlightIndex: number | null;
  activeModal: ActiveModal | null;
  routeBuilder: RouteBuilderState;
  commandPaletteOpen: boolean;
  alertsOpen: boolean;
  mapState: MapState;
  lang: Lang;
  theme: Theme;
  muted: boolean;
  toasts: ToastItem[];

  // Worker lifecycle actions
  initWorker: () => void;
  disposeWorker: () => void;
  sendCommand: (cmd: WorkerCommand, transfer?: Transferable[]) => string;
  flushAutosave: () => void;

  // Simulation command helpers
  newGame: (options: NewGameOptionsPayload, slotId?: CareerSlotId) => void;
  loadSlot: (slotId: CareerSlotId) => void;
  saveSlot: (slotId: CareerSlotId, label?: string) => void;
  deleteSlot: (slotId: CareerSlotId) => void;
  listSlots: () => void;
  exportSave: (slotId?: CareerSlotId, label?: string) => void;
  importSave: (bytes: ArrayBuffer, targetSlot?: CareerSlotId) => void;
  setSpeed: (speed: SimSpeed) => void;
  togglePause: (paused?: boolean) => void;
  openRoute: (fromCode: string, toCode: string, fares?: RouteFaresPayload) => void;
  closeRoute: (routeId: string) => void;
  updateFares: (routeId: string, fares: RouteFaresPayload) => void;
  autoOptimizeFares: () => void;
  assignAircraft: (aircraftId: string, routeId: string, deltaFreq?: number, wave?: WaveId) => void;
  unassignAircraft: (aircraftId: string, routeId: string, freq?: number) => void;
  moveAircraftRoute: (aircraftId: string, oldRouteId: string, newRouteId: string, freq?: number) => void;
  buyAircraft: (typeId: string, qty: number, engineId?: string) => void;
  leaseAircraft: (typeId: string, engineId?: string, termMonths?: DryLeaseTermMonths) => void;
  wetLeaseAircraft: (typeId: string, weeks: number, engineId?: string) => void;
  sellAircraft: (aircraftId: string) => void;
  saleLeaseback: (aircraftId: string) => void;
  buyUsed: (usedId: string) => void;
  updateCabin: (aircraftId: string, cabin: CabinPayload, chargeRefit?: boolean) => void;
  saveCabinTemplate: (name: string, typeId: string, cabin: CabinPayload) => void;
  deleteCabinTemplate: (templateId: string) => void;
  applyCabinTemplate: (typeId: string, cabin: CabinPayload) => void;
  runCheck: (aircraftId: string, kind: CheckKind) => void;
  runMaintenance: (aircraftId: string) => void;
  maintainAllFleet: (thresholdPct?: number) => void;
  setMaintBudget: (pct: number) => void;
  upgradeStation: (
    airportCode: string,
    kind: 'ground' | 'gate' | 'lounge' | 'fastTrack',
    tier?: GroundTier | GateMode,
  ) => void;
  hireDirector: (directorId: DirectorId) => void;
  hireCrew: (role: CrewRole, count: number) => void;
  fireCrew: (role: CrewRole, count: number) => void;
  autoFillCrew: () => void;
  setCrewPolicy: (salaryTier?: SalaryTier, autoHire?: boolean) => void;
  signPartnership: (rivalId: string, tier: PartnershipTier) => void;
  takeLoan: (amount: number, termDays: number) => void;
  repayLoan: (loanId: string) => void;
  fuelHedge: (pct: number, weeks: number) => void;
  upgradeFfp: (name?: string, tier?: FfpTierId) => void;
  updateLivery: (livery: LiveryUpdatePayload) => void;
  updateBrand: (payload: {
    ancillary?: AncillaryUpdatePayload;
    ifeTier?: number;
    automation?: AutomationUpdatePayload;
    quickStartDismissed?: boolean;
  }) => void;
  previewRouteTimetable: (payload: {
    fromCode: string;
    toCode: string;
    fares?: Partial<RouteFaresPayload>;
    allocations: RouteTimetableAllocation[];
  }) => void;
  openRouteWithTimetable: (payload: {
    fromCode: string;
    toCode: string;
    fares?: Partial<RouteFaresPayload>;
    allocations: RouteTimetableAllocation[];
  }) => void;
  updateRouteTimetable: (payload: {
    routeId: string;
    fares?: Partial<RouteFaresPayload>;
    allocations: RouteTimetableAllocation[];
  }) => void;
  previewRoute: (payload: {
    fromCode: string;
    toCode: string;
    typeId?: string;
    freq?: number;
    engineId?: string;
    fares?: RouteFaresPayload;
    cabin?: CabinPayload;
  }) => void;
  skipWeeks: (weeks: number, pauseOnCrisis?: boolean) => void;
  cancelSkipWeeks: () => void;
  requestFids: (airportCode?: string, scope?: FidsScope) => void;
  requestRouteAnalysis: (routeId: string) => void;
  requestFlightTelemetry: (flightIndex: number) => void;
  // Phase 2 Commands
  convertP2F: (aircraftId: string) => void;
  createFleetGroup: (group: FleetGroupPayload) => void;
  updateFleetGroup: (groupId: string, patch: Partial<FleetGroupPayload>) => void;
  deleteFleetGroup: (groupId: string) => void;
  assignToFleetGroup: (aircraftIds: string[], groupId: string | null) => void;
  assignRotation: (aircraftId: string, rotation: RotationPayload) => void;
  removeRotation: (aircraftId: string, rotationId: string) => void;
  leaseSlots: (
    airportCode: string,
    hour: number,
    count: number,
    useSecondaryMarket?: boolean,
  ) => void;
  releaseSlots: (airportCode: string, hour: number, count: number) => void;
  coinvestTerminal: (airportCode: string, extraGates: number) => void;
  upgradeStationInvestment: (airportCode: string, kind: StationInvestmentKind) => void;
  setAircraftBase: (aircraftId: string, baseCode: string) => void;
  buildMroHangar: (airportCode: string, size: HangarSize, bays?: number) => void;
  runDCheck: (aircraftId: string) => void;
  buyoutLease: (aircraftId: string) => void;
  renewLease: (aircraftId: string, termMonths: DryLeaseTermMonths) => void;
  issueBond: (amount: number, termDays: number, couponApr?: number) => void;
  setRmPolicy: (routeId: string, rmPolicy: RmPolicy, overbookingPct: OverbookingPct) => void;
  setRouteSeasonalProfile: (routeId: string, profile: SeasonalProfile) => void;
  requestAirportInspection: (airportCode: string) => void;
  requestBalanceSheet: () => void;
  setRivalTrafficCap: (maxCount: number, enabled?: boolean) => void;
  // Phase 3 & 5 Commands
  joinAlliance: (allianceId: AllianceId) => void;
  leaveAlliance: () => void;
  acceptPsoTender: (tenderId: string) => void;
  signCharterBlock: (offerId: string, seatSharePct?: number) => void;
  bidCorporateRfp: (rfpId: string) => void;
  launchMarketing: (scope: MarketingScope, target: string, durationDays?: number) => void;
  createSubsidiary: (payload: {
    name: string;
    iata: string;
    hubCode: string;
    archetype: SubsidiaryArchetype;
    primaryColor?: string;
    secondaryColor?: string;
    logoId?: string;
    capitalUsd?: number;
  }) => void;
  addSubsidiaryRoute: (subsidiaryId: string, fromCode: string, toCode: string) => void;
  removeSubsidiaryRoute: (subsidiaryId: string, routeId: string) => void;
  updateSubsidiaryAutonomy: (subsidiaryId: string, autonomy: SubsidiaryAutonomyPayload) => void;
  setCrisisPolicy: (crisisId: string, choiceIdx: CrisisPolicyChoiceIndex) => void;
  requestAirlineDossier: (rivalId: string) => void;
  installColdChainKit: (aircraftId: string) => void;
  setCargoTariffs: (routeId: string, tariffs: CargoTariffsPayload) => void;
  requestFifthFreedom: (fromCode: string, toCode: string) => void;
  requestWorldIntel: () => void;

  // UI actions
  setActiveTab: (tab: NavTab | null) => void;
  toggleTab: (tab: NavTab) => void;
  setDrawerSheetSnap: (snap: SheetSnap) => void;
  setDrawerWidth: (width: number) => void;
  selectAirport: (code: string | null) => void;
  selectRoute: (routeId: string | null) => void;
  trackFlight: (flightId: string | null, flightIndex?: number | null) => void;
  openModal: (type: ModalType, payload?: ActiveModal['payload']) => void;
  closeModal: () => void;
  setRouteBuilder: (partial: Partial<RouteBuilderState>) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setAlertsOpen: (open: boolean) => void;
  updateMapState: (partial: Partial<MapState>) => void;
  toggleMapLayer: (layer: keyof MapLayersState) => void;
  toggleProjection: () => void;
  toggleDrawMode: (force?: boolean) => void;
  setDrawOriginCode: (code: string | null) => void;
  setAirportFilter: (filter: AirportFilterId) => void;
  setLodMode: (mode: LodMode) => void;
  requestMapFocus: (req: Omit<MapFocusRequest, 'nonce'>) => void;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  toggleMute: () => void;
  toast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
  clearSkipProgress: () => void;
}

// ---------------------------------------------------------------------------
// Module-scoped Worker Handle & Helpers
// ---------------------------------------------------------------------------

let workerInstance: Worker | null = null;
let requestCounter = 1;
let toastCounter = 1;
let focusNonce = 1;

const DEFAULT_CLOCK: ClockTickPayload = {
  day: 1,
  week: 1,
  year: 2026,
  month: 1,
  dayOfMonth: 1,
  minuteOfDay: 420,
  speed: 1,
  paused: true,
};

const DEFAULT_MAP_STATE: MapState = {
  projection: '2d',
  style: 'terrain',
  layers: {
    network: true,
    rivals: false,
    rivalTraffic: true,
    demand: false,
    heatmap: false,
    range: false,
    weather: false,
    solar: false,
    hsr: false,
    airspace: false,
  },
  drawMode: false,
  drawOriginCode: null,
  airportFilter: 'all',
  lodMode: 'auto',
  showAllAirports: false,
  autoOpenPlanner: false,
  cursorCoords: null,
  focusRequest: null,
};

function triggerBlobDownload(bytes: ArrayBuffer, filename: string, mimeType: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function formatActionError(reason: string | undefined, lang: Lang): string {
  if (!reason) return translate(lang, 'notEnoughCash');
  const translated = translate(lang, reason);
  return translated === reason ? reason : translated;
}

function toStructuredNews(entries: readonly NewsEntry[]): StructuredNewsPayload[] {
  return entries.map((entry) => {
    let params: Record<string, string | number> | undefined;
    if (entry.params) {
      params = {};
      for (const [k, v] of Object.entries(entry.params)) {
        params[k] = typeof v === 'boolean' ? String(v) : v;
      }
    }
    return {
      day: entry.day,
      key: entry.key,
      params,
      tr: entry.tr,
      en: entry.en,
    };
  });
}

// ---------------------------------------------------------------------------
// Zustand Store Creation
// ---------------------------------------------------------------------------

export const useSimStore = create<SimStoreState>((set, get) => {
  const sendCommand = (cmd: WorkerCommand, transfer?: Transferable[]): string => {
    const requestId = cmd.requestId ?? `req_${requestCounter++}`;
    const payload = { ...cmd, requestId } as WorkerCommand;
    if (!workerInstance) {
      get().initWorker();
    }
    if (workerInstance) {
      try {
        if (transfer && transfer.length > 0) {
          workerInstance.postMessage(payload, transfer);
        } else {
          workerInstance.postMessage(payload);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        set({ workerError: msg });
        get().toast(msg, 'bad');
      }
    }
    return requestId;
  };

  const handleWorkerEvent = (ev: WorkerEvent) => {
    switch (ev.type) {
      case 'READY': {
        set({
          ready: true,
          workerError: null,
          hasAutosave: ev.hasAutosave,
          slots: ev.slots,
          migratedFromV3: ev.migratedFromV3,
        });
        if (ev.migratedFromV3) {
          const lang = get().lang;
          get().toast(
            lang === 'tr'
              ? 'Eski kayıt IndexedDB Yuva 1’e taşındı.'
              : 'Legacy v3 save migrated to IndexedDB Slot 1.',
            'ok',
          );
        }
        // If no game is currently loaded, ensure StartupWizard opens.
        if (!get().gameState) {
          set({ activeModal: { type: 'wizard' } });
        }
        break;
      }

      case 'STATE_SNAPSHOT': {
        const nextState = (ev.state as GameState | null) ?? null;
        const normalized = normalizeGameState(nextState);
        const clockPatch: ClockTickPayload = nextState
          ? {
              day: nextState.clock.day,
              week: nextState.clock.week,
              year: nextState.clock.year,
              month: nextState.clock.month,
              dayOfMonth: nextState.clock.dayOfMonth,
              minuteOfDay: nextState.clock.minuteOfDay,
              speed: (nextState.clock.speed as SimSpeed) || 1,
              paused: !!nextState.clock.paused,
            }
          : get().clock;

        const prevModal = get().activeModal;

        set({
          gameState: nextState,
          lastId: ev.lastId,
          globalRank: ev.globalRank,
          activeSlotId: ev.activeSlotId,
          clock: clockPatch,
          ...normalized,
          latestNews: nextState?.newsLog ? toStructuredNews(nextState.newsLog.slice(0, 20)) : [],
          // Close wizard automatically once a game starts/loads; never clobber other modals!
          activeModal:
            nextState && prevModal?.type === 'wizard' ? null : prevModal,
        });

        if (ev.actionResult && !ev.actionResult.ok) {
          const lang = get().lang;
          if (ev.actionResult.reason === 'slotPoolExhausted') {
            const d = ev.actionResult.data as { secondaryPriceUsd?: number } | undefined;
            const price = d?.secondaryPriceUsd
              ? ` ($${Math.round(d.secondaryPriceUsd).toLocaleString('en-US')})`
              : '';
            get().toast(
              lang === 'tr'
                ? `Havuz slotu tükendi. İkincil piyasadan satın alabilirsiniz${price}.`
                : `Slot pool exhausted. Available on secondary market${price}.`,
              'warn',
            );
          } else {
            get().toast(formatActionError(ev.actionResult.reason, lang), 'warn');
          }
        }
        break;
      }

      case 'DAY_COMMITTED': {
        const nextState = (ev.state as GameState | null) ?? null;
        const normalized = normalizeGameState(nextState);
        const clockPatch: ClockTickPayload = nextState
          ? {
              day: nextState.clock.day,
              week: nextState.clock.week,
              year: nextState.clock.year,
              month: nextState.clock.month,
              dayOfMonth: nextState.clock.dayOfMonth,
              minuteOfDay: nextState.clock.minuteOfDay,
              speed: (nextState.clock.speed as SimSpeed) || 1,
              paused: !!nextState.clock.paused,
            }
          : get().clock;

        // Hard invariant: NEVER modify activeModal on DAY_COMMITTED.
        set({
          gameState: nextState,
          globalRank: ev.globalRank,
          clock: clockPatch,
          ...normalized,
          latestNews: nextState?.newsLog
            ? toStructuredNews(nextState.newsLog.slice(0, 20))
            : ev.newsAdded.length > 0
              ? [...ev.newsAdded, ...get().latestNews].slice(0, 20)
              : get().latestNews,
        });

        if (ev.milestonesUnlocked && ev.milestonesUnlocked.length > 0) {
          playMilestone();
          const lang = get().lang;
          for (const m of ev.milestonesUnlocked) {
            const msName = translate(lang, m.key);
            get().toast(
              msName === m.key
                ? m.key
                : translate(lang, 'milestoneUnlocked', {
                    name: msName,
                    reward: `$${Math.round(m.reward).toLocaleString('en-US')}`,
                  }),
              'ok',
            );
          }
        }
        break;
      }

      case 'CLOCK_TICK': {
        // Isolated slice update: only subscribers of `s.clock` re-render.
        set({ clock: ev.clock });
        break;
      }

      case 'FLIGHT_BUFFER': {
        // Bypasses React & Zustand completely!
        emitFlightBuffer(ev.buffer, ev.count, ev.minuteOfDay, ev.day);
        break;
      }

      case 'SLOTS_LIST': {
        set({
          slots: ev.slots,
          hasAutosave: ev.slots.some((s) => s.slotId === 'autosave'),
        });
        break;
      }

      case 'EXPORT_READY': {
        triggerBlobDownload(ev.bytes, ev.filename, ev.mimeType);
        const lang = get().lang;
        get().toast(
          lang === 'tr'
            ? `Kayıt dışa aktarıldı (${ev.filename}).`
            : `Save exported (${ev.filename}).`,
          'ok',
        );
        break;
      }

      case 'ROUTE_TIMETABLE_PREVIEW_RESULT': {
        const { type: _type, requestId: _reqId, ...data } = ev;
        set({
          routeTimetablePreview: {
            fromCode: data.fromCode,
            toCode: data.toCode,
            data,
            loading: false,
          },
        });
        break;
      }

      case 'ROUTE_PREVIEW_RESULT': {
        set({
          routePreview: {
            fromCode: ev.fromCode,
            toCode: ev.toCode,
            preview: (ev.preview as RoutePreview | null) ?? null,
            estimate: (ev.estimate as CorridorEvalResult | null) ?? null,
            loading: false,
          },
        });
        break;
      }

      case 'ROUTE_ANALYSIS_RESULT': {
        set({
          routeAnalysis: {
            routeId: ev.routeId,
            analysis: (ev.analysis as Record<string, unknown> | null) ?? null,
            loading: false,
          },
        });
        break;
      }

      case 'FIDS_RESULT': {
        set({
          fids: {
            airportCode: ev.airportCode,
            rows: ev.rows,
            loading: false,
          },
        });
        break;
      }

      case 'FLIGHT_TELEMETRY_RESULT': {
        if (get().trackedFlightIndex === ev.flightIndex || get().trackedFlightTelemetry) {
          const tel = (ev.telemetry as FlightTelemetry | null) ?? null;
          set({
            trackedFlightTelemetry: tel,
            ...(tel ? { trackedFlightId: tel.id } : {}),
          });
        }
        break;
      }

      case 'SKIP_PROGRESS': {
        set({ skipProgress: ev.progress });
        break;
      }

      case 'SAVE_STATUS': {
        set({ saveStatus: ev.status });
        if (ev.status.phase === 'error' && ev.status.error) {
          const lang = get().lang;
          get().toast(
            lang === 'tr'
              ? `Kayıt hatası: ${ev.status.error.message}`
              : `Save error: ${ev.status.error.message}`,
            'bad',
          );
        } else if (ev.status.phase === 'saved' && ev.status.slotId !== 'autosave') {
          get().toast(translate(get().lang, 'savedToast'), 'ok');
          // Refresh slots list metadata
          sendCommand({ type: 'LIST_SLOTS' });
        }
        break;
      }

      case 'RIVAL_FLIGHT_BUFFER': {
        // Bypasses React & Zustand completely!
        emitRivalFlightBuffer(ev.buffer, ev.count, ev.minuteOfDay, ev.day);
        break;
      }

      case 'AIRPORT_INSPECTION_RESULT': {
        set({
          airportInspection: {
            airportCode: ev.airportCode,
            data: ev.inspection,
            loading: false,
          },
        });
        break;
      }

      case 'BALANCE_SHEET_RESULT': {
        set({
          balanceSheet: {
            statements: (ev.statements as FinancialStatements | null) ?? null,
            loading: false,
          },
        });
        break;
      }

      case 'WORLD_INTEL_RESULT': {
        set({
          worldIntel: {
            intel: (ev.intel as Record<string, unknown> | null) ?? null,
            loading: false,
          },
        });
        break;
      }

      case 'AIRLINE_DOSSIER_RESULT': {
        set({
          airlineDossier: {
            rivalId: ev.rivalId,
            data: ev.dossier ?? null,
            loading: false,
          },
        });
        break;
      }

      case 'ERROR': {
        set({ workerError: ev.error.message });
        get().toast(ev.error.message, 'bad');
        break;
      }
    }
  };

  return {
    ready: false,
    workerError: null,
    hasAutosave: false,
    migratedFromV3: false,
    activeSlotId: 'autosave',
    slots: [],
    saveStatus: null,

    clock: DEFAULT_CLOCK,

    gameState: null,
    lastId: 1,
    globalRank: 1,
    routesById: {},
    routesByPair: {},
    aircraftById: {},
    rivalsById: {},
    stationsByCode: {},
    latestNews: [],

    routeTimetablePreview: null,
    routePreview: null,
    routeAnalysis: null,
    fids: null,
    airportInspection: null,
    balanceSheet: null,
    worldIntel: null,
    airlineDossier: null,
    skipProgress: null,
    trackedFlightTelemetry: null,

    activeTab: 'routes',
    drawerSheetSnap: 'half',
    drawerWidth: 382,
    selectedAirportCode: null,
    selectedRouteId: null,
    trackedFlightId: null,
    trackedFlightIndex: null,
    activeModal: { type: 'wizard' },
    routeBuilder: { open: false, from: 'LHR', to: 'JFK' },
    commandPaletteOpen: false,
    alertsOpen: false,
    mapState: DEFAULT_MAP_STATE,
    lang: getLang(),
    theme: getTheme(),
    muted: getAudioMuted(),
    toasts: [],

    initWorker: () => {
      if (workerInstance) return;
      if (typeof Worker === 'undefined') {
        set({ workerError: 'Web Workers are not supported in this browser.' });
        return;
      }
      try {
        workerInstance = new Worker(new URL('../worker/sim.worker.ts', import.meta.url), {
          type: 'module',
        });
        workerInstance.onmessage = (e: MessageEvent<WorkerEvent>) => {
          if (e.data && typeof e.data === 'object' && 'type' in e.data) {
            handleWorkerEvent(e.data);
          }
        };
        workerInstance.onerror = (err) => {
          const msg = err.message || 'Simulation worker crashed';
          set({ workerError: msg });
          get().toast(msg, 'bad');
        };
        sendCommand({ type: 'INIT', autoMigrateV3: true });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        set({ workerError: msg });
      }
    },

    disposeWorker: () => {
      if (workerInstance) {
        workerInstance.terminate();
        workerInstance = null;
      }
    },

    sendCommand,

    flushAutosave: () => {
      const { gameState, activeSlotId } = get();
      if (!gameState || !workerInstance) return;
      sendCommand({ type: 'SAVE_SLOT', slotId: activeSlotId });
    },

    newGame: (options, slotId = 'autosave') => {
      const targetDest = options.hubCode === 'LHR' ? 'JFK' : 'LHR';
      set({
        routeBuilder: { open: false, from: options.hubCode, to: targetDest },
        selectedAirportCode: options.hubCode,
        activeTab: 'routes',
        activeModal: null,
        airlineDossier: null,
      });
      sendCommand({ type: 'NEW_GAME', options, slotId });
      get().requestMapFocus({ code: options.hubCode, zoom: 3.5 });
      playChime();
    },

    loadSlot: (slotId) => {
      set({ activeModal: null });
      sendCommand({ type: 'LOAD_SLOT', slotId });
    },

    saveSlot: (slotId, label) => {
      sendCommand({ type: 'SAVE_SLOT', slotId, label });
    },

    deleteSlot: (slotId) => {
      sendCommand({ type: 'DELETE_SLOT', slotId });
    },

    listSlots: () => {
      sendCommand({ type: 'LIST_SLOTS' });
    },

    exportSave: (slotId, label) => {
      sendCommand({ type: 'EXPORT_SAVE', slotId, label });
    },

    importSave: (bytes, targetSlot = 'slot_1') => {
      sendCommand({ type: 'IMPORT_SAVE', bytes, targetSlot }, [bytes]);
    },

    setSpeed: (speed) => {
      set((s) => ({ clock: { ...s.clock, speed, paused: false } }));
      sendCommand({ type: 'SET_SPEED', speed });
    },

    togglePause: (paused) => {
      const next = paused ?? !get().clock.paused;
      set((s) => ({ clock: { ...s.clock, paused: next } }));
      sendCommand({ type: 'TOGGLE_PAUSE', paused: next });
    },

    openRoute: (fromCode, toCode, fares) => {
      sendCommand({ type: 'OPEN_ROUTE', fromCode, toCode, fares });
      playChime();
    },

    closeRoute: (routeId) => {
      if (get().selectedRouteId === routeId) set({ selectedRouteId: null });
      sendCommand({ type: 'CLOSE_ROUTE', routeId });
    },

    updateFares: (routeId, fares) => {
      sendCommand({ type: 'UPDATE_FARES', routeId, fares });
    },

    autoOptimizeFares: () => {
      sendCommand({ type: 'AUTO_OPTIMIZE_FARES' });
    },

    assignAircraft: (aircraftId, routeId, deltaFreq, wave) => {
      sendCommand({ type: 'ASSIGN_AIRCRAFT', aircraftId, routeId, deltaFreq, wave });
    },

    unassignAircraft: (aircraftId, routeId, freq) => {
      sendCommand({ type: 'UNASSIGN_AIRCRAFT', aircraftId, routeId, freq });
    },

    moveAircraftRoute: (aircraftId, oldRouteId, newRouteId, freq) => {
      sendCommand({ type: 'MOVE_AIRCRAFT_ROUTE', aircraftId, oldRouteId, newRouteId, freq });
    },

    buyAircraft: (typeId, qty, engineId) => {
      sendCommand({ type: 'BUY_AIRCRAFT', typeId, qty, engineId });
    },

    leaseAircraft: (typeId, engineId, termMonths) => {
      sendCommand({ type: 'LEASE_AIRCRAFT', typeId, engineId, termMonths });
    },

    wetLeaseAircraft: (typeId, weeks, engineId) => {
      sendCommand({ type: 'WET_LEASE_AIRCRAFT', typeId, weeks, engineId });
    },

    sellAircraft: (aircraftId) => {
      sendCommand({ type: 'SELL_AIRCRAFT', aircraftId });
    },

    saleLeaseback: (aircraftId) => {
      sendCommand({ type: 'SALE_LEASEBACK', aircraftId });
    },

    buyUsed: (usedId) => {
      sendCommand({ type: 'BUY_USED', usedId });
    },

    updateCabin: (aircraftId, cabin, chargeRefit) => {
      sendCommand({ type: 'UPDATE_CABIN', aircraftId, cabin, chargeRefit });
    },

    saveCabinTemplate: (name, typeId, cabin) => {
      sendCommand({ type: 'SAVE_CABIN_TEMPLATE', name, typeId, cabin });
    },

    deleteCabinTemplate: (templateId) => {
      sendCommand({ type: 'DELETE_CABIN_TEMPLATE', templateId });
    },

    applyCabinTemplate: (typeId, cabin) => {
      sendCommand({ type: 'APPLY_CABIN_TEMPLATE', typeId, cabin });
    },

    runCheck: (aircraftId, kind) => {
      sendCommand({ type: 'RUN_CHECK', aircraftId, kind });
    },

    runMaintenance: (aircraftId) => {
      sendCommand({ type: 'RUN_MAINTENANCE', aircraftId });
    },

    maintainAllFleet: (thresholdPct) => {
      sendCommand({ type: 'MAINTAIN_ALL_FLEET', thresholdPct });
    },

    setMaintBudget: (pct) => {
      sendCommand({ type: 'SET_MAINT_BUDGET', pct });
    },

    upgradeStation: (airportCode, kind, tier) => {
      sendCommand({ type: 'UPGRADE_STATION', airportCode, kind, tier });
    },

    hireDirector: (directorId) => {
      sendCommand({ type: 'HIRE_DIRECTOR', directorId });
    },

    hireCrew: (role, count) => {
      sendCommand({ type: 'HIRE_CREW', role, count });
    },

    fireCrew: (role, count) => {
      sendCommand({ type: 'FIRE_CREW', role, count });
    },

    autoFillCrew: () => {
      sendCommand({ type: 'AUTO_FILL_CREW' });
    },

    setCrewPolicy: (salaryTier, autoHire) => {
      sendCommand({ type: 'SET_CREW_POLICY', salaryTier, autoHire });
    },

    signPartnership: (rivalId, tier) => {
      sendCommand({ type: 'SIGN_PARTNERSHIP', rivalId, tier });
    },

    takeLoan: (amount, termDays) => {
      sendCommand({ type: 'TAKE_LOAN', amount, termDays });
    },

    repayLoan: (loanId) => {
      sendCommand({ type: 'REPAY_LOAN', loanId });
    },

    fuelHedge: (pct, weeks) => {
      sendCommand({ type: 'FUEL_HEDGE', pct, weeks });
    },

    upgradeFfp: (name, tier) => {
      sendCommand({ type: 'UPGRADE_FFP', name, tier });
    },

    updateLivery: (livery) => {
      sendCommand({ type: 'UPDATE_LIVERY', livery });
    },

    updateBrand: (payload) => {
      sendCommand({ type: 'UPDATE_BRAND', ...payload });
    },

    previewRouteTimetable: (payload) => {
      set({
        routeTimetablePreview: {
          fromCode: payload.fromCode,
          toCode: payload.toCode,
          data: get().routeTimetablePreview?.fromCode === payload.fromCode &&
            get().routeTimetablePreview?.toCode === payload.toCode
            ? get().routeTimetablePreview?.data ?? null
            : null,
          loading: true,
        },
      });
      sendCommand({ type: 'PREVIEW_ROUTE_TIMETABLE', ...payload });
    },

    openRouteWithTimetable: (payload) => {
      sendCommand({ type: 'OPEN_ROUTE_WITH_TIMETABLE', ...payload });
      playChime();
    },

    updateRouteTimetable: (payload) => {
      sendCommand({ type: 'UPDATE_ROUTE_TIMETABLE', ...payload });
      playChime();
    },

    previewRoute: (payload) => {
      set({
        routePreview: {
          fromCode: payload.fromCode,
          toCode: payload.toCode,
          preview: null,
          estimate: null,
          loading: true,
        },
      });
      sendCommand({ type: 'PREVIEW_ROUTE', ...payload });
    },

    skipWeeks: (weeks, pauseOnCrisis = true) => {
      set({ skipProgress: null, workerError: null });
      sendCommand({ type: 'SKIP_WEEKS', weeks, pauseOnCrisis });
    },

    cancelSkipWeeks: () => {
      sendCommand({ type: 'CANCEL_SKIP_WEEKS' });
    },

    requestFids: (airportCode, scope) => {
      set({
        fids: {
          airportCode: airportCode ?? null,
          scope,
          rows: get().fids?.rows ?? [],
          loading: true,
        },
      });
      sendCommand({ type: 'GET_FIDS', airportCode, scope });
    },

    requestRouteAnalysis: (routeId) => {
      set({
        routeAnalysis: {
          routeId,
          analysis: null,
          loading: true,
        },
      });
      sendCommand({ type: 'GET_ROUTE_ANALYSIS', routeId });
    },

    requestFlightTelemetry: (flightIndex) => {
      set({ trackedFlightIndex: flightIndex });
      sendCommand({ type: 'GET_FLIGHT_TELEMETRY', flightIndex });
    },

    // Phase 2 Commands
    convertP2F: (aircraftId) => {
      sendCommand({ type: 'CONVERT_P2F', aircraftId });
    },

    createFleetGroup: (group) => {
      sendCommand({ type: 'CREATE_FLEET_GROUP', group });
    },

    updateFleetGroup: (groupId, patch) => {
      sendCommand({ type: 'UPDATE_FLEET_GROUP', groupId, patch });
    },

    deleteFleetGroup: (groupId) => {
      sendCommand({ type: 'DELETE_FLEET_GROUP', groupId });
    },

    assignToFleetGroup: (aircraftIds, groupId) => {
      sendCommand({ type: 'ASSIGN_TO_FLEET_GROUP', aircraftIds, groupId });
    },

    assignRotation: (aircraftId, rotation) => {
      sendCommand({ type: 'ASSIGN_ROTATION', aircraftId, rotation });
    },

    removeRotation: (aircraftId, rotationId) => {
      sendCommand({ type: 'REMOVE_ROTATION', aircraftId, rotationId });
    },

    leaseSlots: (airportCode, hour, count, useSecondaryMarket) => {
      sendCommand({ type: 'LEASE_SLOTS', airportCode, hour, count, useSecondaryMarket });
    },

    releaseSlots: (airportCode, hour, count) => {
      sendCommand({ type: 'RELEASE_SLOTS', airportCode, hour, count });
    },

    coinvestTerminal: (airportCode, extraGates) => {
      sendCommand({ type: 'COINVEST_TERMINAL', airportCode, extraGates });
    },

    upgradeStationInvestment: (airportCode, kind) => {
      sendCommand({ type: 'UPGRADE_STATION_INVESTMENT', airportCode, kind });
    },

    setAircraftBase: (aircraftId, baseCode) => {
      sendCommand({ type: 'SET_AIRCRAFT_BASE', aircraftId, baseCode });
    },

    buildMroHangar: (airportCode, size, bays) => {
      sendCommand({ type: 'BUILD_MRO_HANGAR', airportCode, size, bays });
    },

    runDCheck: (aircraftId) => {
      sendCommand({ type: 'RUN_D_CHECK', aircraftId });
    },

    buyoutLease: (aircraftId) => {
      sendCommand({ type: 'BUYOUT_LEASE', aircraftId });
    },

    renewLease: (aircraftId, termMonths) => {
      sendCommand({ type: 'RENEW_LEASE', aircraftId, termMonths });
    },

    issueBond: (amount, termDays, couponApr) => {
      sendCommand({ type: 'ISSUE_BOND', amount, termDays, couponApr });
    },

    setRmPolicy: (routeId, rmPolicy, overbookingPct) => {
      sendCommand({ type: 'SET_RM_POLICY', routeId, rmPolicy, overbookingPct });
    },

    setRouteSeasonalProfile: (routeId, profile) => {
      sendCommand({ type: 'SET_ROUTE_SEASONAL_PROFILE', routeId, profile });
    },

    requestAirportInspection: (airportCode) => {
      set({
        airportInspection: {
          airportCode,
          data: get().airportInspection?.airportCode === airportCode
            ? get().airportInspection?.data ?? null
            : null,
          loading: true,
        },
      });
      sendCommand({ type: 'GET_AIRPORT_INSPECTION', airportCode });
    },

    requestBalanceSheet: () => {
      set({
        balanceSheet: {
          statements: get().balanceSheet?.statements ?? null,
          loading: true,
        },
      });
      sendCommand({ type: 'GET_BALANCE_SHEET' });
    },

    setRivalTrafficCap: (maxCount, enabled) => {
      sendCommand({ type: 'SET_RIVAL_TRAFFIC_CAP', maxCount, enabled });
    },

    // Phase 3 & 5 Commands
    joinAlliance: (allianceId) => {
      sendCommand({ type: 'JOIN_ALLIANCE', allianceId });
    },

    leaveAlliance: () => {
      sendCommand({ type: 'LEAVE_ALLIANCE' });
    },

    acceptPsoTender: (tenderId) => {
      sendCommand({ type: 'ACCEPT_PSO_TENDER', tenderId });
    },

    signCharterBlock: (offerId, seatSharePct) => {
      sendCommand({ type: 'SIGN_CHARTER_BLOCK', offerId, seatSharePct });
    },

    bidCorporateRfp: (rfpId) => {
      sendCommand({ type: 'BID_CORPORATE_RFP', rfpId });
    },

    launchMarketing: (scope, target, durationDays) => {
      sendCommand({ type: 'LAUNCH_MARKETING', scope, target, durationDays });
    },

    createSubsidiary: (payload) => {
      sendCommand({ type: 'CREATE_SUBSIDIARY', ...payload });
    },

    addSubsidiaryRoute: (subsidiaryId, fromCode, toCode) => {
      sendCommand({ type: 'ADD_SUBSIDIARY_ROUTE', subsidiaryId, fromCode, toCode });
    },

    removeSubsidiaryRoute: (subsidiaryId, routeId) => {
      sendCommand({ type: 'REMOVE_SUBSIDIARY_ROUTE', subsidiaryId, routeId });
    },

    updateSubsidiaryAutonomy: (subsidiaryId, autonomy) => {
      sendCommand({ type: 'UPDATE_SUBSIDIARY_AUTONOMY', subsidiaryId, autonomy });
    },

    setCrisisPolicy: (crisisId, choiceIdx) => {
      sendCommand({ type: 'SET_CRISIS_POLICY', crisisId, choiceIdx });
    },

    requestAirlineDossier: (rivalId) => {
      set({
        airlineDossier: {
          rivalId,
          data: get().airlineDossier?.rivalId === rivalId
            ? get().airlineDossier?.data ?? null
            : null,
          loading: true,
        },
      });
      sendCommand({ type: 'GET_AIRLINE_DOSSIER', rivalId });
    },

    installColdChainKit: (aircraftId) => {
      sendCommand({ type: 'INSTALL_COLD_CHAIN_KIT', aircraftId });
    },

    setCargoTariffs: (routeId, tariffs) => {
      sendCommand({ type: 'SET_CARGO_TARIFFS', routeId, tariffs });
    },

    requestFifthFreedom: (fromCode, toCode) => {
      sendCommand({ type: 'REQUEST_FIFTH_FREEDOM', fromCode, toCode });
    },

    requestWorldIntel: () => {
      set({
        worldIntel: {
          intel: get().worldIntel?.intel ?? null,
          loading: true,
        },
      });
      sendCommand({ type: 'GET_WORLD_INTEL' });
    },

    // UI Actions
    setActiveTab: (tab) => set({ activeTab: tab }),

    toggleTab: (tab) => {
      set((s) => ({
        activeTab: s.activeTab === tab ? null : tab,
        drawerSheetSnap: s.activeTab === tab ? s.drawerSheetSnap : 'half',
      }));
    },

    setDrawerSheetSnap: (snap) => set({ drawerSheetSnap: snap }),

    setDrawerWidth: (width) =>
      set({ drawerWidth: Math.max(300, Math.min(820, Math.round(width))) }),

    selectAirport: (code) => {
      set({
        selectedAirportCode: code,
        ...(code ? { trackedFlightId: null, trackedFlightIndex: null, trackedFlightTelemetry: null } : {}),
      });
    },

    selectRoute: (routeId) => set({ selectedRouteId: routeId }),

    trackFlight: (flightId, flightIndex = null) => {
      set({
        trackedFlightId: flightId,
        trackedFlightIndex: flightIndex,
        ...(flightId ? { selectedAirportCode: null } : { trackedFlightTelemetry: null }),
      });
      if (flightIndex !== null && flightIndex >= 0) {
        sendCommand({ type: 'GET_FLIGHT_TELEMETRY', flightIndex });
      }
    },

    openModal: (type, payload) => {
      set({ activeModal: { type, payload }, alertsOpen: false, commandPaletteOpen: false });
    },

    closeModal: () => set({ activeModal: null }),

    setRouteBuilder: (partial) =>
      set((s) => ({ routeBuilder: { ...s.routeBuilder, ...partial } })),

    setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

    setAlertsOpen: (open) => set({ alertsOpen: open }),

    updateMapState: (partial) =>
      set((s) => ({ mapState: { ...s.mapState, ...partial } })),

    toggleMapLayer: (layer) =>
      set((s) => ({
        mapState: {
          ...s.mapState,
          layers: {
            ...s.mapState.layers,
            [layer]: !s.mapState.layers[layer],
          },
        },
      })),

    toggleProjection: () =>
      set((s) => ({
        mapState: {
          ...s.mapState,
          projection: s.mapState.projection === '2d' ? '3d' : '2d',
        },
      })),

    toggleDrawMode: (force) =>
      set((s) => {
        const next = force ?? !s.mapState.drawMode;
        return {
          mapState: {
            ...s.mapState,
            drawMode: next,
            drawOriginCode: next ? s.mapState.drawOriginCode : null,
          },
        };
      }),

    setDrawOriginCode: (code) =>
      set((s) => ({ mapState: { ...s.mapState, drawOriginCode: code } })),

    setAirportFilter: (filter) =>
      set((s) => ({ mapState: { ...s.mapState, airportFilter: filter } })),

    setLodMode: (mode) =>
      set((s) => ({ mapState: { ...s.mapState, lodMode: mode } })),

    requestMapFocus: (req) =>
      set((s) => ({
        mapState: {
          ...s.mapState,
          focusRequest: { ...req, nonce: focusNonce++ },
        },
      })),

    setLang: (lang) => {
      applyDomLang(lang);
      set({ lang });
    },

    setTheme: (theme) => {
      applyDomTheme(theme);
      set((s) => ({
        theme,
        mapState: {
          ...s.mapState,
          style:
            s.mapState.style === 'terrain'
              ? 'terrain'
              : theme === 'dark'
                ? 'dark'
                : 'light',
        },
      }));
    },

    toggleMute: () => {
      const next = toggleAudioMute();
      set({ muted: next });
    },

    toast: (message, kind = 'info') => {
      const id = toastCounter++;
      const item: ToastItem = { id, message, kind, createdAt: Date.now() };
      set((s) => ({ toasts: [...s.toasts.slice(-4), item] }));
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((tItem) => tItem.id !== id) }));
      }, 3400);
    },

    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((tItem) => tItem.id !== id) })),

    clearSkipProgress: () => set({ skipProgress: null }),
  };
});

// ---------------------------------------------------------------------------
// Fine-Grained Selector Hooks
// ---------------------------------------------------------------------------

export const useClock = () => useSimStore((s) => s.clock);
export const useGameState = () => useSimStore((s) => s.gameState);
export const useActiveTab = () => useSimStore((s) => s.activeTab);
export const useActiveModal = () => useSimStore((s) => s.activeModal);
export const useAirlineDossier = () => useSimStore((s) => s.airlineDossier);
export const useMapState = () => useSimStore((s) => s.mapState);
export const useLang = () => useSimStore((s) => s.lang);
export const useTheme = () => useSimStore((s) => s.theme);
export const useRoute = (id: string | null | undefined) =>
  useSimStore((s) => (id ? s.routesById[id] : undefined));
export const useAircraft = (id: string | null | undefined) =>
  useSimStore((s) => (id ? s.aircraftById[id] : undefined));
export const useRival = (id: string | null | undefined) =>
  useSimStore((s) => (id ? s.rivalsById[id] : undefined));
export const useT = () => {
  const lang = useSimStore((s) => s.lang);
  return (key: string, params?: TranslationParams) => translate(lang, key, params);
};
