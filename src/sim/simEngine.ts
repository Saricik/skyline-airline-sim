/**
 * Complete typed SkyLine Simulation Engine (`SimEngine`).
 *
 * Pure TypeScript domain core — ZERO react, react-dom, DOM, or window.FL imports.
 * Ports all audited aviation economics from legacy `js/sim.js` while applying Phase 1.2 fixes:
 *  - O(1) incremental `SimIndexes` (eliminates O((F*A)^2 * R) and O(5233 * R) scans)
 *  - Unified multinomial logit kernel (`evaluateCorridorEconomics` / `previewCorridorFares`)
 *  - Multi-hub 1-stop O&D transfer solver (`solveMultiHubTransfers`) removing `seenPairs` lock
 *  - Explicit per-variant engine compatibility & EIS production window gating (`inProductionFrom/To`)
 *  - Realistic multi-month OEM delivery lead times (`GAME_CONSTANTS.OEM_DELIVERY_DAYS_*`)
 *  - Realistic `2–5 day` `groundedDays` cabin refit downtime (`computeRefitGroundedDays`)
 *  - Removed `TOP_HUBS.slice(0, 80)` AI expansion lock across all 5,233 airports
 *  - Structured `{ key, params, day, category }` milestone & news payloads (zero `window.FL.t`)
 *  - CompiledSchedule + zero-alloc `Float32Array` flight telemetry buffer
 */

import {
  AIRCRAFT_MAP as RAW_AIRCRAFT_MAP,
  AIRCRAFT_TYPES as RAW_AIRCRAFT_TYPES,
  isAircraftInProduction,
} from '../data/aircraft';
import {
  ENGINE_MAP as RAW_ENGINE_MAP,
  FALLBACK_ENGINE,
  getDefaultEngineIdForType,
  getEngineOptionsForType,
  isEngineCompatible,
} from '../data/engines';
import type { AircraftType, Airport } from '../data/types';
import {
  AIRPORT_MAP as RAW_AIRPORT_MAP,
  AIRPORTS as RAW_AIRPORTS,
  CRISES,
  CURRENCIES,
  DIRECTORS,
  FFP_TIERS,
  GAME_CONSTANTS,
  getAirportElevationM,
  getHsrCorridor,
  HSR_CORRIDORS,
  LOCAL_EVENTS,
  METRO_GROUPS,
  MILESTONES,
} from '../data/worldData';
import {
  getHistoricalEra,
  isAircraftAvailableInYear,
  type HistoricalEraId,
} from '../data/eras/eras';
import {
  canJoinAlliance,
  createDefaultAlliances,
  getAllianceForCarrier,
  joinAlliance as joinAllianceFn,
  leaveAlliance as leaveAllianceFn,
  type AllianceId,
  type AllianceState,
} from './alliances';
import {
  computeDetouredGreatCircle,
  DEFAULT_RESTRICTION_ZONES,
  evaluateAirFreedom,
  type AirFreedomCheckResult,
  type AirspaceRestrictionZone,
  type DetourArcResult,
} from './airspace';
import {
  getColdChainKitQuote,
  getReferenceCargoTariffs,
  type CargoTariffsPerKg,
} from './cargo';
import {
  generateCharterOffers,
  generateCorporateRfps,
  generatePsoTenders,
  type CharterBlockOffer,
  type CorporateRfp,
  type PsoTender,
} from './contracts';
import {
  addSubsidiaryRoute as addSubsidiaryRouteFn,
  createMarketingCampaign,
  createSubsidiary as createSubsidiaryFn,
  quoteMarketingCampaign,
  removeSubsidiaryRoute as removeSubsidiaryRouteFn,
  stepMarketingCampaigns,
  SUBSIDIARY_ARCHETYPE_SPECS,
  tickSubsidiaryAI,
  type AirlineSubsidiary,
  type MarketingCampaign,
  type MarketingScope,
  type SubsidiaryArchetype,
  type SubsidiaryAutonomy,
} from './subsidiaries';
import {
  createDefaultCrisisPolicies,
  getCrisisPolicyChoice,
  type CrisisLogEntry,
  type CrisisPolicyChoiceIndex,
} from './crisisPolicy';
import {
  CURFEW_AIRPORTS,
  evaluateNightCurfew,
  getSeasonalProfileMultiplier,
} from './curfew';
import {
  computeStationInvestmentBenefits,
  createDefaultStationInvestment,
  getStationInvestmentQuote,
  type StationInvestmentKind,
  type StationInvestmentState,
} from './stationInvestments';
import {
  createInitialRegionalEconomy,
  generateUpcomingMegaEvents,
  getForecastWithinDays,
  stepRegionalEconomy,
  type MacroRegionKey,
  type ProceduralWorldEvent,
  type RegionCycleState,
} from './worldEconomy';
import {
  computeBondTerms,
  computeDryLeaseMonthly,
  computeFinancialStatements,
  computeLeaseBuyoutQuote,
  getLeaseTermSummary,
} from './accounting';
import {
  cabinPreset,
  computeRefitCost,
  computeRefitGroundedDays,
  distanceTemplate,
  effectiveCabinUnits,
  evaluateCabinSpec,
  getDistanceTier,
  lavatoryUnitsDelta,
  normalizeCabin,
  sizeCategory,
} from './cabin';
import { computeAircraftCrewPlan, getCrewRequirements, getPilotCategory } from './crew';
import {
  computeMetroCatchBoost,
  finalizeRouteDayStats,
  getAncPerPax,
  getAncSatDelta,
  getBaseCargoDemandTon,
  getBaseDemand,
  getEventDemandMult,
  getFfpTierObj,
  getReferenceFares,
  getWeatherMult,
  evaluateCorridorEconomics,
  previewCorridorFares,
  segUtility,
  solveMultiHubTransfers,
  type LegDailyStats,
  type SpokeEdge,
} from './demand';
import {
  createGlobalEcosystem,
  getAirportFids,
  getAirportRealTraffic,
  sampleRivalFlightsBuffer,
  tickEcosystemHybridLod,
  type GlobalEcosystemRuntime,
} from './ecosystem';
import { haversineKm } from './geo';
import { pairKey, SimIndexes } from './indexes';
import {
  computeMarketLeakageBreakdown,
  getHsrCompetition,
  getMetroSiblings,
} from './itinerary';
import {
  computeCheckQuote,
  computeFleetCommonality,
  computeHangarBuildQuote,
  D_CHECK_INTERVAL_FH,
  hasEligibleMroHangar,
} from './mro';
import {
  computeOemStanding,
  computeTakeoffPerformance,
  getP2FConversionQuote,
} from './performance';
import {
  applyFleetGroupPolicy,
  buildTriangleRotation,
  buildWPatternRotation,
  createFleetGroup,
  validateRotation,
} from './rotations';
import {
  computeTerminalCoInvestQuote,
  createSlotPortfolio,
  evaluateSlotCompliance8020,
  getAirportSlotLevel,
  getHourlyMovementCapacity,
  getHourlySlotAvailability,
  getSlotLeasePrice,
  reclaimUnusedSlots8020,
} from './slots';
import {
  compileSchedule,
  buildFlightTelemetry,
  FLIGHT_BUFFER_STRIDE,
  sampleActiveFlightsBuffer,
} from './telemetry';
import {
  findNextNonOverlappingStart,
  intervalsOverlap24h,
  normalizeHour24,
  validateSchedule24h,
  type TimeBlock24h,
} from './timetable';
import {
  areWavesSynced,
  computeGateAssignmentOutcome,
  computeSectorOpsCharges,
  computeTurnaroundBreakdown,
  getAirportCongestion,
  getAirportTraffic,
  getRouteGateMode,
  getRouteGroundTier,
  getStationGateMode,
  MAX_DAILY_H,
  MAX_DAILY_H_ULH,
  roundTripHours,
  VALID_WAVES,
} from './turnaround';
import { BUSINESS_MODEL_SPECS } from './types';
import type {
  ActiveCrisis,
  ActiveFlight,
  Aircraft,
  AircraftOrder,
  AircraftTypeRef,
  AirlineBusinessModel,
  AirportRef,
  AirportTraffic,
  AncillaryConfig,
  AutomationConfig,
  CabinConfig,
  CabinTemplate,
  CompiledSchedule,
  CorporateBond,
  CorridorEvalInput,
  CorridorEvalResult,
  CrewPlan,
  CrewRequirements,
  DepartureBoardRow,
  Difficulty,
  DryLeaseTermMonths,
  EngineSpecRef,
  FfpTierId,
  FinancialStatements,
  FleetCommonalityResult,
  FleetGroup,
  FlightTelemetry,
  FuelHedge,
  GameState,
  GateMode,
  GroundHandlingTier,
  LeaseBuyoutQuote,
  Loan,
  MarketLeakageBreakdown,
  MroHangar,
  NewsEntry,
  OemStanding,
  OverbookingPct,
  P2FConversionQuote,
  PartnershipTier,
  PilotCategory,
  PLStatement,
  Rival,
  RivalOnPair,
  RmPolicy,
  RotationChain,
  Route,
  RouteFares,
  RoutePreview,
  SalaryTier,
  SeasonalProfile,
  SlotPortfolio,
  TakeoffPerformanceResult,
  UsedAircraft,
  WaveId,
  WeeklyHistoryEntry as WeeklySummary,
} from './types';

// Safe read-only bridges between `src/data/types.ts` (readonly tuples) and `src/sim/types.ts`
const AIRPORTS_LIST = RAW_AIRPORTS as readonly Airport[];
const AIRPORT_MAP = RAW_AIRPORT_MAP as unknown as Record<string, AirportRef>;
const AIRCRAFT_TYPES_DATA = RAW_AIRCRAFT_TYPES as readonly AircraftType[];
const AIRCRAFT_MAP_DATA = RAW_AIRCRAFT_MAP as Readonly<Record<string, AircraftType>>;
const AIRCRAFT_MAP = RAW_AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>;
const ENGINE_MAP = RAW_ENGINE_MAP as Readonly<Record<string, EngineSpecRef>>;

const MAX_NEWS_LOG = 40;
const MAX_HISTORY_DAYS = 90;
const MAX_WEEKLY_HISTORY = 40;

export interface NewGameOptions {
  name?: string;
  iata?: string;
  color?: string;
  hubCode?: string;
  difficulty?: Difficulty;
  aiCount?: number;
  startYear?: number;
  startEra?: HistoricalEraId;
  openSkiesSandbox?: boolean;
  businessModel?: AirlineBusinessModel;
  logoId?: string;
}

export interface AlertItem {
  kind: 'info' | 'warn' | 'bad' | 'ok';
  tab: string;
  key: string;
  params: Record<string, string | number>;
}

export interface UnlockedMilestone {
  id: string;
  key: string;
  reward: number;
  day: number;
}

export interface DeepDayResult {
  day: number;
  week: number;
  pl: PLStatement | null;
  macroIndex: number;
  eventsAdded: NewsEntry[];
  crisisHit: boolean;
}

export interface SimulateDayResult {
  pl: PLStatement;
  legStats: Record<string, LegDailyStats>;
  milestonesUnlocked: UnlockedMilestone[];
  newsAdded: NewsEntry[];
}

export interface SimEngineOptions {
  rng?: () => number;
  onMilestone?: (unlocked: UnlockedMilestone[]) => void;
}

function getEnginesForTypeRef(tp: AircraftTypeRef | null | undefined): EngineSpecRef[] {
  if (!tp) return [FALLBACK_ENGINE];
  const full = AIRCRAFT_MAP_DATA[tp.id];
  if (full) return getEngineOptionsForType(full);
  return [FALLBACK_ENGINE];
}

function defaultEngineId(tp: AircraftTypeRef | null | undefined): string {
  if (!tp) return 'std';
  return getDefaultEngineIdForType(tp.id);
}

function getEngineSpec(
  acOrTypeId: Aircraft | AircraftTypeRef | string | null | undefined,
  engineId?: string | null
): EngineSpecRef {
  let tp: AircraftTypeRef | null = null;
  let engId = engineId || null;

  if (acOrTypeId && typeof acOrTypeId === 'object') {
    if ('typeId' in acOrTypeId && acOrTypeId.typeId) {
      tp = AIRCRAFT_MAP[acOrTypeId.typeId] ?? null;
      if (!engId) engId = acOrTypeId.engineId || null;
    } else if ('category' in acOrTypeId) {
      tp = acOrTypeId;
    }
  } else if (typeof acOrTypeId === 'string') {
    if (AIRCRAFT_MAP[acOrTypeId]) tp = AIRCRAFT_MAP[acOrTypeId];
    else if (!engId && ENGINE_MAP[acOrTypeId]) return ENGINE_MAP[acOrTypeId];
  }

  if (tp) {
    const compatible = getEnginesForTypeRef(tp);
    if (engId) {
      const found = compatible.find((e) => e.id === engId);
      if (found) return found;
    }
    if (compatible.length > 0) return compatible[0];
  }

  if (engId && ENGINE_MAP[engId]) return ENGINE_MAP[engId];
  return FALLBACK_ENGINE;
}

function pickStarterTypeForRunway(
  diff: Difficulty,
  runwayM: number,
  businessModel: AirlineBusinessModel = 'full_service'
): string {
  const spec = BUSINESS_MODEL_SPECS[businessModel] ?? BUSINESS_MODEL_SPECS.full_service;
  const rw = typeof runwayM === 'number' ? runwayM : 3000;

  if (businessModel === 'cargo') {
    const primary = AIRCRAFT_MAP[spec.starterAircraftId];
    if (rw >= 1600 && primary && primary.minRunwayM <= rw) return primary.id;
    if (AIRCRAFT_MAP.atr72f) return 'atr72f';
    return primary?.id ?? 'b738f';
  }

  if (businessModel === 'regional') {
    if (rw < 1600) {
      return AIRCRAFT_MAP.atr72 ? 'atr72' : spec.starterAircraftId;
    }
    const primary = AIRCRAFT_MAP[spec.starterAircraftId];
    if (primary && primary.minRunwayM <= rw) return primary.id;
    return AIRCRAFT_MAP.atr72 ? 'atr72' : 'e195e2';
  }

  if (businessModel === 'ulcc') {
    const primary = AIRCRAFT_MAP[spec.starterAircraftId];
    if (primary && primary.minRunwayM <= rw) return primary.id;
    for (const id of ['a320neo', 'b738', 'e195e2', 'atr72']) {
      const tp = AIRCRAFT_MAP[id];
      if (tp && tp.minRunwayM <= rw) return id;
    }
    return 'atr72';
  }

  // full_service default
  const baseId = diff === 'hard' ? 'e195e2' : spec.starterAircraftId || 'a320neo';
  const baseTp = AIRCRAFT_MAP[baseId];
  if (baseTp && baseTp.minRunwayM <= rw) return baseId;
  const order = ['e195e2', 'crj900', 'atr72'];
  for (const id of order) {
    const tp = AIRCRAFT_MAP[id];
    if (tp && tp.minRunwayM <= rw) return id;
  }
  return 'atr72';
}

function randomReg(iata: string, rng: () => number): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suf = '';
  for (let i = 0; i < 3; i++) {
    suf += letters[Math.floor(rng() * letters.length)];
  }
  const clean = (iata || 'SL').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'SL';
  return (clean === 'TK' || clean === 'TR' ? 'TC-' : `${clean}-`) + suf;
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class SimEngine {
  public state: GameState | null = null;
  public lastId = 100;
  public readonly indexes = new SimIndexes();
  public ecosystem: GlobalEcosystemRuntime | null = null;
  public onMilestone?: (unlocked: UnlockedMilestone[]) => void;

  // Phase 3 Living World runtime state
  public startEra: HistoricalEraId = '2026';
  public openSkiesSandbox = false;
  public alliances: AllianceState[] = createDefaultAlliances();
  public regionalEconomy: Record<MacroRegionKey, RegionCycleState> = createInitialRegionalEconomy();
  public upcomingEvents: ProceduralWorldEvent[] = [];
  public psoTenders: PsoTender[] = [];
  public acceptedPsoIds = new Set<string>();
  public charterOffers: CharterBlockOffer[] = [];
  public signedCharterIds = new Set<string>();
  public corporateRfps: CorporateRfp[] = [];
  public activeRfpIds = new Set<string>();
  public marketingCampaigns: MarketingCampaign[] = [];
  public subsidiaries: AirlineSubsidiary[] = [];
  public airspaceZones: AirspaceRestrictionZone[] = DEFAULT_RESTRICTION_ZONES.slice();
  public fifthFreedomPermits = new Set<string>();
  public cargoTariffsByRoute = new Map<string, CargoTariffsPerKg>();
  public coldChainAircraftIds = new Set<string>();

  private readonly rng: () => number;
  private compiledSchedule: CompiledSchedule | null = null;
  private scheduleDirty = true;
  private lastCabinError: string | null = null;
  private pendingNews: NewsEntry[] = [];

  constructor(options: SimEngineOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.onMilestone = options.onMilestone;
  }

  public nextId(prefix = 'id'): string {
    this.lastId += 1;
    return `${prefix}_${this.lastId}`;
  }

  public getLastCabinError(): string | null {
    return this.lastCabinError;
  }

  public markScheduleDirty(): void {
    this.scheduleDirty = true;
    if (this.state) {
      this.syncSlotPortfolios();
    }
  }

  public getCompiledSchedule(): CompiledSchedule | null {
    if (!this.state) return null;
    if (this.scheduleDirty || !this.compiledSchedule) {
      this.compiledSchedule = compileSchedule(this.state, this.indexes, AIRPORT_MAP, AIRCRAFT_MAP);
      this.scheduleDirty = false;
    }
    return this.compiledSchedule;
  }

  /**
   * Sample active airborne flights directly into a pre-allocated Float32Array.
   * Zero per-frame allocations & zero trig when schedule is clean.
   */
  public sampleFlightBuffer(outBuffer: Float32Array): { count: number; minuteOfDay: number; day: number } {
    if (!this.state) return { count: 0, minuteOfDay: 360, day: 1 };
    const compiled = this.getCompiledSchedule();
    if (!compiled || compiled.legCount === 0) {
      return { count: 0, minuteOfDay: this.state.clock.minuteOfDay, day: this.state.clock.day };
    }
    const count = sampleActiveFlightsBuffer(compiled, this.state.clock.minuteOfDay, outBuffer, this.state.clock.day);
    return { count, minuteOfDay: this.state.clock.minuteOfDay, day: this.state.clock.day };
  }

  public getRequiredFlightBufferSize(): number {
    const compiled = this.getCompiledSchedule();
    return compiled ? Math.max(FLIGHT_BUFFER_STRIDE, compiled.bufferCapacity) : FLIGHT_BUFFER_STRIDE;
  }

  public getFlightTelemetry(flightIndex: number): FlightTelemetry | null {
    if (!this.state) return null;
    const compiled = this.getCompiledSchedule();
    if (!compiled) return null;
    return buildFlightTelemetry(
      compiled,
      flightIndex,
      this.state.clock.minuteOfDay,
      this.state,
      AIRPORT_MAP,
      this.state.clock.day
    );
  }

  public getActiveFlights(): ActiveFlight[] {
    if (!this.state) return [];
    const compiled = this.getCompiledSchedule();
    if (!compiled || compiled.legCount === 0) return [];
    const buf = new Float32Array(compiled.bufferCapacity);
    const count = sampleActiveFlightsBuffer(compiled, this.state.clock.minuteOfDay, buf, this.state.clock.day);
    const out: ActiveFlight[] = [];
    for (let i = 0; i < count; i++) {
      const legIdx = buf[i * FLIGHT_BUFFER_STRIDE + 4];
      const tel = buildFlightTelemetry(
        compiled,
        legIdx,
        this.state.clock.minuteOfDay,
        this.state,
        AIRPORT_MAP,
        this.state.clock.day
      );
      if (tel) out.push(tel);
    }
    return out;
  }

  public exportEnvelope(): { state: GameState; lastId: number } | null {
    if (!this.state) return null;
    return {
      state: this.state,
      lastId: this.lastId,
    };
  }

  /**
   * Load & normalize any v3 save state (including migrated legacy `localStorage` saves).
   */
  public loadState(rawState: unknown, lastId = 100): boolean {
    if (!rawState || typeof rawState !== 'object') return false;
    const parsed = rawState as Partial<GameState>;
    if (parsed.version !== 3 || !parsed.airline || !AIRPORT_MAP[parsed.airline.hubCode]) {
      return false;
    }

    const s = cloneJson(parsed) as GameState;
    s.milestones = s.milestones || {};
    s.cabinTemplates = s.cabinTemplates || [];
    s.macro = s.macro || { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' };
    s.groundHandling = s.groundHandling || {};
    s.stationGates = s.stationGates || {};
    s.leasedGates = s.leasedGates || {};
    s.partnerships = s.partnerships || {};
    s.lastHubTransfers = s.lastHubTransfers || {};
    if (typeof s.airline.repModifier !== 'number' || Number.isNaN(s.airline.repModifier)) {
      s.airline.repModifier = 0;
    }
    s.airline.automation = s.airline.automation || {
      autoMaint: false,
      autoPricing: false,
      autoHedge: false,
      autoCrew: true,
    };
    s.aircraftOrders = Array.isArray(s.aircraftOrders) ? s.aircraftOrders : [];
    if (!s.ffp || typeof s.ffp !== 'object') {
      const ffpWord = (s.airline.name || 'SkyLine').trim().split(/\s+/)[0] || 'SkyLine';
      s.ffp = { name: `${ffpWord}Miles`, tier: 'none', members: 0 };
    } else {
      if (!s.ffp.name) s.ffp.name = 'SkyLineMiles';
      if (!s.ffp.tier) s.ffp.tier = 'none';
      if (typeof s.ffp.members !== 'number' || Number.isNaN(s.ffp.members)) s.ffp.members = 0;
    }
    s.directors = s.directors && typeof s.directors === 'object' ? s.directors : {};
    s.crew = s.crew || {
      pilots: { regional: 4, narrow: 4, wide: 2 },
      cabin: 12,
      salaryTier: 'market',
      morale: 82,
      autoHire: true,
    };
    s.routes = s.routes || [];
    s.fleet = s.fleet || [];
    s.rivals = s.rivals || [];
    s.loans = s.loans || [];
    s.fuelHedges = s.fuelHedges || [];
    s.activeEvents = s.activeEvents || [];
    s.history = s.history || [];
    s.weeklyHistory = s.weeklyHistory || [];
    s.newsLog = s.newsLog || [];
    s.airline.businessModel = s.airline.businessModel || 'full_service';
    s.airline.logoId = s.airline.logoId || 'wings';
    s.crisisPolicies = { ...createDefaultCrisisPolicies(CRISES), ...(s.crisisPolicies || {}) };
    s.crisisHistory = Array.isArray(s.crisisHistory) ? s.crisisHistory : [];
    s.stationInvestments = s.stationInvestments || {};

    for (const ac of s.fleet) {
      const tp = AIRCRAFT_MAP[ac.typeId];
      ac.cabin = normalizeCabin(ac.cabin, tp);
      ac.engineId = tp ? getEngineSpec(tp, ac.engineId).id : defaultEngineId(tp);
      ac.assignments = ac.assignments || [];
      for (const asg of ac.assignments) {
        if (!VALID_WAVES.includes(asg.wave)) asg.wave = 'morning';
      }
      if (ac.configured === undefined) ac.configured = ac.assignments.length > 0;
      if (ac.fhSinceA === undefined) ac.fhSinceA = Math.round((ac.flightHours || 0) % 500);
      if (ac.fhSinceC === undefined) ac.fhSinceC = Math.round((ac.flightHours || 0) % 3500);
      if (ac.groundedDays === undefined) ac.groundedDays = 0;
    }

    for (const rv of s.rivals) {
      if (rv.bankrupt === undefined) rv.bankrupt = false;
      if (rv.bankruptStreak === undefined) rv.bankruptStreak = 0;
      rv.lossStreaks = rv.lossStreaks || {};
      rv.priceWars = rv.priceWars || {};
      rv.routes = rv.routes || [];
    }

    for (const u of s.usedMarket || []) {
      const utp = AIRCRAFT_MAP[u.typeId];
      if (utp) {
        u.engineId = getEngineSpec(utp, u.engineId).id;
        u.cabin = normalizeCabin(u.cabin, utp);
      }
    }

    this.state = s;
    this.lastId = Number.isFinite(lastId) ? lastId : 100;
    if (s.activeCrisis) {
      this.applyCrisisPolicyChoice(s.activeCrisis, true);
      s.activeCrisis = null;
      s.clock.paused = false;
    }
    if (!this.ecosystem) {
      this.ecosystem = createGlobalEcosystem(AIRPORTS_LIST, {
        tier1Count: 100,
        includeTier2: true,
        includeTier3: true,
      });
    }
    if (s.rivals.length < 200) {
      const existingById = new Map<string, Rival>();
      for (const rv of s.rivals) existingById.set(rv.id, rv);
      const hubAp = AIRPORT_MAP[s.airline.hubCode] || AIRPORTS_LIST[0];
      const fullRivals = this.ecosystemCarriersToRivals(this.ecosystem, hubAp);
      for (const fr of fullRivals) {
        if (!existingById.has(fr.id)) {
          s.rivals.push(fr);
        }
      }
      s.aiCount = s.rivals.length;
    }
    if (!this.alliances || this.alliances.every((a) => a.memberIds.length === 0)) {
      this.alliances = createDefaultAlliances(s.rivals);
    }
    this.indexes.rebuild(s);
    this.repairOverlappingAircraftSchedules();
    this.syncSlotPortfolios();
    this.markScheduleDirty();
    this.computeAirlineRating();
    return true;
  }

  private pushNews(entry: NewsEntry): NewsEntry {
    const s = this.state;
    if (s) {
      s.newsLog.unshift(entry);
      if (s.newsLog.length > MAX_NEWS_LOG) s.newsLog.length = MAX_NEWS_LOG;
    }
    this.pendingNews.push(entry);
    return entry;
  }

  public drainPendingNews(): NewsEntry[] {
    if (this.pendingNews.length === 0) return [];
    const copy = this.pendingNews;
    this.pendingNews = [];
    return copy;
  }

  private ecosystemCarriersToRivals(eco: GlobalEcosystemRuntime, hubAp: AirportRef): Rival[] {
    const ordered = eco.carriers.slice().sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      const apA = AIRPORT_MAP[a.hub];
      const apB = AIRPORT_MAP[b.hub];
      const dA = apA ? haversineKm(hubAp.lat, hubAp.lon, apA.lat, apA.lon) : 99999;
      const dB = apB ? haversineKm(hubAp.lat, hubAp.lon, apB.lat, apB.lon) : 99999;
      return dA - dB;
    });

    return ordered.map((c) => {
      const isMega = c.tier === 1 && c.routes.length >= 25;
      const routeLimit = c.tier === 1 ? 60 : c.tier === 2 ? 16 : 8;
      const mappedRoutes = c.routes.slice(0, routeLimit).map((rt, ri) => ({
        from: rt.from,
        to: rt.to,
        freq: rt.freq || (isMega && ri < 8 ? 2 : 1),
        weeklyProfit: 0,
      }));
      return {
        id: c.id,
        name: c.name,
        iata: c.iata,
        color: c.color,
        hub: c.hub,
        strategy: c.strategy || 'flag',
        tier: c.tier,
        isCargoOnly: !!c.isCargoOnly,
        priceIndex: c.priceIndex,
        quality: c.quality,
        cash: c.startCash || (c.tier === 1 ? 45000000 : c.tier === 2 ? 14000000 : 4000000),
        fleetCount: c.fleetCount || Math.max(2, mappedRoutes.length),
        targetRoutes: c.routes.length || Math.max(4, mappedRoutes.length),
        weeklyProfit: 0,
        totalPaxWeek: 0,
        lossStreaks: {},
        bankrupt: false,
        bankruptStreak: 0,
        routes: mappedRoutes,
        priceWars: {},
      };
    });
  }

  public createNewGame(opts: NewGameOptions = {}): GameState {
    const diff: Difficulty = opts.difficulty || 'normal';
    const businessModel: AirlineBusinessModel = opts.businessModel || 'full_service';
    const bmSpec = BUSINESS_MODEL_SPECS[businessModel] ?? BUSINESS_MODEL_SPECS.full_service;
    const logoId = opts.logoId || 'wings';
    let hub = opts.hubCode && AIRPORT_MAP[opts.hubCode] ? opts.hubCode : 'IST';
    let hubAp = AIRPORT_MAP[hub];
    if (!hubAp || hubAp.runwayM < GAME_CONSTANTS.MIN_RUNWAY_M) {
      hub = 'IST';
      hubAp = AIRPORT_MAP[hub];
    }

    const baseCash = diff === 'easy' ? 28000000 : diff === 'hard' ? 8000000 : 15000000;
    const startCash = Math.round(baseCash * (bmSpec.starterCashMult || 1.0));
    const starterTypeId = pickStarterTypeForRunway(diff, hubAp.runwayM, businessModel);
    const starterType = AIRCRAFT_MAP[starterTypeId];
    // Strict letters-only uppercase IATA code (2-3 chars, NO digits allowed)
    let iata = (opts.iata || 'SL').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    if (iata.length < 2) iata = 'SL';

    const startYear = opts.startYear ?? GAME_CONSTANTS.DEFAULT_START_YEAR;

    const fx: Record<string, number> = {};
    for (const c of CURRENCIES) {
      fx[c.code] = c.base;
    }

    // Unconditionally boot the full Living World 454-carrier / 5,233-airport ecosystem
    this.ecosystem = createGlobalEcosystem(AIRPORTS_LIST, {
      tier1Count: 100,
      includeTier2: true,
      includeTier3: true,
    });
    const rivals: Rival[] = this.ecosystemCarriersToRivals(this.ecosystem, hubAp);

    const preferRemote = !!bmSpec.preferRemoteStand;
    const initGates: Record<string, GateMode> = {
      [hub]: preferRemote || hubAp.contactGates <= 0 ? 'remote' : 'contact',
    };
    const leasedGates: Record<string, boolean> = !preferRemote && hubAp.contactGates > 0 ? { [hub]: true } : {};
    const airlineName = (opts.name || 'SkyLine Airways').trim() || 'SkyLine Airways';
    const ffpPrefix = airlineName.split(/\s+/)[0] || 'SkyLine';

    let starterCabin = distanceTemplate(starterType, 'medium');
    if (businessModel === 'ulcc' && !starterType.isFreighter) {
      const targetEco = Math.min(starterType.maxSeats || 186, bmSpec.starterEcoSeats || 186);
      starterCabin = normalizeCabin(
        { ...starterCabin, eco: targetEco, premEco: 0, biz: 0, first: 0, pitch: 'tight', wifi: 'none', ife: 'none', catering: 'bob' },
        starterType
      );
    }

    const initAncillary =
      businessModel === 'ulcc'
        ? { baggageFee: 35, seatFee: 18, wifiFee: 10, cateringMode: 'paid' as const }
        : businessModel === 'cargo'
          ? { baggageFee: 0, seatFee: 0, wifiFee: 0, cateringMode: 'paid' as const }
          : { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' as const };

    const starterAc: Aircraft = {
      id: this.nextId('ac'),
      reg: randomReg(iata, this.rng),
      typeId: starterTypeId,
      engineId: defaultEngineId(starterType),
      ownership: 'lease',
      leaseMonthly: starterType.monthlyLease,
      wetWeekly: 0,
      wetDaysLeft: 0,
      baseCode: hub,
      ageYears: 1.5,
      condition: 98,
      flightHours: 1420,
      fhSinceA: 120,
      fhSinceC: 1100,
      groundedDays: 0,
      cabin: starterCabin,
      configured: false,
      assignments: [],
      lastDutyHours: 0,
      lastCrewMode: 'ok',
      lastDelayMin: 0,
      weeklyMaintDay: 2,
    };

    const launchNews: NewsEntry = {
      day: 1,
      category: 'ops',
      key: rivals.length > 0 ? 'newsAirlineLaunchedRivals' : 'newsAirlineLaunchedSolo',
      params: { hub, aiCount: rivals.length },
    };

    this.state = {
      version: 3,
      difficulty: diff,
      aiCount: rivals.length,
      airline: {
        name: airlineName,
        iata,
        color: opts.color || '#1d4f91',
        hubCode: hub,
        cash: startCash,
        reputation: 0.72,
        repModifier: 0,
        rating: 3.4,
        otpPct: 92,
        creditRating: 'A',
        livery: { primary: opts.color || '#1d4f91', secondary: '#94a3b8', pattern: 'wave' },
        businessModel,
        logoId,
        ifeTier: businessModel === 'full_service' ? 1 : 0,
        lounges: {},
        ancillary: initAncillary,
        maintBudgetPct: 100,
        crewPolicy: 'auto',
        automation: { autoMaint: false, autoPricing: false, autoHedge: false, autoCrew: true },
      },
      clock: {
        day: 1,
        week: 1,
        minuteOfDay: 360,
        year: startYear,
        month: 4,
        dayOfMonth: 1,
        speed: 1,
        paused: true,
      },
      fuelPrice: 0.82,
      baseFuelPrice: 0.82,
      fuelHedges: [],
      fxRates: fx,
      fxPrev: cloneJson(fx),
      regionWeather: { EU: 'clear', AS: 'clear', NA: 'clear', SA: 'clear', AF: 'clear', OC: 'clear' },
      fleet: [starterAc],
      aircraftOrders: [],
      ffp: { name: `${ffpPrefix}Miles`, tier: 'none', members: 0 },
      directors: {},
      crew: {
        pilots: {
          regional: starterType.category === 'regional' ? 4 : 0,
          narrow: starterType.category === 'narrow' || starterType.category === 'cargo' ? 4 : 0,
          wide: starterType.category === 'wide' ? 4 : 0,
        },
        cabin: starterType.isFreighter ? 0 : (starterType.cabinPerSet || 4) * 2,
        salaryTier: 'market',
        morale: 84,
        autoHire: true,
      },
      groundHandling: {},
      stationGates: initGates,
      leasedGates,
      partnerships: {},
      cabinTemplates: [],
      macro: { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' },
      routes: [],
      rivals,
      loans: [],
      usedMarket: [],
      lastUsedRefreshDay: 0,
      history: [],
      weeklyHistory: [],
      lastPL: null,
      activeEvents: [],
      activeCrisis: null,
      crisisCooldown: 12,
      crisisPolicies: createDefaultCrisisPolicies(CRISES),
      crisisHistory: [],
      stationInvestments: {},
      milestones: {},
      newsLog: [launchNews],
      quickStartDismissed: false,
      totalPaxAllTime: 0,
    };

    this.state.initialEquity = startCash;
    this.state.retainedEarnings = 0;
    this.state.slotPortfolios = {};
    this.state.terminalCoInvestments = {};
    this.state.fleetGroups = [];
    this.state.mroHangars = {};
    this.state.secondaryBases = [];
    this.state.bonds = [];
    this.state.oemOrdersByMfr = {};

    // Phase 3 Living World initialization
    this.startEra = opts.startEra ?? '2026';
    this.openSkiesSandbox = opts.openSkiesSandbox ?? false;
    const era = getHistoricalEra(this.startEra);
    if (opts.startEra && opts.startEra !== '2026') {
      this.state.clock.year = opts.startYear ?? era.startYear;
      this.state.airline.cash = Math.round(startCash * era.startingCashMult);
      this.state.baseFuelPrice = era.fuelPriceBaseline;
      this.state.fuelPrice = era.fuelPriceBaseline;
      this.state.macro.demandIndex = era.demandScale;
    }
    this.alliances = createDefaultAlliances(rivals);
    this.regionalEconomy = createInitialRegionalEconomy();
    this.upcomingEvents = generateUpcomingMegaEvents(1, 90, this.rng);
    this.psoTenders = generatePsoTenders(AIRPORTS_LIST as unknown as AirportRef[], hub, 6, this.rng);
    this.acceptedPsoIds.clear();
    this.charterOffers = generateCharterOffers(hub, AIRPORT_MAP, 4, this.rng);
    this.signedCharterIds.clear();
    this.corporateRfps = generateCorporateRfps(hub, 3, this.rng);
    this.activeRfpIds.clear();
    this.marketingCampaigns = [];
    this.subsidiaries = [];
    this.airspaceZones = DEFAULT_RESTRICTION_ZONES.slice();
    this.fifthFreedomPermits.clear();
    this.cargoTariffsByRoute.clear();
    this.coldChainAircraftIds.clear();

    this.pendingNews = [];
    this.indexes.rebuild(this.state);
    this.syncSlotPortfolios();
    this.markScheduleDirty();
    this.refreshUsedMarket();
    this.computeAirlineRating();
    return this.state;
  }

  public refreshUsedMarket(): void {
    const s = this.state;
    if (!s) return;
    const pool: UsedAircraft[] = [];
    for (let i = 0; i < 16; i++) {
      const type = AIRCRAFT_TYPES_DATA[Math.floor(this.rng() * AIRCRAFT_TYPES_DATA.length)];
      const typeRef = AIRCRAFT_MAP[type.id];
      const age = Math.round((2 + this.rng() * 14) * 10) / 10;
      const engList = getEngineOptionsForType(type);
      const engId = engList.length ? engList[Math.floor(this.rng() * engList.length)].id : 'std';
      pool.push({
        id: this.nextId('used'),
        typeId: type.id,
        engineId: engId,
        ageYears: age,
        condition: Math.round(Math.max(58, 96 - age * 2.1 + (this.rng() * 8 - 4))),
        flightHours: Math.round(age * (2600 + this.rng() * 900)),
        price: Math.round((type.listPrice * Math.max(0.28, 0.86 - age * 0.04)) / 50000) * 50000,
        cabin: type.isFreighter
          ? distanceTemplate(typeRef, 'medium')
          : cabinPreset(typeRef, this.rng() > 0.68 ? 'eco' : 'hybrid'),
      });
    }
    pool.sort((a, b) => a.price - b.price);
    s.usedMarket = pool;
    s.lastUsedRefreshDay = s.clock.day;
  }

  // ===================== O(1) ENTITY LOOKUPS =====================

  public getRoute(id: string): Route | null {
    return this.indexes.getRoute(id);
  }

  public findRouteByPair(a: string, b: string): Route | null {
    return this.indexes.findRouteByPair(a, b);
  }

  public getAircraft(id: string): Aircraft | null {
    return this.indexes.getAircraft(id);
  }

  public getAirportRouteCount(code: string): number {
    return this.indexes.getAirportRouteCount(code);
  }

  public getAirportDepartures(code: string): number {
    return this.indexes.getAirportDepartures(code);
  }

  public getRivalsOnPair(a: string, b: string): RivalOnPair[] {
    return this.indexes.getRivalsOnPair(a, b);
  }

  public getAirportTraffic(code: string): AirportTraffic {
    return getAirportTraffic(this.state, this.indexes, AIRPORT_MAP, code);
  }

  public getAirportCongestion(code: string): number {
    return getAirportCongestion(this.state, this.indexes, AIRPORT_MAP, code);
  }

  public getStationGateMode(code: string): GateMode {
    return getStationGateMode(this.state, this.indexes, AIRPORT_MAP, code);
  }

  public getRouteGateMode(route: Pick<Route, 'from' | 'to'> | null | undefined): GateMode {
    return getRouteGateMode(this.state, this.indexes, AIRPORT_MAP, route);
  }

  public getRouteGroundTier(route: Pick<Route, 'from' | 'to'> | null | undefined): GroundHandlingTier {
    return getRouteGroundTier(this.state, route);
  }

  public getAircraftStations(ac: Aircraft): string[] {
    const set = new Set<string>();
    for (const asg of ac.assignments) {
      const r = this.indexes.getRoute(asg.routeId);
      if (r && asg.freqPerDay > 0) {
        set.add(r.from);
        set.add(r.to);
      }
    }
    return Array.from(set);
  }

  public getBusinessModelSpec() {
    const bm: AirlineBusinessModel = this.state?.airline.businessModel || 'full_service';
    return BUSINESS_MODEL_SPECS[bm] ?? BUSINESS_MODEL_SPECS.full_service;
  }

  public getTurnaroundBreakdown(
    ac: Aircraft,
    route: Route,
    cabinOverride?: Partial<CabinConfig> | null
  ) {
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return null;
    const base = computeTurnaroundBreakdown(
      tp,
      cabinOverride || ac.cabin,
      route.distKm,
      this.getRouteGroundTier(route),
      this.getRouteGateMode(route)
    );
    const bmMult = this.getBusinessModelSpec().turnaroundMult || 1.0;
    const invA = computeStationInvestmentBenefits(this.state?.stationInvestments?.[route.from]);
    const invB = computeStationInvestmentBenefits(this.state?.stationInvestments?.[route.to]);
    const invDelta = (invA.turnaroundDeltaMin + invB.turnaroundDeltaMin) / 2;
    const totalMin = Math.max(18, Math.round(base.totalMin * bmMult + invDelta));
    return {
      ...base,
      totalMin,
      bmTurnaroundMult: bmMult,
      stationTurnDeltaMin: Math.round(invDelta * 10) / 10,
    };
  }

  public getRouteRoundTripHours(
    ac: Aircraft,
    route: Route,
    cabinOverride?: Partial<CabinConfig> | null
  ): number {
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return 0;
    const rawH = roundTripHours(
      route.distKm,
      tp,
      cabinOverride || ac.cabin,
      this.getRouteGroundTier(route),
      this.getRouteGateMode(route)
    );
    const bmMult = this.getBusinessModelSpec().turnaroundMult || 1.0;
    if (bmMult === 1.0 && !this.state?.stationInvestments?.[route.from] && !this.state?.stationInvestments?.[route.to]) {
      return rawH;
    }
    const flightOnlyH = (route.distKm / tp.speedKmh + 0.35) * 2;
    const turnH = Math.max(0.25, rawH - flightOnlyH);
    const invA = computeStationInvestmentBenefits(this.state?.stationInvestments?.[route.from]);
    const invB = computeStationInvestmentBenefits(this.state?.stationInvestments?.[route.to]);
    const invDeltaH = (invA.turnaroundDeltaMin + invB.turnaroundDeltaMin) / 60;
    return Math.max(flightOnlyH + 0.4, Math.round((flightOnlyH + turnH * bmMult + invDeltaH) * 100) / 100);
  }

  public getMinFreqForRoute(ac: Aircraft, route: Route, cabinOverride?: Partial<CabinConfig> | null): number {
    return this.getRouteRoundTripHours(ac, route, cabinOverride) > MAX_DAILY_H ? 0.5 : 1;
  }

  public getAircraftUsedHours(ac: Aircraft, cabinOverride?: Partial<CabinConfig> | null): number {
    let tot = 0;
    for (const asg of ac.assignments) {
      const r = this.indexes.getRoute(asg.routeId);
      if (!r) continue;
      tot += this.getRouteRoundTripHours(ac, r, cabinOverride) * asg.freqPerDay;
    }
    return tot;
  }

  public getMaxAddFreq(
    ac: Aircraft,
    route: Route,
    replaceRouteId?: string,
    cabinOverride?: Partial<CabinConfig> | null
  ): number {
    let usedOther = 0;
    for (const asg of ac.assignments || []) {
      if (replaceRouteId && asg.routeId === replaceRouteId) continue;
      const r = this.indexes.getRoute(asg.routeId);
      if (!r) continue;
      usedOther += this.getRouteRoundTripHours(ac, r, cabinOverride) * asg.freqPerDay;
    }
    const oneH = this.getRouteRoundTripHours(ac, route, cabinOverride);
    if (oneH > MAX_DAILY_H) return MAX_DAILY_H_ULH - usedOther >= oneH * 0.5 ? 0.5 : 0;
    return Math.max(0, Math.floor((MAX_DAILY_H - usedOther) / Math.max(0.5, oneH)));
  }

  public canAssignAircraftToRoute(
    ac: Aircraft,
    route: Route,
    addFreq?: number | null,
    cabinOverride?: Partial<CabinConfig> | null
  ): { ok: boolean; reason?: string; stations?: string[] } {
    const tp = AIRCRAFT_MAP[ac.typeId];
    const a = AIRPORT_MAP[route.from];
    const b = AIRPORT_MAP[route.to];
    if (!tp || !a || !b) return { ok: false, reason: 'notFound' };
    if (route.distKm > tp.rangeKm) return { ok: false, reason: 'rangeInsufficient' };
    if (Math.min(a.runwayM, b.runwayM) < tp.minRunwayM) return { ok: false, reason: 'runwayTooShort' };
    const stations = this.getAircraftStations(ac);
    if (stations.length > 0 && !stations.includes(route.from) && !stations.includes(route.to)) {
      return { ok: false, reason: 'disconnectedRotation', stations };
    }
    const oneH = this.getRouteRoundTripHours(ac, route, cabinOverride);
    const effFreq = addFreq === undefined || addFreq === null ? (oneH > MAX_DAILY_H ? 0.5 : 1) : addFreq;
    if (effFreq <= 0) return { ok: false, reason: 'maxUtilReached' };
    const newH = this.getAircraftUsedHours(ac, cabinOverride) + oneH * effFreq;
    const limH = effFreq < 1 || oneH > MAX_DAILY_H ? MAX_DAILY_H_ULH : MAX_DAILY_H;
    if (newH > limH) return { ok: false, reason: 'maxUtilReached' };
    return { ok: true };
  }

  public computeAirlineRating(): number {
    const s = this.state;
    if (!s) return 3.0;
    const bmSpec = this.getBusinessModelSpec();
    const avgCond = s.fleet.length
      ? s.fleet.reduce((acc, ac) => acc + ac.condition, 0) / s.fleet.length
      : 90;
    const catB =
      s.airline.ancillary.cateringMode === 'full'
        ? 0.55
        : s.airline.ancillary.cateringMode === 'light'
          ? 0.25
          : -0.15;
    const ifeB = s.airline.ifeTier === 2 ? 0.6 : s.airline.ifeTier === 1 ? 0.3 : -0.15;
    const livB =
      s.airline.livery.pattern === 'wave' || s.airline.livery.pattern === 'chevron' ? 0.12 : 0.08;
    const ancP =
      Math.max(0, s.airline.ancillary.baggageFee - 22) * 0.012 +
      Math.max(0, s.airline.ancillary.seatFee - 12) * 0.016;
    let lgSum = 0;
    for (const lg of Object.values(s.airline.lounges)) {
      lgSum += (lg.loungeTier || 0) * 0.22 + (lg.fastTrack ? 0.12 : 0);
    }
    const salB = s.crew?.salaryTier === 'high' ? 0.14 : s.crew?.salaryTier === 'low' ? -0.14 : 0;
    const ffpTier = s.ffp?.tier || 'none';
    const ffpB = ffpTier === 'elite' ? 0.22 : ffpTier === 'silver' ? 0.14 : ffpTier === 'basic' ? 0.06 : 0;

    let invSat = 0;
    if (s.stationInvestments) {
      for (const inv of Object.values(s.stationInvestments)) {
        invSat += computeStationInvestmentBenefits(inv).satisfactionDelta;
      }
    }

    let r =
      2.6 +
      catB +
      ifeB +
      livB +
      salB +
      ffpB +
      Math.min(0.65, lgSum) +
      Math.min(0.4, invSat) +
      ((s.airline.otpPct || 90) - 82) * 0.025 +
      ((avgCond - 75) / 25) * 0.35 -
      ancP +
      (s.airline.repModifier || 0);
    const ceiling = Math.min(5.0, bmSpec.brandCeiling ?? 5.0);
    r = Math.max(1.0, Math.min(ceiling, Math.round(r * 10) / 10));
    s.airline.rating = r;
    s.airline.reputation = Math.max(0.35, Math.min(0.99, 0.32 + r * 0.13));
    return r;
  }

  // ===================== STATION & GATE OPERATIONS =====================

  public getGateLeaseCost(code: string): { ok: boolean; reason?: string; cost: number; alreadyLeased?: boolean; congested?: boolean } {
    const ap = AIRPORT_MAP[code];
    if (!ap) return { ok: false, reason: 'notFound', cost: 0 };
    if ((ap.contactGates || 0) === 0) return { ok: false, reason: 'noContactGates', cost: 0 };
    if (this.state?.leasedGates?.[code]) return { ok: true, cost: 0, alreadyLeased: true };
    const tr = this.getAirportTraffic(code);
    const base = ap.trafficTier === 3 ? 540000 : ap.trafficTier === 2 ? 260000 : 120000;
    const mult = tr.gateOccupancyPct >= 85 ? 1.45 : tr.gateOccupancyPct >= 65 ? 1.15 : 1.0;
    return { ok: true, cost: Math.round(base * mult), congested: tr.gateOccupancyPct >= 85 };
  }

  public setStationGateMode(code: string, mode: GateMode): { ok: boolean; reason?: string; cost?: number; mode?: GateMode } {
    const s = this.state;
    const ap = AIRPORT_MAP[code];
    if (!s || !ap) return { ok: false, reason: 'notFound' };
    s.stationGates = s.stationGates || {};
    s.leasedGates = s.leasedGates || {};
    if (mode === 'contact') {
      if ((ap.contactGates || 0) === 0) return { ok: false, reason: 'noContactGates' };
      const gc = this.getGateLeaseCost(code);
      if (!gc.ok) return gc;
      if (gc.cost > 0) {
        if (s.airline.cash < gc.cost) return { ok: false, reason: 'notEnoughCash' };
        s.airline.cash -= gc.cost;
        s.leasedGates[code] = true;
      }
      s.stationGates[code] = 'contact';
      this.markScheduleDirty();
      return { ok: true, cost: gc.cost, mode: 'contact' };
    }
    s.stationGates[code] = 'remote';
    this.markScheduleDirty();
    return { ok: true, cost: 0, mode: 'remote' };
  }

  public setGroundHandling(code: string, tier: GroundHandlingTier): { ok: boolean; reason?: string } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    s.groundHandling = s.groundHandling || {};
    const prev = s.groundHandling[code] || 'standard';
    if (prev === tier) return { ok: true };
    if (tier === 'self' && prev !== 'self') {
      const invest = 650000;
      if (s.airline.cash < invest) return { ok: false, reason: 'notEnoughCash' };
      s.airline.cash -= invest;
    }
    s.groundHandling[code] = tier;
    this.markScheduleDirty();
    return { ok: true };
  }

  public upgradeLounge(code: string, kind: 'lounge' | 'fastTrack'): { ok: boolean; reason?: string; cost?: number } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const served = code === s.airline.hubCode || this.indexes.getAirportRouteCount(code) > 0;
    if (!served) return { ok: false, reason: 'stationNotServed' };
    if (!s.airline.lounges[code]) s.airline.lounges[code] = { loungeTier: 0, fastTrack: false };
    const lg = s.airline.lounges[code];
    let cost = 0;
    if (kind === 'fastTrack') {
      if (lg.fastTrack) return { ok: false, reason: 'alreadyOwned' };
      cost = 450000;
      if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
      lg.fastTrack = true;
    } else {
      if (lg.loungeTier >= 2) return { ok: false, reason: 'maxTier' };
      cost = lg.loungeTier === 0 ? 1200000 : 2100000;
      if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
      lg.loungeTier += 1;
    }
    s.airline.cash -= cost;
    this.computeAirlineRating();
    return { ok: true, cost };
  }

  // ===================== ROUTE MANAGEMENT =====================

  public getRouteLaunchCost(fromCode: string, toCode: string): {
    total: number;
    fromFee: number;
    toFee: number;
    baseFee: number;
    newStations: string[];
  } {
    const a = AIRPORT_MAP[fromCode];
    const b = AIRPORT_MAP[toCode];
    const s = this.state;
    if (!a || !b || !s) return { total: 0, fromFee: 0, toFee: 0, baseFee: 0, newStations: [] };
    const newStations: string[] = [];
    const stationFee = (ap: AirportRef): number => {
      const served = ap.code === s.airline.hubCode || this.indexes.getAirportRouteCount(ap.code) > 0;
      if (served) return 0;
      newStations.push(ap.code);
      const base = ap.trafficTier === 3 ? 140000 : ap.trafficTier === 2 ? 65000 : 25000;
      const cong = this.getAirportTraffic(ap.code).slotCongestionPct;
      return base + (cong >= 75 ? 45000 : 0);
    };
    const fromFee = stationFee(a);
    const toFee = stationFee(b);
    const baseFee = a.country === b.country ? 20000 : 35000;
    return { total: baseFee + fromFee + toFee, fromFee, toFee, baseFee, newStations };
  }

  public openRoute(
    fromCode: string,
    toCode: string,
    customFares?: Partial<RouteFares>
  ): { ok: boolean; error?: string; route?: Route; launchCost?: number } {
    const s = this.state;
    if (!s) return { ok: false, error: 'noState' };
    if (!fromCode || !toCode || fromCode === toCode) return { ok: false, error: 'sameAirport' };
    if (this.indexes.findRouteByPair(fromCode, toCode)) return { ok: false, error: 'routeExists' };
    const a = AIRPORT_MAP[fromCode];
    const b = AIRPORT_MAP[toCode];
    if (!a || !b) return { ok: false, error: 'sameAirport' };
    const lc = this.getRouteLaunchCost(fromCode, toCode);
    if (s.airline.cash < lc.total) return { ok: false, error: 'notEnoughCash' };

    s.airline.cash -= lc.total;
    s.stationGates = s.stationGates || {};
    s.leasedGates = s.leasedGates || {};
    for (const c of [fromCode, toCode]) {
      if (!s.stationGates[c]) {
        const ap = AIRPORT_MAP[c];
        const tr = this.getAirportTraffic(c);
        const autoMode: GateMode = (ap.contactGates || 0) === 0 || tr.gateOccupancyPct >= 96 ? 'remote' : 'contact';
        s.stationGates[c] = autoMode;
        if (autoMode === 'contact') s.leasedGates[c] = true;
      }
    }

    const distKm = Math.round(haversineKm(a.lat, a.lon, b.lat, b.lon));
    const ref = getReferenceFares(distKm);
    const route: Route = {
      id: this.nextId('rt'),
      from: fromCode,
      to: toCode,
      distKm,
      fares: customFares
        ? {
            eco: Math.max(20, Math.round(customFares.eco ?? ref.eco)),
            biz: Math.max(60, Math.round(customFares.biz ?? ref.biz)),
            first: Math.max(120, Math.round(customFares.first ?? ref.first)),
          }
        : { eco: ref.eco, biz: ref.biz, first: ref.first },
      lastDayStats: {
        directPax: 0,
        connectPax: 0,
        bizSegPax: 0,
        tourSegPax: 0,
        ecoPax: 0,
        bizPax: 0,
        firstPax: 0,
        capacity: 0,
        loadFactor: 0,
        breakEvenLF: 0,
        ecoRev: 0,
        premRev: 0,
        ancillaryRev: 0,
        ticketRev: 0,
        fuelCost: 0,
        airportCost: 0,
        atcCost: 0,
        deicingCost: 0,
        curfewCost: 0,
        crewCost: 0,
        maintCost: 0,
        leaseAlloc: 0,
        delayCompCost: 0,
        profit: 0,
        marketShare: 0,
        otpPct: 95,
        avgDelayMin: 0,
      },
    };
    s.routes.push(route);
    this.indexes.addRoute(route);
    this.markScheduleDirty();
    this.checkMilestones();
    return { ok: true, route, launchCost: lc.total };
  }

  public closeRoute(id: string): Route | null {
    const s = this.state;
    if (!s) return null;
    const idx = s.routes.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const [removed] = s.routes.splice(idx, 1);
    for (const ac of s.fleet) {
      ac.assignments = ac.assignments.filter((a) => a.routeId !== id);
    }
    this.indexes.removeRoute(id);
    this.markScheduleDirty();
    return removed;
  }

  public updateFares(id: string, fares: RouteFares): boolean {
    const r = this.indexes.getRoute(id);
    if (!r) return false;
    r.fares.eco = Math.max(20, Math.round(fares.eco));
    r.fares.biz = Math.max(60, Math.round(fares.biz));
    r.fares.first = Math.max(120, Math.round(fares.first));
    return true;
  }

  public autoOptimizeAllFares(): { ok: boolean; count: number } {
    const s = this.state;
    if (!s) return { ok: false, count: 0 };
    let count = 0;
    const rating = s.airline.rating || 3.4;
    for (const r of s.routes) {
      const st = r.lastDayStats;
      if (st?.isCargoOnly) continue;
      const ref = getReferenceFares(r.distKm);
      const rivals = this.indexes.getRivalsOnPair(r.from, r.to);
      const rivalAvgIdx = rivals.length
        ? rivals.reduce((acc, x) => acc + x.priceIndex, 0) / rivals.length
        : 1.08;
      const lf = st.capacity > 0 ? st.loadFactor || 0 : 78;
      const lfAdj = lf > 92 ? 1.12 : lf > 84 ? 1.05 : lf < 55 ? 0.85 : lf < 70 ? 0.93 : 1.0;
      const ratingAdj = 1.0 + (rating - 3.4) * 0.04;
      const compCap = rivals.length ? Math.min(1.26, rivalAvgIdx * 1.08) : 1.18;
      const ecoMult = Math.max(0.72, Math.min(compCap, lfAdj * ratingAdj));
      const bizMult = Math.max(0.8, Math.min(1.38, lfAdj * (1.0 + (rating - 3.0) * 0.06)));
      const firstMult = Math.max(0.85, Math.min(1.45, lfAdj * (1.0 + (rating - 3.0) * 0.08)));
      r.fares.eco = Math.max(20, Math.round(ref.eco * ecoMult));
      r.fares.biz = Math.max(60, Math.round(ref.biz * bizMult));
      r.fares.first = Math.max(120, Math.round(ref.first * firstMult));
      count += 1;
    }
    return { ok: true, count };
  }

  public assignAircraft(
    acId: string,
    routeId: string,
    deltaFreq?: number,
    wave?: WaveId
  ): { ok: boolean; reason?: string; stations?: string[] } {
    const ac = this.indexes.getAircraft(acId);
    const r = this.indexes.getRoute(routeId);
    if (!ac || !r) return { ok: false, reason: 'notFound' };
    const step = this.getMinFreqForRoute(ac, r);
    let delta = deltaFreq === undefined || deltaFreq === null ? step : deltaFreq;
    const ex = ac.assignments.find((a) => a.routeId === routeId);

    const waveToHour: Record<WaveId, number> = {
      morning: 6,
      midday: 12,
      evening: 18,
      night: 22.5,
    };

    if (delta > 0) {
      if (ex && ex.freqPerDay < 1 && delta === 1 && step === 1) {
        delta = Math.round((1 - ex.freqPerDay) * 10) / 10;
      }
      const chk = this.canAssignAircraftToRoute(ac, r, delta);
      if (!chk.ok) return chk;
      const wv: WaveId = wave && VALID_WAVES.includes(wave) ? wave : ex ? ex.wave : 'morning';
      const nextFreq = ex ? Math.round((ex.freqPerDay + delta) * 10) / 10 : Math.round(delta * 10) / 10;

      // Ensure existing assignments on this aircraft are separated first
      const rtH = this.getRouteRoundTripHours(ac, r);
      const effDurH = nextFreq < 1 ? Math.min(24, rtH * nextFreq) : Math.min(24, rtH);
      const occupied = this.buildAircraftExistingBlocks(ac, ex ? routeId : undefined);
      const existingHours =
        ex && Array.isArray(ex.departureHours) && ex.departureHours.length > 0
          ? this.snapDepartureHours(ex.departureHours)
          : ex && typeof ex.depHour === 'number' && Number.isFinite(ex.depHour)
            ? [normalizeHour24(ex.depHour, 0.25)]
            : [];
      for (const h of existingHours) {
        occupied.push({
          routeId: r.id,
          label: `${r.from}-${r.to}`,
          startHour: h,
          durationH: effDurH,
          endHour: h + effDurH,
        });
      }

      const targetCount = Math.max(1, Math.round(nextFreq));
      const newHours = existingHours.slice(0, targetCount);
      let preferred =
        wave && VALID_WAVES.includes(wave)
          ? waveToHour[wave]
          : newHours.length > 0
            ? normalizeHour24(newHours[newHours.length - 1] + effDurH, 0.25)
            : 6;

      while (newHours.length < targetCount) {
        const slot = findNextNonOverlappingStart(occupied, effDurH, preferred, 0.25);
        if (slot === null) {
          return { ok: false, reason: 'scheduleOverlap' };
        }
        newHours.push(slot);
        occupied.push({
          routeId: r.id,
          label: `${r.from}-${r.to}`,
          startHour: slot,
          durationH: effDurH,
          endHour: slot + effDurH,
        });
        preferred = normalizeHour24(slot + effDurH, 0.25);
      }

      const finalFirstHour = newHours[0] ?? waveToHour[wv] ?? 6;
      const finalWave: WaveId = wave && VALID_WAVES.includes(wave) ? wv : this.waveFromHour(finalFirstHour);

      if (ex) {
        const prevFreq = ex.freqPerDay;
        const prevWave = ex.wave;
        ex.freqPerDay = nextFreq;
        ex.wave = finalWave;
        ex.depHour = finalFirstHour;
        ex.departureHours = newHours;
        this.indexes.upsertAssignment(acId, routeId, ex.freqPerDay, finalWave, prevFreq, prevWave);
      } else {
        ac.assignments.push({
          routeId,
          freqPerDay: nextFreq,
          wave: finalWave,
          depHour: finalFirstHour,
          departureHours: newHours,
        });
        this.indexes.upsertAssignment(acId, routeId, nextFreq, finalWave);
      }
      ac.configured = true;
      this.markScheduleDirty();
      return { ok: true };
    }

    if (!ex) return { ok: false, reason: 'notAssigned' };
    const prevFreq = ex.freqPerDay;
    const prevWave = ex.wave;
    const sub = delta === -1 && (ex.freqPerDay < 1 || step < 1) ? -step : delta;
    ex.freqPerDay = Math.round((ex.freqPerDay + sub) * 10) / 10;
    if (ex.freqPerDay <= 0.01) {
      ac.assignments = ac.assignments.filter((a) => a.routeId !== routeId);
      this.indexes.removeAssignment(acId, routeId);
    } else {
      const keepCount = Math.max(1, Math.round(ex.freqPerDay));
      if (Array.isArray(ex.departureHours) && ex.departureHours.length > keepCount) {
        ex.departureHours = ex.departureHours.slice(0, keepCount);
        ex.depHour = ex.departureHours[0];
        ex.wave = this.waveFromHour(ex.depHour);
      }
      this.indexes.upsertAssignment(acId, routeId, ex.freqPerDay, ex.wave, prevFreq, prevWave);
    }
    this.markScheduleDirty();
    return { ok: true };
  }

  public setAssignmentWave(
    acId: string,
    routeId: string,
    wave: WaveId
  ): { ok: boolean; reason?: string; wave?: WaveId; curfewRisk?: boolean } {
    if (!VALID_WAVES.includes(wave)) return { ok: false, reason: 'invalidWave' };
    const ac = this.indexes.getAircraft(acId);
    if (!ac) return { ok: false, reason: 'notFound' };
    const asg = ac.assignments.find((a) => a.routeId === routeId);
    if (!asg) return { ok: false, reason: 'notFound' };
    asg.wave = wave;
    this.indexes.updateAssignmentWave(acId, routeId, wave);
    const r = this.indexes.getRoute(routeId);
    const a = r ? AIRPORT_MAP[r.from] : null;
    const b = r ? AIRPORT_MAP[r.to] : null;
    const curfewRisk = wave === 'night' && !!((a && a.curfew) || (b && b.curfew));
    this.markScheduleDirty();
    return { ok: true, wave, curfewRisk };
  }

  public canMoveAircraftRoute(
    ac: Aircraft,
    oldRouteId: string,
    newRoute: Route,
    freq?: number | null,
    cabinOverride?: Partial<CabinConfig> | null
  ): { ok: boolean; reason?: string; stations?: string[] } {
    const tp = AIRCRAFT_MAP[ac.typeId];
    const a = AIRPORT_MAP[newRoute.from];
    const b = AIRPORT_MAP[newRoute.to];
    if (!tp || !a || !b) return { ok: false, reason: 'notFound' };
    if (newRoute.distKm > tp.rangeKm) return { ok: false, reason: 'rangeInsufficient' };
    if (Math.min(a.runwayM, b.runwayM) < tp.minRunwayM) return { ok: false, reason: 'runwayTooShort' };
    const set = new Set<string>();
    let usedOther = 0;
    for (const asg of ac.assignments) {
      if (asg.routeId === oldRouteId) continue;
      const r = this.indexes.getRoute(asg.routeId);
      if (r && asg.freqPerDay > 0) {
        set.add(r.from);
        set.add(r.to);
        usedOther += this.getRouteRoundTripHours(ac, r, cabinOverride) * asg.freqPerDay;
      }
    }
    const stations = Array.from(set);
    if (stations.length > 0 && !set.has(newRoute.from) && !set.has(newRoute.to)) {
      return { ok: false, reason: 'disconnectedRotation', stations };
    }
    const oneH = this.getRouteRoundTripHours(ac, newRoute, cabinOverride);
    const effFreq = freq === undefined || freq === null ? (oneH > MAX_DAILY_H ? 0.5 : 1) : freq;
    if (effFreq <= 0) return { ok: false, reason: 'maxUtilReached' };
    const newH = usedOther + oneH * effFreq;
    const limH = effFreq < 1 || oneH > MAX_DAILY_H ? MAX_DAILY_H_ULH : MAX_DAILY_H;
    if (newH > limH) return { ok: false, reason: 'maxUtilReached' };
    return { ok: true };
  }

  public moveAircraftRoute(
    acId: string,
    oldRouteId: string,
    newRouteId: string,
    freq?: number
  ): { ok: boolean; reason?: string; stations?: string[] } {
    const ac = this.indexes.getAircraft(acId);
    const nr = this.indexes.getRoute(newRouteId);
    if (!ac || !nr) return { ok: false, reason: 'notFound' };
    const step = this.getMinFreqForRoute(ac, nr);
    const f = freq === undefined || freq === null ? step : Math.max(0.5, freq);
    const chk = this.canMoveAircraftRoute(ac, oldRouteId, nr, f);
    if (!chk.ok) return chk;
    const oldAsg = ac.assignments.find((a) => a.routeId === oldRouteId);
    const prevWave: WaveId = oldAsg && VALID_WAVES.includes(oldAsg.wave) ? oldAsg.wave : 'morning';
    ac.assignments = ac.assignments.filter((a) => a.routeId !== oldRouteId);
    this.indexes.removeAssignment(acId, oldRouteId);
    const ex = ac.assignments.find((a) => a.routeId === newRouteId);
    if (ex) {
      const pf = ex.freqPerDay;
      ex.freqPerDay = Math.round((ex.freqPerDay + f) * 10) / 10;
      this.indexes.upsertAssignment(acId, newRouteId, ex.freqPerDay, ex.wave, pf, ex.wave);
    } else {
      const nf = Math.round(f * 10) / 10;
      ac.assignments.push({ routeId: newRouteId, freqPerDay: nf, wave: prevWave });
      this.indexes.upsertAssignment(acId, newRouteId, nf, prevWave);
    }
    ac.configured = true;
    this.markScheduleDirty();
    return { ok: true };
  }

  // ===================== CREW HR, MRO & PARTNERSHIPS =====================

  public getCrewRequirements(): CrewRequirements {
    return getCrewRequirements(this.state, this.indexes, AIRPORT_MAP, AIRCRAFT_MAP);
  }

  public getAircraftCrewPlan(acId: string, extraRoute?: Pick<Route, 'from' | 'to' | 'distKm'> | null, extraFreq?: number): CrewPlan | null {
    const ac = this.indexes.getAircraft(acId);
    if (!ac) return null;
    return computeAircraftCrewPlan(ac, this.state, this.indexes, AIRPORT_MAP, AIRCRAFT_MAP, extraRoute, extraFreq);
  }

  public hireCrew(role: PilotCategory | 'cabin', count: number): { ok: boolean; reason?: string; cost?: number } {
    const s = this.state;
    const n = Math.max(1, Math.floor(count || 1));
    if (!s?.crew) return { ok: false, reason: 'noState' };
    const signOn = role === 'cabin' ? 1800 : role === 'wide' ? 9500 : role === 'narrow' ? 6200 : 4200;
    const cost = signOn * n;
    if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= cost;
    if (role === 'cabin') s.crew.cabin += n;
    else s.crew.pilots[role] = (s.crew.pilots[role] || 0) + n;
    return { ok: true, cost };
  }

  public fireCrew(role: PilotCategory | 'cabin', count: number): { ok: boolean } {
    const s = this.state;
    const n = Math.max(1, Math.floor(count || 1));
    if (!s?.crew) return { ok: false };
    if (role === 'cabin') s.crew.cabin = Math.max(0, s.crew.cabin - n);
    else s.crew.pilots[role] = Math.max(0, (s.crew.pilots[role] || 0) - n);
    s.crew.morale = Math.max(40, (s.crew.morale || 80) - 2);
    return { ok: true };
  }

  public autoFillCrew(): { ok: boolean; reason?: string; cost: number; partial?: boolean } {
    const s = this.state;
    if (!s?.crew) return { ok: false, reason: 'noState', cost: 0 };
    const req = this.getCrewRequirements();
    let totCost = 0;
    let hiredAny = false;
    let shortCash = false;

    for (const cat of ['regional', 'narrow', 'wide'] as const) {
      const miss = Math.max(0, req[cat] - (s.crew.pilots[cat] || 0));
      if (miss > 0) {
        const r = this.hireCrew(cat, miss);
        if (r.ok) {
          totCost += r.cost || 0;
          hiredAny = true;
        } else if (r.reason === 'notEnoughCash') {
          shortCash = true;
        }
      }
    }

    const mc = Math.max(0, req.cabin - (s.crew.cabin || 0));
    if (mc > 0) {
      const r2 = this.hireCrew('cabin', mc);
      if (r2.ok) {
        totCost += r2.cost || 0;
        hiredAny = true;
      } else if (r2.reason === 'notEnoughCash') {
        shortCash = true;
      }
    }

    if (!hiredAny && shortCash) return { ok: false, reason: 'notEnoughCash', cost: 0 };
    return { ok: true, cost: totCost, partial: shortCash };
  }

  public setAutoCrew(enabled: boolean): void {
    const s = this.state;
    if (!s) return;
    if (s.crew) s.crew.autoHire = enabled;
    s.airline.automation = s.airline.automation || { autoMaint: false, autoPricing: false, autoHedge: false, autoCrew: true };
    s.airline.automation.autoCrew = enabled;
  }

  public setCrewSalaryTier(tier: SalaryTier): void {
    if (!this.state?.crew) return;
    this.state.crew.salaryTier = tier;
    this.computeAirlineRating();
  }

  public runCheck(acId: string, kind: 'A' | 'C'): { ok: boolean; reason?: string; cost?: number; groundedDays?: number; inHouse?: boolean } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac || ac.ownership === 'wet') return { ok: false, reason: 'alreadyNew' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    const inHouse = hasEligibleMroHangar(s, ac, tp) !== null;
    const commonality = computeFleetCommonality(s, AIRCRAFT_MAP);
    const quote = computeCheckQuote(ac, tp, kind, inHouse, commonality.maintCostMult);
    if (s.airline.cash < quote.cost) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= quote.cost;
    if (kind === 'C') {
      ac.fhSinceC = 0;
      ac.fhSinceA = 0;
      ac.condition = 100;
      ac.groundedDays = Math.max(ac.groundedDays || 0, quote.groundedDays);
      this.markScheduleDirty();
    } else {
      ac.fhSinceA = 0;
      ac.condition = Math.min(100, ac.condition + quote.conditionGain);
    }
    return { ok: true, cost: quote.cost, groundedDays: quote.groundedDays, inHouse: quote.inHouse };
  }

  public runMaintenance(acId: string): { ok: boolean; reason?: string; cost?: number; gain?: number } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac || ac.ownership === 'wet') return { ok: false, reason: 'alreadyNew' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    const def = Math.max(0, 100 - ac.condition);
    if (def < 1) return { ok: false, reason: 'alreadyNew' };
    const sc = sizeCategory(tp);
    const cost = Math.round(def * (sc === 'wide' ? 9500 : sc === 'narrow' ? 4800 : 2800));
    if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= cost;
    ac.condition = 100;
    return { ok: true, cost, gain: Math.round(def) };
  }

  public maintainAllFleet(thresholdPct = 85): { ok: boolean; reason?: string; count: number; totalCost: number } {
    const s = this.state;
    if (!s) return { ok: false, count: 0, totalCost: 0 };
    const targets = s.fleet
      .filter((ac) => ac.ownership !== 'wet' && ac.condition < thresholdPct)
      .sort((a, b) => a.condition - b.condition);
    if (targets.length === 0) return { ok: true, count: 0, totalCost: 0 };

    let count = 0;
    let totalCost = 0;
    for (const ac of targets) {
      const tp = AIRCRAFT_MAP[ac.typeId];
      const def = Math.max(0, 100 - ac.condition);
      if (def < 1) continue;
      const sc = sizeCategory(tp);
      const cost = Math.round(def * (sc === 'wide' ? 9500 : sc === 'narrow' ? 4800 : 2800));
      if (s.airline.cash < cost) continue;
      s.airline.cash -= cost;
      ac.condition = 100;
      count += 1;
      totalCost += cost;
    }
    if (count === 0) return { ok: false, reason: 'notEnoughCash', count: 0, totalCost: 0 };
    return { ok: true, count, totalCost };
  }

  public getPartnerCandidates(): Rival[] {
    const s = this.state;
    if (!s?.rivals) return [];
    const myStations = new Set<string>([s.airline.hubCode]);
    for (const r of s.routes) {
      myStations.add(r.from);
      myStations.add(r.to);
    }
    return s.rivals
      .filter((rv) => !rv.bankrupt && (myStations.has(rv.hub) || rv.routes.some((p) => myStations.has(p.from) || myStations.has(p.to))))
      .slice(0, 16);
  }

  public signPartnership(rivalId: string, tier: PartnershipTier): { ok: boolean; reason?: string; cost?: number; minRating?: number } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    s.partnerships = s.partnerships || {};
    if (s.partnerships[rivalId] === tier) return { ok: true };
    const cost = tier === 'codeshare' ? 950000 : 350000;
    const minRating = tier === 'codeshare' ? 3.6 : 3.0;
    if ((s.airline.rating || 3.0) < minRating) return { ok: false, reason: 'ratingTooLow', minRating };
    if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= cost;
    s.partnerships[rivalId] = tier;
    return { ok: true, cost };
  }

  // ===================== CABIN TEMPLATES & REFITS (2–5 DAY DOWNTIME) =====================

  public saveCabinTemplate(name: string, typeId: string, cabin: Partial<CabinConfig>): CabinTemplate | null {
    const s = this.state;
    const tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return null;
    s.cabinTemplates = s.cabinTemplates || [];
    const cleanName = String(name || '').trim().slice(0, 26);
    if (!cleanName) return null;
    const norm = normalizeCabin(cabin, tp);
    norm.templateName = cleanName;
    const tpl: CabinTemplate = { id: this.nextId('tpl'), name: cleanName, typeId, cabin: norm };
    s.cabinTemplates.unshift(tpl);
    if (s.cabinTemplates.length > 30) s.cabinTemplates.pop();
    return tpl;
  }

  public deleteCabinTemplate(tplId: string): boolean {
    const s = this.state;
    if (!s?.cabinTemplates) return false;
    const before = s.cabinTemplates.length;
    s.cabinTemplates = s.cabinTemplates.filter((t) => t.id !== tplId);
    return s.cabinTemplates.length !== before;
  }

  public updateCabin(
    acId: string,
    cabin: Partial<CabinConfig>,
    chargeRefit = true
  ): { ok: boolean; reason?: string; refitCost?: number; groundedDays?: number } {
    this.lastCabinError = null;
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac) return { ok: false, reason: 'notFound' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (tp?.isFreighter) {
      ac.cabin = normalizeCabin({}, tp);
      ac.configured = true;
      return { ok: true, refitCost: 0, groundedDays: 0 };
    }

    const pitch = cabin.pitch && (['tight', 'standard', 'spacious'] as const).includes(cabin.pitch) ? cabin.pitch : 'standard';
    const e = Math.max(0, Math.floor(cabin.eco || 0));
    const b = Math.max(0, Math.floor(cabin.biz || 0));
    const f = Math.max(0, Math.floor(cabin.first || 0));
    if (e + b + f < 1) {
      this.lastCabinError = 'minOneSeatWarn';
      return { ok: false, reason: 'minOneSeatWarn' };
    }
    const cap = effectiveCabinUnits(tp, pitch);
    const lavD = lavatoryUnitsDelta(cabin, tp);
    if (e + b * 2.2 + f * 4.0 + lavD > cap + 0.05) {
      this.lastCabinError = 'cabinUsed';
      return { ok: false, reason: 'cabinUsed' };
    }

    const norm = normalizeCabin(cabin, tp);
    const isRefit = chargeRefit && ac.configured;
    const refitCost = isRefit ? computeRefitCost(tp, ac.cabin, norm) : 0;
    if (refitCost > 0 && s.airline.cash < refitCost) {
      this.lastCabinError = 'notEnoughCash';
      return { ok: false, reason: 'notEnoughCash' };
    }

    // Phase 1.2 fix: enforce 2–5 days hangar downtime for delivered aircraft cabin refits
    const groundedDays = isRefit ? computeRefitGroundedDays(tp, ac.cabin, norm) : 0;
    if (refitCost > 0) s.airline.cash -= refitCost;
    ac.cabin = norm;
    ac.configured = true;
    if (groundedDays > 0) {
      ac.groundedDays = Math.max(ac.groundedDays || 0, groundedDays);
      this.pushNews({
        day: s.clock.day,
        category: 'fleet',
        key: 'newsCabinRefitGrounded',
        params: { reg: ac.reg, days: groundedDays },
      });
    }
    this.markScheduleDirty();
    return { ok: true, refitCost, groundedDays };
  }

  public applyTemplateToModel(
    typeId: string,
    cabin: Partial<CabinConfig>
  ): { ok: boolean; reason?: string; count: number; totalCost: number; maxGroundedDays: number } {
    const s = this.state;
    const tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { ok: false, reason: 'notFound', count: 0, totalCost: 0, maxGroundedDays: 0 };
    const norm = normalizeCabin(cabin, tp);
    const matches = s.fleet.filter((ac) => ac.typeId === typeId);
    if (matches.length === 0) return { ok: false, reason: 'notFound', count: 0, totalCost: 0, maxGroundedDays: 0 };

    let totalCost = 0;
    for (const ac of matches) {
      if (ac.configured) totalCost += computeRefitCost(tp, ac.cabin, norm);
    }
    totalCost = Math.round(totalCost);
    if (s.airline.cash < totalCost) {
      return { ok: false, reason: 'notEnoughCash', count: matches.length, totalCost, maxGroundedDays: 0 };
    }

    s.airline.cash -= totalCost;
    let maxGroundedDays = 0;
    for (const ac of matches) {
      const refitDays = ac.configured ? computeRefitGroundedDays(tp, ac.cabin, norm) : 0;
      ac.cabin = cloneJson(norm);
      ac.configured = true;
      if (refitDays > 0) {
        ac.groundedDays = Math.max(ac.groundedDays || 0, refitDays);
        if (refitDays > maxGroundedDays) maxGroundedDays = refitDays;
      }
    }
    this.markScheduleDirty();
    return { ok: true, count: matches.length, totalCost, maxGroundedDays };
  }

  // ===================== FLEET ACQUISITION, EIS GATING & FINANCING =====================

  public getEngineSpec(
    acOrTypeId: Aircraft | AircraftTypeRef | string | null | undefined,
    engineId?: string | null
  ): EngineSpecRef {
    return getEngineSpec(acOrTypeId, engineId);
  }

  public isInProduction(typeId: string, year?: number): boolean {
    const tp = AIRCRAFT_MAP_DATA[typeId];
    if (!tp) return false;
    const effYear = year ?? this.state?.clock.year ?? GAME_CONSTANTS.CURRENT_YEAR;
    return isAircraftAvailableInYear(tp, effYear) && isAircraftInProduction(tp, effYear);
  }

  public getOrderQuote(
    typeId: string,
    qty = 1,
    engineId?: string
  ): {
    typeId: string;
    qty: number;
    engine: EngineSpecRef;
    discount: number;
    unitPrice: number;
    totalPrice: number;
    deposit: number;
    balanceDue: number;
    leadDays: number;
    inProduction: boolean;
    engineCompatible: boolean;
  } | null {
    const tp = AIRCRAFT_MAP[typeId];
    if (!tp) return null;
    const q = Math.max(1, Math.min(10, Math.floor(qty || 1)));
    const eng = getEngineSpec(tp, engineId);
    const engineCompatible = engineId ? isEngineCompatible(tp.id, engineId) : true;
    const inProduction = this.isInProduction(tp.id);
    const disc = q >= 10 ? 0.14 : q >= 5 ? 0.1 : q >= 3 ? 0.05 : 0;
    const unitPrice = Math.round((tp.listPrice + (eng.priceDelta || 0)) * (1 - disc));
    const totalPrice = unitPrice * q;
    const deposit = Math.round(totalPrice * GAME_CONSTANTS.ORDER_DEPOSIT_RATIO);
    const balanceDue = totalPrice - deposit;

    // Phase 1.2 fix: realistic multi-month OEM delivery lead times
    const sc = sizeCategory(tp);
    const [minLead, maxLead] =
      sc === 'wide'
        ? GAME_CONSTANTS.OEM_DELIVERY_DAYS_WIDE
        : sc === 'regional'
          ? GAME_CONSTANTS.OEM_DELIVERY_DAYS_REGIONAL
          : GAME_CONSTANTS.OEM_DELIVERY_DAYS_NARROW;
    const leadDays = Math.min(maxLead, minLead + Math.round(((maxLead - minLead) * (q - 1)) / 9));

    return {
      typeId: tp.id,
      qty: q,
      engine: eng,
      discount: disc,
      unitPrice,
      totalPrice,
      deposit,
      balanceDue,
      leadDays,
      inProduction,
      engineCompatible,
    };
  }

  public orderNewAircraft(
    typeId: string,
    qty = 1,
    engineId?: string
  ): {
    ok: boolean;
    reason?: string;
    order?: AircraftOrder;
    deposit?: number;
    balanceDue?: number;
    discount?: number;
    leadDays?: number;
  } {
    const s = this.state;
    const tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { ok: false, reason: 'notFound' };

    // Phase 1.2 fix: EIS factory production window gating
    if (!this.isInProduction(tp.id, s.clock.year)) {
      return { ok: false, reason: 'outOfProduction' };
    }

    // Strict per-variant engine compatibility check
    if (engineId && !isEngineCompatible(tp.id, engineId)) {
      return { ok: false, reason: 'incompatibleEngine' };
    }

    const qObj = this.getOrderQuote(typeId, qty, engineId);
    if (!qObj) return { ok: false, reason: 'notFound' };
    if (s.airline.cash < qObj.deposit) {
      return { ok: false, reason: 'notEnoughCash', deposit: qObj.deposit };
    }

    s.airline.cash -= qObj.deposit;
    s.aircraftOrders = s.aircraftOrders || [];
    const order: AircraftOrder = {
      id: this.nextId('ord'),
      typeId: tp.id,
      typeName: tp.name,
      engineId: qObj.engine.id,
      engineName: qObj.engine.name,
      qty: qObj.qty,
      discount: qObj.discount,
      unitPrice: qObj.unitPrice,
      totalPrice: qObj.totalPrice,
      depositPaid: qObj.deposit,
      balanceDue: qObj.balanceDue,
      totalDays: qObj.leadDays,
      daysLeft: qObj.leadDays,
      orderedDay: s.clock.day,
    };
    s.aircraftOrders.push(order);
    this.pushNews({
      day: s.clock.day,
      category: 'fleet',
      key: 'newsOemOrderPlaced',
      params: { qty: qObj.qty, type: tp.name, engine: qObj.engine.name, days: qObj.leadDays },
    });
    return {
      ok: true,
      order,
      deposit: qObj.deposit,
      balanceDue: qObj.balanceDue,
      discount: qObj.discount,
      leadDays: qObj.leadDays,
    };
  }

  public leaseAircraft(
    typeId: string,
    engineId?: string,
    termMonths: DryLeaseTermMonths = 12
  ): { ok: boolean; reason?: string; aircraft?: Aircraft; leaseMonthly?: number; termMonths?: DryLeaseTermMonths } {
    const s = this.state;
    const tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { ok: false, reason: 'notFound' };
    if (engineId && !isEngineCompatible(tp.id, engineId)) {
      return { ok: false, reason: 'incompatibleEngine' };
    }
    const eng = getEngineSpec(tp, engineId);
    const leaseAdj = Math.round((eng.priceDelta || 0) * 0.0045);
    const baseMonthly = Math.max(50000, Math.round(tp.monthlyLease + leaseAdj));
    const monthlyLease = computeDryLeaseMonthly(baseMonthly, termMonths);
    if (s.airline.cash < monthlyLease) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= monthlyLease;

    const ac: Aircraft = {
      id: this.nextId('ac'),
      reg: randomReg(s.airline.iata, this.rng),
      typeId,
      engineId: eng.id,
      ownership: 'lease',
      leaseMonthly: monthlyLease,
      leaseTermMonths: termMonths,
      leaseStartDay: s.clock.day,
      leaseDaysLeft: termMonths * 30,
      wetWeekly: 0,
      wetDaysLeft: 0,
      baseCode: s.airline.hubCode,
      ageYears: 0.6 + Math.round(this.rng() * 18) / 10,
      condition: 98,
      flightHours: Math.round(500 + this.rng() * 1000),
      fhSinceA: 40,
      fhSinceC: 400,
      groundedDays: 0,
      cabin: distanceTemplate(tp, 'medium'),
      configured: false,
      assignments: [],
      lastDutyHours: 0,
      lastCrewMode: 'ok',
      lastDelayMin: 0,
      weeklyMaintDay: Math.floor(this.rng() * 7),
    };
    s.fleet.push(ac);
    this.indexes.addAircraft(ac);
    this.markScheduleDirty();
    this.checkMilestones();
    return { ok: true, aircraft: ac, leaseMonthly: monthlyLease, termMonths };
  }

  public wetLeaseAircraft(
    typeId: string,
    weeks = 8,
    engineId?: string
  ): { ok: boolean; reason?: string; aircraft?: Aircraft; wetWeekly?: number } {
    const s = this.state;
    const tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { ok: false, reason: 'notFound' };
    if (engineId && !isEngineCompatible(tp.id, engineId)) {
      return { ok: false, reason: 'incompatibleEngine' };
    }
    const eng = getEngineSpec(tp, engineId);
    const wetAdj = Math.round((eng.priceDelta || 0) * 0.0011);
    const wetWeekly = Math.max(20000, Math.round(tp.wetLeaseWeekly + wetAdj));
    if (s.airline.cash < wetWeekly) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= wetWeekly;

    const ac: Aircraft = {
      id: this.nextId('ac'),
      reg: `WL-${randomReg(s.airline.iata, this.rng).slice(-3)}`,
      typeId,
      engineId: eng.id,
      ownership: 'wet',
      leaseMonthly: 0,
      wetWeekly,
      wetDaysLeft: Math.max(4, Math.min(24, weeks || 8)) * 7,
      baseCode: s.airline.hubCode,
      ageYears: 3.5,
      condition: 96,
      flightHours: 8400,
      fhSinceA: 0,
      fhSinceC: 0,
      groundedDays: 0,
      cabin: distanceTemplate(tp, 'medium'),
      configured: false,
      assignments: [],
      lastDutyHours: 0,
      lastCrewMode: 'wet',
      lastDelayMin: 0,
      weeklyMaintDay: -1,
    };
    s.fleet.push(ac);
    this.indexes.addAircraft(ac);
    this.markScheduleDirty();
    this.checkMilestones();
    return { ok: true, aircraft: ac, wetWeekly };
  }

  public buyUsedAircraft(usedId: string): { ok: boolean; reason?: string; aircraft?: Aircraft } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const idx = s.usedMarket.findIndex((u) => u.id === usedId);
    if (idx === -1) return { ok: false, reason: 'notFound' };
    const u = s.usedMarket[idx];
    if (s.airline.cash < u.price) return { ok: false, reason: 'notEnoughCash' };

    s.airline.cash -= u.price;
    s.usedMarket.splice(idx, 1);
    const tp = AIRCRAFT_MAP[u.typeId];
    const engId = u.engineId && ENGINE_MAP[u.engineId] ? getEngineSpec(tp, u.engineId).id : defaultEngineId(tp);
    const ac: Aircraft = {
      id: this.nextId('ac'),
      reg: randomReg(s.airline.iata, this.rng),
      typeId: u.typeId,
      engineId: engId,
      ownership: 'owned',
      purchasePrice: u.price,
      leaseMonthly: 0,
      wetWeekly: 0,
      wetDaysLeft: 0,
      baseCode: s.airline.hubCode,
      ageYears: u.ageYears,
      condition: u.condition,
      flightHours: u.flightHours,
      fhSinceA: Math.round(u.flightHours % 500),
      fhSinceC: Math.round(u.flightHours % 3500),
      groundedDays: 0,
      cabin: normalizeCabin(u.cabin, tp),
      configured: false,
      assignments: [],
      lastDutyHours: 0,
      lastCrewMode: 'ok',
      lastDelayMin: 0,
      weeklyMaintDay: Math.floor(this.rng() * 7),
    };
    s.fleet.push(ac);
    this.indexes.addAircraft(ac);
    this.markScheduleDirty();
    this.checkMilestones();
    return { ok: true, aircraft: ac };
  }

  public getSaleLeasebackEstimate(acId: string): { cashGain: number; leaseMonthly: number } | null {
    const ac = this.indexes.getAircraft(acId);
    if (!ac || ac.ownership !== 'owned') return null;
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return null;
    const rawGain = Math.round(tp.listPrice * Math.max(0.24, 0.72 - (ac.ageYears || 0) * 0.036) * (ac.condition / 100));
    const cashGain = ac.purchasePrice && ac.purchasePrice > 0 ? Math.min(rawGain, Math.round(ac.purchasePrice * 0.85)) : rawGain;
    const leaseMonthly = Math.round(tp.monthlyLease * 1.05);
    return { cashGain, leaseMonthly };
  }

  public saleLeaseback(acId: string): { ok: boolean; reason?: string; cashGain?: number; leaseMonthly?: number } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac) return { ok: false, reason: 'notFound' };
    if (ac.ownership !== 'owned') return { ok: false, reason: 'notOwned' };
    const est = this.getSaleLeasebackEstimate(acId);
    if (!est) return { ok: false, reason: 'notFound' };
    s.airline.cash += est.cashGain;
    ac.ownership = 'lease';
    ac.leaseMonthly = est.leaseMonthly;
    this.updateCreditRating();
    return { ok: true, cashGain: est.cashGain, leaseMonthly: est.leaseMonthly };
  }

  public removeAircraft(acId: string): { aircraft: Aircraft; refund: number } | null {
    const s = this.state;
    if (!s) return null;
    const idx = s.fleet.findIndex((a) => a.id === acId);
    if (idx === -1) return null;
    const [ac] = s.fleet.splice(idx, 1);
    const tp = AIRCRAFT_MAP[ac.typeId];
    let refund = 0;
    if (ac.ownership === 'owned' && tp) {
      const marketVal = Math.round(tp.listPrice * Math.max(0.22, 0.72 - ac.ageYears * 0.036) * (ac.condition / 100));
      refund = ac.purchasePrice && ac.purchasePrice > 0 ? Math.min(marketVal, Math.round(ac.purchasePrice * 0.9)) : marketVal;
    } else if (ac.ownership === 'lease') {
      refund = Math.round(ac.leaseMonthly * 0.35);
    }
    s.airline.cash += refund;
    this.indexes.removeAircraft(acId);
    this.markScheduleDirty();
    return { aircraft: ac, refund };
  }

  // ===================== FINANCE, LOANS, HEDGING & BRAND =====================

  public addFuelHedge(pct: number, weeks: number): { ok: boolean; hedge?: FuelHedge } {
    const s = this.state;
    if (!s) return { ok: false };
    const cur = s.fuelHedges.reduce((a, h) => a + h.pct, 0);
    const ap = Math.min(pct, Math.max(0, 100 - cur));
    if (ap <= 0) return { ok: false };
    const h: FuelHedge = {
      id: this.nextId('hg'),
      pct: ap,
      lockedPrice: Math.round((s.fuelPrice + 0.02) * 100) / 100,
      daysLeft: weeks * 7,
      totalDays: weeks * 7,
    };
    s.fuelHedges.push(h);
    return { ok: true, hedge: h };
  }

  public getCreditLimit(): number {
    const s = this.state;
    if (!s) return 25000000;
    let fleetEquity = 0;
    for (const ac of s.fleet) {
      if (ac.ownership !== 'owned') continue;
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) continue;
      fleetEquity += Math.round(tp.listPrice * Math.max(0.22, 0.72 - (ac.ageYears || 0) * 0.036) * (ac.condition / 100));
    }
    const revBase = Math.max(0, s.lastPL?.totalRev || 0) * 60;
    return Math.max(25000000, Math.round(20000000 + fleetEquity * 0.6 + revBase));
  }

  public takeLoan(
    amount: number,
    termDays: number,
    force = false
  ): { ok: boolean; reason?: string; loan?: Loan } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const curDebt = s.loans.reduce((a, l) => a + l.remaining, 0);
    if (!force && (s.loans.length >= 3 || curDebt + amount > this.getCreditLimit())) {
      return { ok: false, reason: 'loanLimitReached' };
    }
    const r = s.airline.creditRating;
    const apr = r === 'AAA' ? 0.065 : r === 'AA' ? 0.075 : r === 'A' ? 0.088 : r === 'BBB' ? 0.11 : 0.145;
    const total = Math.round(amount * (1 + apr * (termDays / 365)));
    const loan: Loan = {
      id: this.nextId('ln'),
      principal: amount,
      remaining: total,
      apr,
      dailyPayment: Math.round(total / termDays),
      daysLeft: termDays,
    };
    s.loans.push(loan);
    s.airline.cash += amount;
    this.updateCreditRating();
    return { ok: true, loan };
  }

  public payOffLoan(id: string): { ok: boolean; reason?: string } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const idx = s.loans.findIndex((l) => l.id === id);
    if (idx === -1) return { ok: false, reason: 'notFound' };
    const ln = s.loans[idx];
    if (s.airline.cash < ln.remaining) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= ln.remaining;
    s.loans.splice(idx, 1);
    this.updateCreditRating();
    return { ok: true };
  }

  public updateCreditRating(): void {
    const s = this.state;
    if (!s) return;
    const debt = s.loans.reduce((a, l) => a + l.remaining, 0);
    const c = s.airline.cash;
    let fleetEquity = 0;
    for (const ac of s.fleet) {
      if (ac.ownership !== 'owned') continue;
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) continue;
      fleetEquity += Math.round(tp.listPrice * Math.max(0.22, 0.72 - (ac.ageYears || 0) * 0.036) * (ac.condition / 100));
    }
    const netWorth = c + fleetEquity - debt;
    const debtRatio = netWorth > 0 ? debt / netWorth : 10;
    s.airline.creditRating =
      netWorth > 40e6 && c > 15e6 && debtRatio < 0.25
        ? 'AAA'
        : netWorth > 20e6 && c > 8e6 && debtRatio < 0.55
          ? 'AA'
          : netWorth > 6e6 && c > 2e6 && debtRatio < 1.15
            ? 'A'
            : netWorth > 0 && debtRatio < 2.2
              ? 'BBB'
              : 'BB';
  }

  public toggleDirector(dirId: string): { ok: boolean; reason?: string; hired?: boolean } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const dir = DIRECTORS.find((d) => d.id === dirId);
    if (!dir) return { ok: false, reason: 'notFound' };
    s.directors = s.directors || {};
    s.airline.automation = s.airline.automation || { autoMaint: false, autoPricing: false, autoHedge: false, autoCrew: true };
    if (s.directors[dirId]) {
      delete s.directors[dirId];
      if (dir.autoFlag) s.airline.automation[dir.autoFlag] = false;
      if (dir.autoFlag === 'autoCrew' && s.crew) s.crew.autoHire = false;
      return { ok: true, hired: false };
    }
    s.directors[dirId] = true;
    if (dir.autoFlag) s.airline.automation[dir.autoFlag] = true;
    if (dir.autoFlag === 'autoCrew' && s.crew) s.crew.autoHire = true;
    return { ok: true, hired: true };
  }

  public upgradeFFP(name?: string, tier?: FfpTierId): { ok: boolean; reason?: string; cost?: number } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    s.ffp = s.ffp || { name: `${(s.airline.name || 'SkyLine').split(/\s+/)[0]}Miles`, tier: 'none', members: 0 };
    const cleanName = name && name.trim() ? name.trim().slice(0, 28) : s.ffp.name;
    const targetTier: FfpTierId = tier || s.ffp.tier || 'none';
    if (!FFP_TIERS.some((f) => f.id === targetTier)) return { ok: false, reason: 'invalidTier' };
    const curObj = getFfpTierObj(s.ffp.tier || 'none', FFP_TIERS);
    const newObj = getFfpTierObj(targetTier, FFP_TIERS);
    const cost = Math.max(0, newObj.setupCost - curObj.setupCost);
    if (cost > 0 && s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash', cost };
    s.airline.cash -= cost;
    s.ffp.name = cleanName;
    s.ffp.tier = newObj.id;
    this.computeAirlineRating();
    return { ok: true, cost };
  }

  public updateLivery(livery: Partial<{ primary: string; secondary: string; pattern: string; logoId: string }>): void {
    const s = this.state;
    if (!s) return;
    if (livery.primary) {
      s.airline.livery.primary = livery.primary;
      s.airline.color = livery.primary;
    }
    if (livery.secondary) s.airline.livery.secondary = livery.secondary;
    if (livery.pattern) s.airline.livery.pattern = livery.pattern;
    if (livery.logoId) s.airline.logoId = livery.logoId;
    this.computeAirlineRating();
  }

  public updateBrand(opts: {
    ancillary?: Partial<AncillaryConfig>;
    ifeTier?: number;
    automation?: Partial<AutomationConfig>;
    quickStartDismissed?: boolean;
  }): void {
    const s = this.state;
    if (!s) return;
    if (opts.ancillary) {
      s.airline.ancillary = { ...s.airline.ancillary, ...opts.ancillary };
    }
    if (typeof opts.ifeTier === 'number') {
      s.airline.ifeTier = Math.max(0, Math.min(2, Math.floor(opts.ifeTier)));
    }
    if (opts.automation) {
      s.airline.automation = { ...s.airline.automation, ...opts.automation };
      if (opts.automation.autoCrew !== undefined && s.crew) {
        s.crew.autoHire = opts.automation.autoCrew;
      }
    }
    if (opts.quickStartDismissed !== undefined) {
      s.quickStartDismissed = opts.quickStartDismissed;
    }
    this.computeAirlineRating();
  }

  public setMaintBudget(pct: number): void {
    if (!this.state) return;
    this.state.airline.maintBudgetPct = Math.max(60, Math.min(140, Math.round(pct)));
  }

  public setCrisisPolicy(
    crisisId: string,
    choiceIdx: CrisisPolicyChoiceIndex
  ): { ok: boolean; crisisId: string; choiceIdx: CrisisPolicyChoiceIndex } {
    const s = this.state;
    if (!s) return { ok: false, crisisId, choiceIdx: 1 };
    const normalized: CrisisPolicyChoiceIndex = choiceIdx === 0 ? 0 : choiceIdx === 2 ? 2 : 1;
    s.crisisPolicies = s.crisisPolicies || createDefaultCrisisPolicies(CRISES);
    s.crisisPolicies[crisisId] = normalized;
    return { ok: true, crisisId, choiceIdx: normalized };
  }

  private applyCrisisPolicyChoice(
    crisis: Pick<ActiveCrisis, 'id' | 'icon' | 'region' | 'trTitle' | 'enTitle' | 'choices'>,
    autoApplied = true
  ): CrisisLogEntry | null {
    const s = this.state;
    if (!s || !crisis || !crisis.choices?.length) return null;
    s.crisisPolicies = s.crisisPolicies || createDefaultCrisisPolicies(CRISES);
    s.crisisHistory = Array.isArray(s.crisisHistory) ? s.crisisHistory : [];
    const resolved = getCrisisPolicyChoice(crisis, s.crisisPolicies);
    const ch = resolved.choice;

    s.airline.cash += ch.cash || 0;
    s.airline.repModifier = Math.max(-0.8, Math.min(0.8, (s.airline.repModifier || 0) + (ch.rep || 0) * 5.0));
    if (ch.demandDays) {
      s.activeEvents.push({
        id: `cr_${crisis.id}_${s.clock.day}`,
        region: crisis.region ?? null,
        fuelMult: ch.fuelMult || 1.0,
        demandMult: ch.demandMult || 1.0,
        delayBoost: ch.delayBoost || 0,
        daysLeft: ch.demandDays,
        key: `crisis_${crisis.id}_${ch.id}`,
        tr: `${crisis.trTitle || crisis.id}: ${ch.tr || ch.id}`,
        en: `${crisis.enTitle || crisis.id}: ${ch.en || ch.id}`,
      });
    }

    const logEntry: CrisisLogEntry = {
      id: this.nextId('crlog'),
      day: s.clock.day,
      crisisId: crisis.id,
      icon: crisis.icon || 'warn',
      titleEn: crisis.enTitle || crisis.id,
      titleTr: crisis.trTitle || crisis.id,
      choiceIndex: resolved.choiceIndex,
      choiceId: ch.id,
      choiceEn: ch.en || ch.id,
      choiceTr: ch.tr || ch.id,
      cashDelta: ch.cash || 0,
      repDelta: ch.rep || 0,
      fuelMult: ch.fuelMult,
      demandMult: ch.demandMult,
      delayBoost: ch.delayBoost,
      demandDays: ch.demandDays,
      autoApplied,
    };
    s.crisisHistory.unshift(logEntry);
    if (s.crisisHistory.length > 60) s.crisisHistory.length = 60;

    this.pushNews({
      day: s.clock.day,
      category: 'crisis',
      key: 'newsCrisisAutoHandled',
      params: {
        crisisId: crisis.id,
        choiceId: ch.id,
        policyIdx: resolved.choiceIndex,
        mode: resolved.mode,
      },
      tr: `${crisis.trTitle || crisis.id} — Otomatik politika: ${ch.tr || ch.id}`,
      en: `${crisis.enTitle || crisis.id} — Auto policy: ${ch.en || ch.id}`,
    });
    this.computeAirlineRating();
    return logEntry;
  }

  public resolveCrisis(choiceId: string): { ok: boolean; choice?: ActiveCrisis['choices'][number] } {
    const s = this.state;
    const cr = s?.activeCrisis;
    if (!s || !cr) return { ok: false };
    const ch = cr.choices.find((c) => c.id === choiceId) || cr.choices[0];
    s.airline.cash += ch.cash || 0;
    s.airline.repModifier = Math.max(-0.8, Math.min(0.8, (s.airline.repModifier || 0) + (ch.rep || 0) * 5.0));
    if (ch.demandDays) {
      s.activeEvents.push({
        id: `cr_${cr.id}`,
        region: cr.region,
        fuelMult: ch.fuelMult || 1.0,
        demandMult: ch.demandMult || 1.0,
        delayBoost: ch.delayBoost || 0,
        daysLeft: ch.demandDays,
        key: `crisis_${cr.id}_${ch.id}`,
        tr: `${cr.trTitle || cr.id}: ${ch.tr || ch.id}`,
        en: `${cr.enTitle || cr.id}: ${ch.en || ch.id}`,
      });
    }
    this.pushNews({
      day: s.clock.day,
      category: 'crisis',
      key: 'newsCrisisResolved',
      params: { crisisId: cr.id, choiceId: ch.id },
      tr: `${cr.trTitle || cr.id} — ${ch.tr || ch.id}`,
      en: `${cr.enTitle || cr.id} — ${ch.en || ch.id}`,
    });
    s.activeCrisis = null;
    this.computeAirlineRating();
    return { ok: true, choice: ch };
  }

  public setRouteSeasonalProfile(
    routeId: string,
    profile: SeasonalProfile
  ): { ok: boolean; reason?: string; routeId: string; profile: SeasonalProfile } {
    const r = this.indexes.getRoute(routeId);
    if (!r) return { ok: false, reason: 'notFound', routeId, profile };
    const clean: SeasonalProfile =
      profile === 'summer_peak' || profile === 'winter_peak' ? profile : 'flat';
    r.seasonalProfile = clean;
    return { ok: true, routeId, profile: clean };
  }

  // ===================== CAPACITY & DAILY MARKET CLEARING =====================

  public getRouteCapacity(routeId: string) {
    const route = this.indexes.getRoute(routeId);
    const distKm = route ? route.distKm : 1500;
    const refs = this.indexes.getAssignmentsForRoute(routeId);

    let eco = 0;
    let biz = 0;
    let first = 0;
    let freq = 0;
    let paxFreq = 0;
    let freighterFreq = 0;
    let cargoTonCap = 0;
    let freighterTonCap = 0;
    let avgC = 0;
    let avgScore = 0;
    let avgBizB = 0;
    let avgTourB = 0;
    let avgAnc = 0;
    let avgCater = 0;
    let avgCond = 0;
    let w = 0;
    let wPax = 0;

    for (const ref of refs) {
      const ac = this.indexes.getAircraft(ref.acId);
      if (!ac || (ac.groundedDays || 0) > 0) continue;
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp || ref.freqPerDay <= 0) continue;

      const f = ref.freqPerDay;
      freq += f;
      cargoTonCap += (tp.cargoTon || 3.0) * f * 2;
      avgCond += ac.condition * f;
      w += f;
      if (tp.isFreighter) {
        freighterFreq += f;
        freighterTonCap += (tp.cargoTon || 0) * f * 2;
      } else {
        paxFreq += f;
        eco += ac.cabin.eco * f * 2;
        biz += ac.cabin.biz * f * 2;
        first += ac.cabin.first * f * 2;
        const ev = evaluateCabinSpec(tp, ac.cabin, distKm);
        avgC += ev.comfortMult * f;
        avgScore += ev.comfortScore * f;
        avgBizB += ev.bizBonus * f;
        avgTourB += ev.tourBonus * f;
        avgAnc += ev.ancillaryPerPax * f;
        avgCater += ev.caterCostPerPax * f;
        wPax += f;
      }
    }

    eco = Math.round(eco);
    biz = Math.round(biz);
    first = Math.round(first);
    return {
      eco,
      biz,
      first,
      total: eco + biz + first,
      freq: Math.round(freq * 10) / 10,
      paxFreq: Math.round(paxFreq * 10) / 10,
      freighterFreq: Math.round(freighterFreq * 10) / 10,
      cargoTonCap: Math.round(cargoTonCap * 10) / 10,
      freighterTonCap: Math.round(freighterTonCap * 10) / 10,
      isCargoOnly: freq > 0 && paxFreq === 0 && freighterFreq > 0,
      avgComfort: wPax ? avgC / wPax : 1.0,
      avgComfortScore: wPax ? Math.round(avgScore / wPax) : 65,
      avgBizBonus: wPax ? avgBizB / wPax : 0,
      avgTourBonus: wPax ? avgTourB / wPax : 0,
      avgAncPerPax: wPax ? avgAnc / wPax : 6,
      avgCaterCost: wPax ? avgCater / wPax : 5,
      avgCond: w ? avgCond / w : 92,
    };
  }

  public getEventDemandMult(codeA: string, codeB: string): number {
    if (!this.state) return 1.0;
    return getEventDemandMult(this.state, AIRPORT_MAP, codeA, codeB);
  }

  public simulateDay(commit = true, opts: { skipWeeklyRivals?: boolean } = {}): SimulateDayResult | null {
    const s = this.state;
    if (!s) return null;
    const routes = s.routes;
    if (!routes.length && !commit) return null;

    const dow = (s.clock.day - 1) % 7;
    const bizDow = [1.22, 1.18, 1.04, 1.2, 1.14, 0.64, 0.78][dow];
    const tourDow = [0.86, 0.82, 0.85, 0.96, 1.26, 1.36, 1.28][dow];

    const rating = this.computeAirlineRating();
    const bmSpec = this.getBusinessModelSpec();
    const baseAncPerPax = getAncPerPax(s.airline.ancillary);
    const ancDelta = getAncSatDelta(s.airline.ancillary);
    const maintMult = s.airline.maintBudgetPct / 100;
    const ffpObj = getFfpTierObj(s.ffp?.tier || 'none', FFP_TIERS);
    const ffpBizBoost = ffpObj.bizBoost || 0;
    const dirPricingMult = s.directors?.vp_pricing ? 1.03 : 1.0;
    const dirMaintMult = s.directors?.vp_maint ? 0.9 : 1.0;
    const dirOpsDelayMult = s.directors?.vp_ops ? 0.85 : 1.0;
    const dirFuelMult = s.directors?.vp_fuel ? 0.96 : 1.0;
    let totalStationInvUpkeep = 0;
    if (s.stationInvestments) {
      for (const inv of Object.values(s.stationInvestments)) {
        totalStationInvUpkeep += computeStationInvestmentBenefits(inv).dailyUpkeepUsd;
      }
    }

    const legStats: Record<string, LegDailyStats> = {};
    const adj: Record<string, SpokeEdge[]> = {};

    for (const r of routes) {
      const cap = this.getRouteCapacity(r.id);
      legStats[r.id] = {
        route: r,
        capEco: cap.eco,
        capBiz: cap.biz,
        capFirst: cap.first,
        remEco: cap.eco,
        remBiz: cap.biz,
        remFirst: cap.first,
        freq: cap.freq,
        cargoTonCap: 0,
        freighterTonCap: cap.freighterTonCap || 0,
        cargoTonCarried: 0,
        cargoRevMax: 0,
        isCargoOnly: cap.isCargoOnly,
        waves: {},
        avgComfort: cap.avgComfort,
        avgComfortScore: cap.avgComfortScore,
        avgBizBonus: cap.avgBizBonus,
        avgTourBonus: cap.avgTourBonus,
        avgAncPerPax: cap.avgAncPerPax,
        avgCaterCost: cap.avgCaterCost,
        avgCond: cap.avgCond,
        directPax: 0,
        connectPax: 0,
        bizSegPax: 0,
        tourSegPax: 0,
        ecoPax: 0,
        bizPax: 0,
        firstPax: 0,
        ecoRev: 0,
        premRev: 0,
        cargoRev: 0,
        ticketRev: 0,
        ancillaryRev: 0,
        fuelCost: 0,
        airportCost: 0,
        atcCost: 0,
        deicingCost: 0,
        curfewCost: 0,
        crewCost: 0,
        maintCost: 0,
        amenityCost: 0,
        leaseAlloc: 0,
        delayCompCost: 0,
        marketDemTotal: 0,
        avgDelayMin: 0,
        otpPct: 96,
        gateComfortDelta: 0,
        gateWeight: 0,
      };
      if (cap.freq > 0 && !cap.isCargoOnly) {
        if (!adj[r.from]) adj[r.from] = [];
        if (!adj[r.to]) adj[r.to] = [];
        adj[r.from].push({ to: r.to, routeId: r.id });
        adj[r.to].push({ to: r.from, routeId: r.id });
      }
    }

    let globalDelayBoost = 0;
    for (const ev of s.activeEvents) {
      if (ev.delayBoost) globalDelayBoost += ev.delayBoost;
    }

    const routeDelays: Record<string, number[]> = {};
    let totalFl = 0;
    let onTimeFl = 0;
    let totalLeaseDaily = 0;
    let totalCrewExtra = 0;

    let crewReq = this.getCrewRequirements();
    const salMult = s.crew?.salaryTier === 'high' ? 1.18 : s.crew?.salaryTier === 'low' ? 0.86 : 1.0;
    let autoOpsCashAlreadyDeducted = 0;

    if (commit && s.crew?.autoHire && s.airline.automation?.autoCrew && crewReq.shortage > 0) {
      const fillRes = this.autoFillCrew();
      if (fillRes.cost) autoOpsCashAlreadyDeducted += fillRes.cost;
      crewReq = this.getCrewRequirements();
    }

    const shortageDelayAdd = crewReq.shortage > 0 ? Math.min(0.28, crewReq.shortage * 0.03) : 0;
    if (crewReq.shortage > 0) totalCrewExtra += crewReq.shortage * 620;

    const partnerTierCount = { interline: 0, codeshare: 0 };
    const rivalById = new Map<string, Rival>();
    for (const rv of s.rivals) rivalById.set(rv.id, rv);
    for (const [pid, tier] of Object.entries(s.partnerships || {})) {
      const pRv = rivalById.get(pid);
      if (pRv?.bankrupt) continue;
      if (tier === 'codeshare') partnerTierCount.codeshare += 1;
      else partnerTierCount.interline += 1;
    }
    const partnerTransferBoost = 1 + Math.min(0.45, partnerTierCount.interline * 0.12 + partnerTierCount.codeshare * 0.22);

    // Aircraft operating pass (O(F * A) using SimIndexes!)
    for (const ac of s.fleet) {
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) continue;
      const sc = sizeCategory(tp);
      const eng = getEngineSpec(ac);
      const dailyLease =
        ac.ownership === 'lease'
          ? ac.leaseMonthly / 30
          : ac.ownership === 'wet'
            ? ac.wetWeekly / 7
            : tp.listPrice * 0.00011;
      if (ac.ownership !== 'owned') totalLeaseDaily += dailyLease;

      if ((ac.groundedDays || 0) > 0) {
        if (commit) {
          ac.groundedDays -= 1;
          if (ac.groundedDays === 0) this.markScheduleDirty();
        }
        continue;
      }

      let dailyH = 0;
      let maxLegH = 0;
      let carryDelay = 0;
      const totalAssignedH = Math.max(1, this.getAircraftUsedHours(ac));
      const legCount = ac.assignments.reduce((acc, a) => acc + a.freqPerDay, 0);
      const slackPerLeg = legCount > 0 ? Math.min(45, Math.max(0, (24 - totalAssignedH) * 60) / legCount) : 60;
      const overdueA = ac.ownership !== 'wet' && (ac.fhSinceA || 0) >= 500;
      const overdueC = ac.ownership !== 'wet' && (ac.fhSinceC || 0) >= 3500;

      for (const asg of ac.assignments) {
        const ls = legStats[asg.routeId];
        if (!ls) continue;
        const r = ls.route;
        const f = asg.freqPerDay;
        const a = AIRPORT_MAP[r.from];
        const b = AIRPORT_MAP[r.to];
        if (!a || !b) continue;

        const wv: WaveId = VALID_WAVES.includes(asg.wave) ? asg.wave : 'morning';
        ls.waves[wv] = true;

        const evCab = evaluateCabinSpec(tp, ac.cabin, r.distKm);
        const ghTier = this.getRouteGroundTier(r);
        const ghFeeMult = ghTier === 'self' ? 0.68 : ghTier === 'economy' ? 0.88 : 1.0;
        const ghDelayMult = ghTier === 'self' ? 0.6 : ghTier === 'economy' ? 1.25 : 1.0;
        const legH = r.distKm / tp.speedKmh + 0.42;
        if (legH > maxLegH) maxLegH = legH;
        const roundH = legH * 2 * f;
        dailyH += roundH;

        const invA = computeStationInvestmentBenefits(s.stationInvestments?.[r.from]);
        const invB = computeStationInvestmentBenefits(s.stationInvestments?.[r.to]);
        const stationHandlingMult = (invA.handlingCostMult + invB.handlingCostMult) / 2;
        const stationWeatherDelayMult = (invA.weatherDelayMult + invB.weatherDelayMult) / 2;
        const stationCargoCaptureMult = Math.max(invA.cargoCaptureMult, invB.cargoCaptureMult);
        const stationCargoFeeMult = Math.min(invA.cargoFeeMult, invB.cargoFeeMult);

        // Cargo revenue: dedicated freighter vs belly cargo
        const tonCap = (tp.cargoTon || 3.0) * 2 * f;
        let cargoKg = 0;
        let cargoRev = 0;
        let cargoRevMax = 0;
        if (tp.isFreighter) {
          const fTrade = Math.min(1.85, Math.pow(a.gdp * b.gdp, 0.55));
          const rivalsCnt = this.indexes.getRivalsOnPair(r.from, r.to).length;
          const cargoMacro = 0.72 + 0.28 * (s.macro?.demandIndex || 1.0);
          const baseCargoPool =
            getBaseCargoDemandTon(r.from, r.to, AIRPORT_MAP) *
            cargoMacro *
            stationCargoCaptureMult *
            (1 / (1 + rivalsCnt * 0.28));
          const maxUtil = Math.min(0.95, Math.max(0.45, 0.42 + fTrade * 0.28 + (rivalsCnt === 0 ? 0.06 : -Math.min(0.1, rivalsCnt * 0.02))));
          const totalFCap = Math.max(tonCap, ls.freighterTonCap || tonCap);
          const fCargoLoad = Math.min(maxUtil, baseCargoPool / Math.max(1, totalFCap));
          cargoKg = tonCap * 1000 * fCargoLoad;
          const freightYield =
            (0.26 + r.distKm * 0.00034) *
            (0.62 + fTrade * 0.22) *
            cargoMacro *
            (bmSpec.cargoYieldMult || 1.0);
          cargoRev = cargoKg * freightYield;
          cargoRevMax = tonCap * 1000 * freightYield;
        } else {
          const tradeF = Math.min(1.8, Math.pow(a.gdp * b.gdp, 0.55));
          const cargoLoad = Math.min(1.0, (0.42 + tradeF * 0.34) * stationCargoCaptureMult);
          cargoKg = tonCap * 1000 * cargoLoad;
          const bellyYield = (0.28 + r.distKm * 0.00048) * (s.macro?.demandIndex || 1.0) * (bmSpec.cargoYieldMult || 1.0);
          cargoRev = cargoKg * bellyYield;
          cargoRevMax = tonCap * 1000 * bellyYield;
        }
        ls.cargoTonCap += tonCap;
        ls.cargoTonCarried += cargoKg / 1000;
        ls.cargoRev += cargoRev;
        ls.cargoRevMax += cargoRevMax;

        const windM = commit ? 0.97 + this.rng() * 0.06 : 1.0;
        const fuelLiters =
          (r.distKm * 2 * tp.fuelBurnPerKm + 2 * (tp.climbFuelL || 600)) *
          evCab.fuelWeightMult *
          (eng.fuelMult || 1.0) *
          windM *
          f;
        const fuel = fuelLiters * s.fuelPrice * dirFuelMult;
        const sizeMult = sc === 'wide' ? 1.75 : sc === 'narrow' ? 1.0 : 0.65;
        const gateA = this.getStationGateMode(r.from);
        const gateB = this.getStationGateMode(r.to);
        const routeGateMode: GateMode = gateA === 'remote' || gateB === 'remote' ? 'remote' : 'contact';
        const opsCh = computeSectorOpsCharges(a, b, r.distKm, tp, f, s, this.indexes, AIRPORT_MAP, gateA, gateB);
        const cA = this.getAirportCongestion(r.from);
        const cB = this.getAirportCongestion(r.to);

        // Contact Gate vs Remote Stand bumping outcome
        const schedHours = asg.departureHours && asg.departureHours.length > 0 ? asg.departureHours : [];
        const repHour = schedHours.length > 0 ? schedHours[0] : wv === 'night' ? 23 : wv === 'evening' ? 18 : wv === 'midday' ? 13 : 8;
        const trA = this.getAirportTraffic(r.from);
        const trB = this.getAirportTraffic(r.to);
        const gateOutA = computeGateAssignmentOutcome(
          a,
          repHour,
          Math.max(1, trA.totalDailyDeps / 16),
          invA.dedicatedGates,
          !!bmSpec.preferRemoteStand,
          s.regionWeather[a.region] || 'clear'
        );
        const gateOutB = computeGateAssignmentOutcome(
          b,
          repHour,
          Math.max(1, trB.totalDailyDeps / 16),
          invB.dedicatedGates,
          !!bmSpec.preferRemoteStand,
          s.regionWeather[b.region] || 'clear'
        );
        const regFeeMultA = a.trafficTier === 1 || a.annualPaxM < 5 ? (bmSpec.regionalFeeMult || 1.0) : 1.0;
        const regFeeMultB = b.trafficTier === 1 || b.annualPaxM < 5 ? (bmSpec.regionalFeeMult || 1.0) : 1.0;
        const cargoFeeFactor = tp.isFreighter ? stationCargoFeeMult : 1.0;
        const gateFeeDelta = ((gateOutA.feeDeltaUsd || 0) + (gateOutB.feeDeltaUsd || 0)) * f;
        const baseApFees =
          ((a.landingFee + a.slotFee) * opsCh.feeModA * regFeeMultA +
            (b.landingFee + b.slotFee) * opsCh.feeModB * regFeeMultB) *
          sizeMult *
          ghFeeMult *
          stationHandlingMult *
          cargoFeeFactor *
          (cA > 75 || cB > 75 ? 1.18 : 1.0) *
          f;
        const apFees = Math.max(0, baseApFees + gateFeeDelta);
        const caskMult = bmSpec.caskMult || 1.0;
        const crewC = ac.ownership === 'wet' ? 0 : roundH * tp.crewPerFh * salMult * caskMult;
        const maintC =
          ac.ownership === 'wet'
            ? 0
            : roundH * tp.maintPerFh * maintMult * dirMaintMult * caskMult * (eng.maintMult || 1.0) * (overdueC ? 1.35 : overdueA ? 1.15 : 1.0);
        const hShare = (roundTripHours(r.distKm, tp, ac.cabin, ghTier, routeGateMode) * f) / Math.max(8, totalAssignedH);
        const leaseShare = dailyLease * Math.min(1, hShare);
        const amenShare = tp.isFreighter ? 0 : evCab.dailyAmenityCost * Math.min(1, hShare) * caskMult;

        ls.fuelCost += fuel;
        ls.airportCost += apFees;
        ls.atcCost += opsCh.atcCost;
        ls.deicingCost += opsCh.deicingCost;
        if (!tp.isFreighter) {
          const bumpSat = (gateOutA.gateType === 'remote' ? gateOutA.satisfactionDelta : 0) + (gateOutB.gateType === 'remote' ? gateOutB.satisfactionDelta : 0);
          ls.gateComfortDelta += (opsCh.remoteComfortDelta + bumpSat * 0.15) * f;
          ls.gateWeight += f;
        }
        ls.crewCost += crewC;
        ls.maintCost += maintC;
        ls.amenityCost += amenShare;
        ls.leaseAlloc += leaseShare;

        if (!routeDelays[r.id]) routeDelays[r.id] = [];
        const noiseMult = Math.max(0.8, 1 + (eng.noisePenalty || 0));
        const curfewScale = Math.min(1, f);
        const gateWeatherDelay = (gateOutA.weatherDelayAdd || 0) + (gateOutB.weatherDelayAdd || 0);
        const legCountInt = Math.max(1, Math.ceil(f));
        for (let fi = 0; fi < legCountInt; fi++) {
          totalFl += 1;
          const rawWxProb = Math.max(
            getWeatherMult(s.regionWeather, a.region).delayProb,
            getWeatherMult(s.regionWeather, b.region).delayProb
          );
          const pBase =
            rawWxProb * stationWeatherDelayMult +
            (Math.max(cA, cB) > 65 ? (Math.max(cA, cB) - 65) * 0.008 : 0) +
            (ac.condition < 80 ? (80 - ac.condition) * 0.009 : 0) +
            globalDelayBoost +
            Math.max(0, evCab.turnaroundDeltaMin * 0.004) +
            (!tp.isFreighter && (routeGateMode === 'remote' || gateOutA.gateType === 'remote' || gateOutB.gateType === 'remote') ? 0.035 : 0) +
            gateWeatherDelay +
            shortageDelayAdd +
            (overdueA ? 0.08 : 0) +
            (overdueC ? 0.14 : 0);
          const p = Math.min(0.78, pBase * ghDelayMult * dirOpsDelayMult);
          const ld =
            carryDelay +
            (commit && this.rng() < p ? Math.round(14 + this.rng() * 48) : !commit ? Math.round(p * 30) : 0);
          routeDelays[r.id].push(ld);
          if (ld <= 15) onTimeFl += 1;

          // Evaluate night noise curfew surcharges using exact departure hour when available
          const depHour = schedHours.length > 0 ? schedHours[fi % schedHours.length] : repHour;
          const cfA = evaluateNightCurfew(r.from, depHour, tp);
          const cfB = evaluateNightCurfew(r.to, depHour, tp);
          if (cfA.inCurfewWindow || cfB.inCurfewWindow) {
            ls.curfewCost += Math.round((cfA.surchargeUsd + cfB.surchargeUsd) * noiseMult * curfewScale);
          } else if ((a.curfew || b.curfew) && (ld > 28 || totalAssignedH > 19.5)) {
            ls.curfewCost += Math.round((sc === 'wide' ? 7500 : sc === 'narrow' ? 3800 : 2400) * noiseMult * curfewScale);
          }
          carryDelay = Math.max(0, ld - Math.max(10, slackPerLeg - evCab.turnaroundDeltaMin));
        }
      }

      const cPlan = computeAircraftCrewPlan(ac, s, this.indexes, AIRPORT_MAP, AIRCRAFT_MAP);
      ac.lastDutyHours = cPlan.totalDutyH;
      if (ac.ownership === 'wet') ac.lastCrewMode = 'wet';
      else if (cPlan.reliefNeeded) {
        ac.lastCrewMode = 'relief';
        totalCrewExtra += (cPlan.setsNeeded - 1) * (tp.crewCount * 165);
      } else if (dailyH > 10.5 || maxLegH > 6.5) {
        const lay = tp.crewCount * 240;
        const resv = tp.crewCount * 195 + (sc === 'wide' ? 950 : 380);
        ac.lastCrewMode = lay <= resv ? 'layover' : 'reserve';
        totalCrewExtra += Math.min(lay, resv);
      } else {
        ac.lastCrewMode = 'ok';
      }

      if (commit && dailyH > 0) {
        ac.flightHours += dailyH;
        ac.ageYears += 1 / 365;
        ac.fhSinceA = (ac.fhSinceA || 0) + dailyH;
        ac.fhSinceC = (ac.fhSinceC || 0) + dailyH;
        ac.condition = Math.max(
          35,
          ac.condition - (dailyH * (0.04 + ac.ageYears * 0.0028) * (overdueA ? 1.25 : 1.0)) / Math.max(0.65, maintMult)
        );
        ac.lastDelayMin = Math.round(carryDelay);
        if (s.airline.automation?.autoMaint && ac.ownership !== 'wet') {
          if (ac.fhSinceC >= 3500) {
            const rc = this.runCheck(ac.id, 'C');
            if (rc.ok && rc.cost) autoOpsCashAlreadyDeducted += rc.cost;
          } else if (ac.fhSinceA >= 500) {
            const ra = this.runCheck(ac.id, 'A');
            if (ra.ok && ra.cost) autoOpsCashAlreadyDeducted += ra.cost;
          } else if (ac.condition < 72) {
            const rm = this.runMaintenance(ac.id);
            if (rm.ok && rm.cost) autoOpsCashAlreadyDeducted += rm.cost;
          }
        }
      }
      if (commit && ac.ownership === 'wet') ac.wetDaysLeft -= 1;
    }

    for (const r of routes) {
      const arr = routeDelays[r.id] || [];
      if (arr.length > 0) {
        let sm = 0;
        let ot = 0;
        for (const d of arr) {
          sm += d;
          if (d <= 15) ot += 1;
        }
        const aAp = AIRPORT_MAP[r.from];
        const bAp = AIRPORT_MAP[r.to];
        const wxProb = Math.max(
          getWeatherMult(s.regionWeather, aAp?.region || 'EU').delayProb,
          getWeatherMult(s.regionWeather, bAp?.region || 'EU').delayProb
        );
        const congMax = Math.max(this.getAirportCongestion(r.from), this.getAirportCongestion(r.to));
        const congProb = congMax > 65 ? (congMax - 65) * 0.004 : 0;
        const expectedOtp = Math.max(68, Math.min(98, Math.round((1 - Math.min(0.45, wxProb * 0.65 + congProb + globalDelayBoost * 0.5)) * 100)));
        const rawOtp = Math.round((ot / arr.length) * 100);
        const prevOtp = r.lastDayStats?.otpPct && r.lastDayStats.otpPct > 0 ? r.lastDayStats.otpPct : expectedOtp;
        // Smooth low-frequency routes so one unlucky delay doesn't show 0% OTP
        const blended =
          arr.length <= 2
            ? Math.round(prevOtp * 0.45 + expectedOtp * 0.4 + rawOtp * 0.15)
            : Math.round(expectedOtp * 0.35 + rawOtp * 0.65);
        legStats[r.id].avgDelayMin = Math.round(sm / arr.length);
        legStats[r.id].otpPct = Math.max(58, Math.min(99, blended));
      } else if (legStats[r.id].freq > 0) {
        legStats[r.id].otpPct = Math.max(85, Math.min(98, r.lastDayStats?.otpPct || 94));
      }
    }

    // Direct Demand Allocation (logit choice + DOW + metro catchment + FFP + cabin equipment + seasonal profile + business model)
    for (const r of routes) {
      const ls = legStats[r.id];
      if (ls.freq <= 0 || ls.isCargoOnly) continue;
      const base = getBaseDemand(r.from, r.to, AIRPORT_MAP);
      const fromClimate = AIRPORT_MAP[r.from]?.climate;
      const seasonMult = getSeasonalProfileMultiplier(r.seasonalProfile ?? 'flat', s.clock.month, fromClimate);
      const evM = this.getEventDemandMult(r.from, r.to) * seasonMult;
      const ref = getReferenceFares(r.distKm);
      const rivals = this.indexes.getRivalsOnPair(r.from, r.to);
      const catchBoost = computeMetroCatchBoost(r.from, r.to, METRO_GROUPS);
      const lgA = s.airline.lounges[r.from] || { loungeTier: 0, fastTrack: false };
      const lgB = s.airline.lounges[r.to] || { loungeTier: 0, fastTrack: false };
      const lBonus = (lgA.loungeTier + lgB.loungeTier) * 0.14 + (lgA.fastTrack || lgB.fastTrack ? 0.1 : 0);
      const ancPerPax = baseAncPerPax * 0.45 + ls.avgAncPerPax;

      for (const cls of ['eco', 'biz', 'first'] as const) {
        const bizF = cls === 'eco' ? 0.28 : 0.85;
        const dowMult = bizF * bizDow + (1 - bizF) * tourDow;
        const bmDemMult = cls === 'eco' ? (bmSpec.ecoElasticityMult || 1.0) : (bmSpec.premDemandMult || 1.0);
        const dem = Math.round(base[cls] * evM * dowMult * catchBoost * bmDemMult * 2);
        ls.marketDemTotal += dem;
        const capKey = cls === 'eco' ? 'remEco' : cls === 'biz' ? 'remBiz' : 'remFirst';
        if (ls[capKey] <= 0 || dem <= 0) continue;

        const effRef = ref[cls] * (cls === 'eco' ? 1.0 : cls === 'biz' ? 0.9 + rating * 0.085 : 0.85 + rating * 0.11);
        const effComfort = Math.max(
          0.68,
          Math.min(1.28, ls.avgComfort + (ls.gateWeight > 0 ? ls.gateComfortDelta / ls.gateWeight : 0))
        );
        const expPB = Math.exp(
          segUtility(r.fares[cls], effRef, 'biz', ls.avgBizBonus, effComfort, rating, ls.otpPct, lBonus, ancDelta, ls.freq, ffpBizBoost)
        );
        const expPT = Math.exp(
          segUtility(r.fares[cls], effRef, 'tour', ls.avgTourBonus, effComfort, rating, ls.otpPct, 0, ancDelta, ls.freq, 0)
        );
        let expSB = expPB + Math.exp(-0.55);
        let expST = expPT + Math.exp(-0.55);
        for (const rv of rivals) {
          expSB += Math.exp(segUtility(ref[cls] * rv.priceIndex, ref[cls], 'biz', 0, rv.quality + 0.12, 3.0 + rv.quality * 1.4, 89, 0.1, 0, rv.freq || 2, 0));
          expST += Math.exp(segUtility(ref[cls] * rv.priceIndex, ref[cls], 'tour', 0, rv.quality + 0.1, 3.0 + rv.quality * 1.4, 89, 0, 0, rv.freq || 2, 0));
        }

        const wB = Math.round(dem * bizF * (expPB / expSB));
        const wT = Math.round(dem * (1 - bizF) * (expPT / expST));
        const boarded = Math.min(ls[capKey], wB + wT);
        const bA = wB + wT > 0 ? Math.round(boarded * (wB / (wB + wT))) : 0;
        ls[capKey] -= boarded;
        ls.directPax += boarded;
        ls.bizSegPax += bA;
        ls.tourSegPax += boarded - bA;
        ls[`${cls}Pax`] += boarded;

        const rev = boarded * r.fares[cls] * dirPricingMult;
        ls.ticketRev += rev;
        if (cls === 'eco') ls.ecoRev += rev;
        else ls.premRev += rev;
        ls.ancillaryRev += boarded * (cls === 'eco' ? ancPerPax : ancPerPax * 0.65);
        ls.airportCost += boarded * ((AIRPORT_MAP[r.from].taxPerPax + AIRPORT_MAP[r.to].taxPerPax) * 0.35);
      }
    }

    // Unified Multi-Hub 1-Stop Transfer Allocation (fixes `seenPairs` pair-locking + rival 1-stop hubs!)
    const transferRes = solveMultiHubTransfers({
      state: s,
      indexes: this.indexes,
      airports: AIRPORT_MAP,
      adj,
      legStats,
      rating,
      baseAncPerPax,
      ancDelta,
      partnerTransferBoost,
      dirPricingMult,
      areWavesSyncedFn: areWavesSynced,
    });

    const totFuel = routes.reduce((acc, r) => acc + legStats[r.id].fuelCost, 0);
    let hedgeDelta = 0;
    let hedgedPctSum = 0;
    for (const h of s.fuelHedges) {
      hedgedPctSum += h.pct;
      hedgeDelta += (totFuel / Math.max(0.2, s.fuelPrice)) * (h.pct / 100) * (s.fuelPrice - h.lockedPrice);
    }
    hedgeDelta = Math.round(hedgeDelta);

    let fxDelta = 0;
    for (const r of routes) {
      for (const cur of [AIRPORT_MAP[r.from]?.currency, AIRPORT_MAP[r.to]?.currency]) {
        if (cur && cur !== 'USD' && s.fxRates[cur] && s.fxPrev[cur]) {
          fxDelta += (legStats[r.id].ticketRev + legStats[r.id].cargoRev) * 0.5 * (s.fxPrev[cur] / s.fxRates[cur] - 1);
        }
      }
    }
    fxDelta = Math.round(fxDelta);

    let directorCost = 0;
    for (const d of DIRECTORS) {
      if (s.directors?.[d.id]) directorCost += (d.monthlySalary || 0) / 30;
    }

    const autoOpsRounded = Math.round(autoOpsCashAlreadyDeducted);
    const pl: PLStatement = {
      day: s.clock.day,
      ticketRev: 0,
      cargoRev: 0,
      ancillaryRev: 0,
      ffpRev: 0,
      hedgeDelta,
      fxDelta,
      fuelCost: 0,
      airportCost: Math.round(totalStationInvUpkeep),
      atcCost: 0,
      deicingCost: 0,
      curfewCost: 0,
      crewMaintCost: Math.round(totalCrewExtra) + autoOpsRounded,
      amenityCost: 0,
      delayCompCost: 0,
      leaseCost: Math.round(totalLeaseDaily),
      loanCost: 0,
      ffpCost: 0,
      directorCost: Math.round(directorCost),
      totalRev: 0,
      totalCost: 0,
      netProfit: 0,
      totalPax: 0,
      bizPax: 0,
      tourPax: 0,
      transferPax: transferRes.uniqueTransferPax,
      totalCap: 0,
      totalASK: 0,
      totalRPK: 0,
      avgLF: 0,
      otpPct: totalFl > 0 ? Math.round((onTimeFl / totalFl) * 100) : 95,
      macroIndex: Math.round((s.macro?.demandIndex || 1.0) * 100) / 100,
    };

    let totCargoCap = 0;
    let totCargoCarried = 0;

    for (const r of routes) {
      const ls = legStats[r.id];
      const pax = ls.directPax + ls.connectPax;
      const cap = ls.capEco + ls.capBiz + ls.capFirst;
      const fin = finalizeRouteDayStats(ls, baseAncPerPax, r.fares);
      const cc = ls.isCargoOnly ? 0 : pax * (ls.avgCaterCost || 5);

      totCargoCap += ls.cargoTonCap;
      totCargoCarried += ls.cargoTonCarried;

      pl.ticketRev += ls.ticketRev;
      pl.cargoRev += ls.cargoRev;
      pl.ancillaryRev += ls.ancillaryRev;
      pl.fuelCost += ls.fuelCost;
      pl.airportCost += ls.airportCost;
      pl.atcCost += ls.atcCost;
      pl.deicingCost += ls.deicingCost;
      pl.curfewCost += ls.curfewCost;
      pl.crewMaintCost += ls.crewCost + ls.maintCost + cc;
      pl.amenityCost += ls.amenityCost;
      pl.delayCompCost += ls.delayCompCost + ls.curfewCost;
      pl.totalPax += pax;
      pl.bizPax += ls.bizSegPax;
      pl.tourPax += ls.tourSegPax;
      pl.totalCap += cap;
      pl.totalASK += cap * r.distKm;
      pl.totalRPK += pax * r.distKm;

      if (commit) {
        const leak = this.computeRouteLeakageSnapshot(r, fin.stats);
        if (leak) fin.stats.leakage = leak;
        r.lastDayStats = fin.stats;
      }
    }

    if (ffpObj.id !== 'none') {
      const ffpRate = ffpObj.id === 'elite' ? 0.22 : ffpObj.id === 'silver' ? 0.14 : 0.08;
      const newMembers = Math.round(pl.totalPax * ffpRate);
      const effMembers = (s.ffp.members || 0) + (commit ? newMembers : 0);
      if (commit) s.ffp.members = effMembers;
      pl.ffpRev = Math.round(effMembers * (ffpObj.milesRevPerMember || 0));
      pl.ffpCost = Math.round(ffpObj.dailyOpCost || 0);
    }

    if (commit) {
      for (let li = s.loans.length - 1; li >= 0; li--) {
        const ln = s.loans[li];
        const pay = Math.min(ln.remaining, ln.dailyPayment);
        pl.loanCost += pay;
        ln.remaining -= pay;
        ln.daysLeft -= 1;
        if (ln.remaining <= 0 || ln.daysLeft <= 0) s.loans.splice(li, 1);
      }
    }

    pl.ticketRev = Math.round(pl.ticketRev);
    pl.cargoRev = Math.round(pl.cargoRev);
    pl.ancillaryRev = Math.round(pl.ancillaryRev);
    pl.ffpRev = Math.round(pl.ffpRev);
    pl.ffpCost = Math.round(pl.ffpCost);
    pl.directorCost = Math.round(pl.directorCost);
    pl.fuelCost = Math.round(pl.fuelCost);
    pl.airportCost = Math.round(pl.airportCost);
    pl.atcCost = Math.round(pl.atcCost);
    pl.deicingCost = Math.round(pl.deicingCost);
    pl.curfewCost = Math.round(pl.curfewCost);
    pl.crewMaintCost = Math.round(pl.crewMaintCost);
    pl.amenityCost = Math.round(pl.amenityCost);
    pl.delayCompCost = Math.round(pl.delayCompCost);
    pl.leaseCost = Math.round(pl.leaseCost);
    pl.loanCost = Math.round(pl.loanCost);
    pl.totalCost =
      pl.fuelCost +
      pl.airportCost +
      pl.atcCost +
      pl.deicingCost +
      pl.crewMaintCost +
      pl.amenityCost +
      pl.delayCompCost +
      pl.leaseCost +
      pl.loanCost +
      pl.ffpCost +
      pl.directorCost;
    pl.totalRev = pl.ticketRev + pl.cargoRev + pl.ancillaryRev + pl.ffpRev;
    pl.netProfit = pl.totalRev + pl.hedgeDelta + pl.fxDelta - pl.totalCost;
    pl.avgLF =
      pl.totalCap > 0
        ? Math.round((pl.totalPax / pl.totalCap) * 100)
        : totCargoCap > 0
          ? Math.min(100, Math.round((totCargoCarried / totCargoCap) * 100))
          : 0;

    let milestonesUnlocked: UnlockedMilestone[] = [];
    if (commit) {
      s.lastHubTransfers = transferRes.hubTransfers;
      s.airline.cash += pl.netProfit + autoOpsRounded;
      s.airline.otpPct = pl.otpPct;
      s.totalPaxAllTime += pl.totalPax;
      s.lastPL = pl;
      if (s.airline.repModifier) {
        s.airline.repModifier = Math.abs(s.airline.repModifier) < 0.005 ? 0 : s.airline.repModifier * 0.985;
      }

      s.history.push({
        day: s.clock.day,
        rev: pl.totalRev,
        cost: pl.totalCost,
        profit: pl.netProfit,
        cash: s.airline.cash,
        pax: pl.totalPax,
        bizPax: pl.bizPax,
        tourPax: pl.tourPax,
        transferPax: pl.transferPax,
        avgLF: pl.avgLF,
        otpPct: pl.otpPct,
        fuelPrice: s.fuelPrice,
        macroIndex: pl.macroIndex,
      });
      if (s.history.length > MAX_HISTORY_DAYS) s.history.shift();

      // Process OEM Aircraft Orderbook deliveries
      for (let oi = s.aircraftOrders.length - 1; oi >= 0; oi--) {
        const ord = s.aircraftOrders[oi];
        ord.daysLeft -= 1;
        if (ord.daysLeft <= 0) {
          s.aircraftOrders.splice(oi, 1);
          const ordTp = AIRCRAFT_MAP[ord.typeId];
          if (!ordTp) continue;
          const bal = Math.max(0, Math.round(ord.balanceDue || 0));
          const cashAvail = Math.max(0, s.airline.cash);
          const shortfall = Math.max(0, bal - cashAvail);
          if (shortfall > 0) this.takeLoan(shortfall, 180, true);
          s.airline.cash -= bal;

          const delRegs: string[] = [];
          for (let qi = 0; qi < (ord.qty || 1); qi++) {
            const newAc: Aircraft = {
              id: this.nextId('ac'),
              reg: randomReg(s.airline.iata, this.rng),
              typeId: ordTp.id,
              engineId: ord.engineId || defaultEngineId(ordTp),
              ownership: 'owned',
              purchasePrice: ord.unitPrice || ordTp.listPrice,
              leaseMonthly: 0,
              wetWeekly: 0,
              wetDaysLeft: 0,
              baseCode: s.airline.hubCode,
              ageYears: 0,
              condition: 100,
              flightHours: 0,
              fhSinceA: 0,
              fhSinceC: 0,
              groundedDays: 0,
              cabin: distanceTemplate(ordTp, 'medium'),
              configured: false,
              assignments: [],
              lastDutyHours: 0,
              lastCrewMode: 'ok',
              lastDelayMin: 0,
              weeklyMaintDay: Math.floor(this.rng() * 7),
            };
            s.fleet.push(newAc);
            this.indexes.addAircraft(newAc);
            delRegs.push(newAc.reg);
          }
          this.markScheduleDirty();
          this.pushNews({
            day: s.clock.day,
            category: 'fleet',
            key: shortfall > 0 ? 'newsOemDeliveredFinanced' : 'newsOemDelivered',
            params: { qty: ord.qty || 1, type: ordTp.name, regs: delRegs.join(', ') },
          });
        }
      }

      this.updateCreditRating();
      this.computeAirlineRating();

      // Macro business cycle drift
      s.macro.oilMomentum = (s.macro.oilMomentum || 0) * 0.85 + (this.rng() - 0.5) * 0.012;
      s.macro.demandIndex = Math.max(
        0.86,
        Math.min(1.16, (s.macro.demandIndex || 1.0) + (this.rng() - 0.5) * 0.014 + (1.0 - (s.macro.demandIndex || 1.0)) * 0.035)
      );
      s.macro.phase = s.macro.demandIndex >= 1.06 ? 'boom' : s.macro.demandIndex <= 0.94 ? 'soft' : 'steady';

      // Wet lease expirations
      for (let wi = s.fleet.length - 1; wi >= 0; wi--) {
        if (s.fleet[wi].ownership === 'wet' && s.fleet[wi].wetDaysLeft <= 0) {
          const [exp] = s.fleet.splice(wi, 1);
          this.indexes.removeAircraft(exp.id);
          this.markScheduleDirty();
          this.pushNews({
            day: s.clock.day,
            category: 'fleet',
            key: 'newsWetLeaseExpired',
            params: { reg: exp.reg },
          });
        }
      }

      for (let hi = s.fuelHedges.length - 1; hi >= 0; hi--) {
        s.fuelHedges[hi].daysLeft -= 1;
        if (s.fuelHedges[hi].daysLeft <= 0) s.fuelHedges.splice(hi, 1);
      }

      s.fxPrev = cloneJson(s.fxRates);
      for (const c of CURRENCIES) {
        s.fxRates[c.code] = Math.max(
          c.base * 0.65,
          Math.min(
            c.base * 1.45,
            Math.round((s.fxRates[c.code] * (1 + (this.rng() - 0.5) * c.vol) + (c.base - s.fxRates[c.code]) * 0.06) * 1000) / 1000
          )
        );
      }

      for (let ei = s.activeEvents.length - 1; ei >= 0; ei--) {
        s.activeEvents[ei].daysLeft -= 1;
        if (s.activeEvents[ei].daysLeft <= 0) s.activeEvents.splice(ei, 1);
      }

      s.baseFuelPrice = Math.max(0.56, Math.min(1.22, s.baseFuelPrice + (this.rng() - 0.5) * 0.032 + (0.82 - s.baseFuelPrice) * 0.04));
      let fM = 1.0;
      for (const ev of s.activeEvents) fM *= ev.fuelMult || 1.0;
      s.fuelPrice = Math.round(s.baseFuelPrice * fM * 100) / 100;

      if (s.airline.automation?.autoHedge && s.fuelPrice < 0.72 && hedgedPctSum < 40) {
        this.addFuelHedge(35, 12);
      }
      if (s.airline.automation?.autoPricing) {
        for (const r of routes) {
          if (r.lastDayStats?.isCargoOnly) continue;
          const ref = getReferenceFares(r.distKm);
          if (r.lastDayStats.loadFactor > 94) {
            r.fares.eco = Math.min(Math.round(ref.eco * 1.35), r.fares.eco + 6);
            r.fares.biz = Math.min(Math.round(ref.biz * 1.45), r.fares.biz + 14);
          } else if (r.lastDayStats.loadFactor < 52 && r.lastDayStats.capacity > 0) {
            r.fares.eco = Math.max(Math.round(ref.eco * 0.7), r.fares.eco - 6);
          }
        }
      }

      if (s.clock.day % 2 === 0) {
        const wO = ['clear', 'clear', 'clear', 'wind', 'rain', 'fog', 'storm', 'snow'] as const;
        for (const reg of ['EU', 'AS', 'NA', 'SA', 'AF', 'OC'] as const) {
          if (this.rng() < 0.25) {
            s.regionWeather[reg] = wO[Math.floor(this.rng() * (reg === 'AF' || reg === 'OC' ? 5 : wO.length))];
          }
        }
      }

      if (this.rng() < 0.08 && s.activeEvents.length < 3 && LOCAL_EVENTS.length > 0) {
        const ev = LOCAL_EVENTS[Math.floor(this.rng() * LOCAL_EVENTS.length)];
        s.activeEvents.push({
          id: this.nextId('ev'),
          region: ev.region,
          fuelMult: 1.0,
          demandMult: ev.mult,
          delayBoost: 0,
          daysLeft: ev.days,
          tr: ev.tr,
          en: ev.en,
        });
        this.pushNews({
          day: s.clock.day,
          category: 'event',
          key: 'newsLocalEvent',
          params: { region: ev.region || 'GLOBAL', mult: ev.mult, days: ev.days },
          tr: ev.tr,
          en: ev.en,
        });
      }

      if (this.ecosystem) {
        const playerStations = new Set<string>([s.airline.hubCode]);
        const playerPairs = new Set<string>();
        for (const r of s.routes) {
          playerStations.add(r.from);
          playerStations.add(r.to);
          playerPairs.add(pairKey(r.from, r.to));
        }
        tickEcosystemHybridLod(
          this.ecosystem,
          s.fuelPrice,
          s.macro?.demandIndex || 1.0,
          playerStations,
          playerPairs,
          s.clock.day
        );
      }
      this.syncSlotPortfolios();

      // Weekly IATA 80/20 slot reclamation on unused Level-3 slots
      if (s.clock.day % 7 === 0 && s.slotPortfolios) {
        const curWeek = s.clock.week;
        for (const [apCode, pf] of Object.entries(s.slotPortfolios)) {
          if (pf.slotLevel < 3) continue;
          const rec = reclaimUnusedSlots8020(pf, curWeek);
          s.slotPortfolios[apCode] = rec.portfolio;
          if (rec.reclaimedTotal > 0) {
            this.pushNews({
              day: s.clock.day,
              category: 'ops',
              key: 'newsSlotsReclaimed8020',
              params: { airport: apCode, count: rec.reclaimedTotal },
              tr: `${apCode}: Kullanılmayan ${rec.reclaimedTotal} slot 80/20 kuralıyla geri alındı.`,
              en: `${apCode}: ${rec.reclaimedTotal} unused slot(s) reclaimed under the 80/20 rule.`,
            });
          }
        }
      }

      // Daily autonomous AI operations for all player-directed Subsidiary AOCs
      if (this.subsidiaries.length > 0) {
        const acCatalog = Object.values(AIRCRAFT_MAP);
        let totalSubFeeder = 0;
        let totalSubDividends = 0;
        for (const sub of this.subsidiaries) {
          const tickRes = tickSubsidiaryAI(
            sub,
            AIRPORT_MAP,
            acCatalog,
            s.clock.day,
            s.macro?.demandIndex || 1.0,
            s.clock.year
          );
          totalSubFeeder += tickRes.dailyHubFeederPax;
          if (tickRes.dividendPaid > 0) {
            totalSubDividends += tickRes.dividendPaid;
          }
        }
        if (totalSubFeeder > 0) {
          pl.transferPax += totalSubFeeder;
          if (s.lastHubTransfers) {
            const hub = s.airline.hubCode;
            s.lastHubTransfers[hub] = (s.lastHubTransfers[hub] || 0) + totalSubFeeder;
          }
        }
        if (totalSubDividends > 0) {
          s.airline.cash += totalSubDividends;
          this.pushNews({
            day: s.clock.day,
            category: 'market',
            key: 'newsSubsidiaryDividend',
            params: { amount: totalSubDividends },
            tr: `Bağlı ortaklık temettüsü: +$${Math.round(totalSubDividends).toLocaleString()}`,
            en: `Subsidiary dividend received: +$${Math.round(totalSubDividends).toLocaleString()}`,
          });
        }
      }

      // Phase 3 daily Living World stepping
      this.regionalEconomy = stepRegionalEconomy(this.regionalEconomy, this.rng);
      if (this.marketingCampaigns.length > 0) {
        this.marketingCampaigns = stepMarketingCampaigns(this.marketingCampaigns);
      }
      if (s.clock.day % 30 === 0) {
        const refreshed = generateUpcomingMegaEvents(s.clock.day, 90, this.rng);
        for (const ev of refreshed) {
          if (!this.upcomingEvents.some((x) => x.id === ev.id)) {
            this.upcomingEvents.push(ev);
          }
        }
        if (this.upcomingEvents.length > 24) {
          this.upcomingEvents = this.upcomingEvents.slice(-24);
        }
      }

      if (s.clock.day - s.lastUsedRefreshDay >= GAME_CONSTANTS.USED_MARKET_REFRESH_DAYS && !opts.skipWeeklyRivals) {
        this.refreshUsedMarket();
        this.tickRivalsAI(false);
      }

      milestonesUnlocked = this.checkMilestones();

      // Background Crisis Management Playbook: auto-apply standing policy without pausing clock or interrupting SkipWeeks!
      s.crisisCooldown = Math.max(0, (s.crisisCooldown || 0) - 1);
      if (s.routes.length > 0 && s.crisisCooldown === 0 && this.rng() < 0.055 && CRISES.length > 0) {
        const picked = CRISES[Math.floor(this.rng() * CRISES.length)];
        this.applyCrisisPolicyChoice(picked as unknown as ActiveCrisis, true);
        s.activeCrisis = null;
        s.crisisCooldown = 18;
      }
    }

    return { pl, legStats, milestonesUnlocked, newsAdded: this.drainPendingNews() };
  }

  // ===================== RIVAL AI (NO 80-HUB EXPANSION LOCK!) =====================

  public tickRivalsAI(isDailyDeep = false): NewsEntry[] {
    const s = this.state;
    if (!s?.rivals?.length) return [];

    let newsAdded = 0;
    const eventsOut: NewsEntry[] = [];
    const dow = (s.clock.day - 1) % 7;
    const dowFactor = [1.04, 1.0, 0.96, 1.04, 1.18, 1.12, 1.08][dow];

    // Pre-build eligible global airport pool (ALL 5,233 airports with >= 1200m runway — NO TOP_HUBS.slice(0, 80) lock!)
    const eligibleGlobalAirports = AIRPORTS_LIST.filter((ap) => ap.runwayM >= GAME_CONSTANTS.MIN_RUNWAY_M);

    for (const rv of s.rivals) {
      if (rv.bankrupt || !AIRPORT_MAP[rv.hub]) continue;
      if (this.ecosystem && (rv.tier === 2 || rv.tier === 3)) {
        const st = this.ecosystem.carrierStats.get(rv.id);
        if (st) {
          rv.weeklyRev = st.weeklyRev;
          rv.weeklyCost = st.weeklyCost;
          rv.weeklyProfit = st.weeklyProfit;
          rv.totalPaxWeek = st.totalPaxWeek;
          rv.avgLF = st.avgLF;
        }
        continue;
      }
      const hubAp = AIRPORT_MAP[rv.hub];

      if (!isDailyDeep) {
        for (const pk of Object.keys(rv.priceWars || {})) {
          rv.priceWars[pk].daysLeft -= 7;
          if (rv.priceWars[pk].daysLeft <= 0) delete rv.priceWars[pk];
        }
      }

      const costMult = rv.strategy === 'ulcc' ? 0.8 : rv.strategy === 'hub_connector' ? 0.94 : 1.0;
      const yieldMult = rv.strategy === 'hub_connector' ? 1.14 : rv.strategy === 'flag' ? 1.08 : 0.94;
      let dRevSum = 0;
      let dCostSum = 0;
      let dPaxSum = 0;
      let lfSum = 0;
      let rtCount = 0;

      for (let i = rv.routes.length - 1; i >= 0; i--) {
        const rt = rv.routes[i];
        const pk = pairKey(rt.from, rt.to);
        const a = AIRPORT_MAP[rt.from];
        const b = AIRPORT_MAP[rt.to];
        if (!a || !b) {
          rv.routes.splice(i, 1);
          continue;
        }
        const base = getBaseDemand(rt.from, rt.to, AIRPORT_MAP);
        const ref = getReferenceFares(base.distKm);
        const evM = this.getEventDemandMult(rt.from, rt.to) * (isDailyDeep ? dowFactor : 1.0);
        const shared = this.indexes.rivalPairIndex.get(pk);
        const playerOn = this.indexes.findRouteByPair(rt.from, rt.to) !== null;
        let totalExp = Math.exp(-0.4) + (playerOn ? Math.exp(0.15) : 0);
        let myExp = 1.0;
        if (shared) {
          for (const item of shared) {
            const svObj = item.rv;
            const sRt = item.rt;
            const pwS = svObj.priceWars?.[pk];
            const pIdx = pwS ? svObj.priceIndex * (1 - pwS.discount) : svObj.priceIndex;
            const u = Math.max(-3, Math.min(3, -2.4 * (pIdx - 1.0) + (svObj.quality - 0.72) * 2.0 + Math.log(1 + (sRt.freq || 1)) * 0.35));
            const eU = Math.exp(u);
            totalExp += eU;
            if (svObj.id === rv.id) myExp = eU;
          }
        }
        const share = Math.min(0.76, myExp / Math.max(0.5, totalExp));
        const seatCap = 180 * rt.freq * 2;
        const dailyPax = Math.min(seatCap, Math.round(base.total * 2 * evM * share * (rv.strategy === 'ulcc' ? 1.18 : 1.0)));
        const lf = seatCap > 0 ? Math.min(100, Math.round((dailyPax / seatCap) * 100)) : 0;
        const pw = rv.priceWars?.[pk];
        const effPrice = rv.priceIndex * (pw ? 1 - pw.discount : 1.0);
        const dailyRev = dailyPax * ref.eco * effPrice * yieldMult;
        const legHR = base.distKm / 835 + 0.42;
        const fuelCR = (base.distKm * 2 * 3.25 + 1700) * s.fuelPrice * rt.freq;
        const opsCR =
          (legHR * 2 * 1850 + (a.landingFee + a.slotFee + b.landingFee + b.slotFee) * 1.05 + base.distKm * 1.25) * rt.freq +
          dailyPax * ((a.taxPerPax + b.taxPerPax) * 0.35 + 8);
        const leaseCR = Math.min(1, (legHR * 2 * rt.freq) / 14) * 15500;
        const dailyCost = (fuelCR + opsCR + leaseCR) * costMult;

        dRevSum += dailyRev;
        dCostSum += dailyCost;
        dPaxSum += dailyPax;
        lfSum += lf;
        rtCount += 1;

        if (!isDailyDeep) {
          const rtWkProfit = Math.round((dailyRev - dailyCost) * 7);
          rt.weeklyProfit = rtWkProfit;
          const totRvFreq = rv.routes.reduce((acc, x) => acc + (x.freq || 1), 0);
          if (rtWkProfit > 220000 && rt.freq < 3 && totRvFreq < (rv.fleetCount || 6) * 2.2 && base.distKm < 8000 && this.rng() < 0.14) {
            rt.freq += 1;
          }
          if (rtWkProfit < -25000) {
            rv.lossStreaks[pk] = (rv.lossStreaks[pk] || 0) + 1;
            if (rv.lossStreaks[pk] >= 2 && rv.routes.length > 3) {
              rv.routes.splice(i, 1);
              delete rv.lossStreaks[pk];
              if (newsAdded < 3) {
                const e1 = this.pushNews({
                  day: s.clock.day,
                  category: 'rival',
                  key: 'newsRivalExitedRoute',
                  params: { rival: rv.name, from: rt.from, to: rt.to },
                });
                eventsOut.push(e1);
                newsAdded += 1;
              }
            }
          } else {
            rv.lossStreaks[pk] = 0;
          }
        }
      }

      if (isDailyDeep) {
        rv._dRev = (rv._dRev || 0) + dRevSum;
        rv._dCost = (rv._dCost || 0) + dCostSum;
        rv._dPax = (rv._dPax || 0) + dPaxSum;
        rv._dDays = (rv._dDays || 0) + 1;
        rv.avgLF = rtCount ? Math.round(lfSum / rtCount) : 0;
        continue;
      }

      const fixedWeekly = (rv.fleetCount || 6) * 28000;
      if (rv._dDays && rv._dDays > 0) {
        const wkScale = 7 / rv._dDays;
        const scRev = (rv._dRev || 0) * wkScale;
        const scCost = (rv._dCost || 0) * wkScale + fixedWeekly;
        rv.weeklyRev = Math.round(scRev);
        rv.weeklyCost = Math.round(scCost);
        rv.weeklyProfit = Math.round(scRev - scCost);
        rv.totalPaxWeek = Math.round((rv._dPax || 0) * wkScale);
        rv._dRev = 0;
        rv._dCost = 0;
        rv._dPax = 0;
        rv._dDays = 0;
      } else {
        rv.weeklyRev = Math.round(dRevSum * 7);
        rv.weeklyCost = Math.round(dCostSum * 7 + fixedWeekly);
        rv.weeklyProfit = Math.round(dRevSum * 7 - (dCostSum * 7 + fixedWeekly));
        rv.totalPaxWeek = Math.round(dPaxSum * 7);
      }
      rv.avgLF = rtCount ? Math.round(lfSum / rtCount) : 0;
      rv.cash += rv.weeklyProfit;

      // Dynamic bankruptcy check
      if (!rv.bankrupt && rv.cash < -12000000) {
        rv.bankruptStreak = (rv.bankruptStreak || 0) + 1;
        if (rv.bankruptStreak >= 3) {
          rv.bankrupt = true;
          if (s.partnerships?.[rv.id]) delete s.partnerships[rv.id];
          rv.routes = [];
          rv.priceWars = {};
          rv.weeklyProfit = 0;
          rv.weeklyRev = 0;
          rv.weeklyCost = 0;
          rv.totalPaxWeek = 0;
          rv.avgLF = 0;
          rv.fleetCount = 0;
          const usedPool = AIRCRAFT_TYPES_DATA.filter((t) => !t.isFreighter);
          for (let bi = 0; bi < 2; bi++) {
            const uType = usedPool[Math.floor(this.rng() * usedPool.length)];
            const uAge = Math.round((3 + this.rng() * 10) * 10) / 10;
            const uEngOpts = getEngineOptionsForType(uType);
            const uEngId = uEngOpts.length ? uEngOpts[0].id : 'std';
            s.usedMarket.unshift({
              id: this.nextId('used'),
              typeId: uType.id,
              engineId: uEngId,
              ageYears: uAge,
              condition: Math.round(Math.max(55, 88 - uAge * 1.8)),
              flightHours: Math.round(uAge * 2900),
              price: Math.round((uType.listPrice * Math.max(0.2, (0.72 - uAge * 0.036) * 0.78)) / 50000) * 50000,
              cabin: cabinPreset(AIRCRAFT_MAP[uType.id], 'hybrid'),
              fromBankrupt: rv.name,
            });
          }
          if (s.usedMarket.length > 22) s.usedMarket.length = 22;
          const eBk = this.pushNews({
            day: s.clock.day,
            category: 'rival',
            key: 'newsRivalBankrupt',
            params: { rival: rv.name },
          });
          eventsOut.push(eBk);
          continue;
        }
      } else {
        rv.bankruptStreak = 0;
      }

      if (rv.avgLF > 86 && rv.priceIndex < 1.24) rv.priceIndex = Math.round((rv.priceIndex + 0.01) * 100) / 100;
      else if (rv.avgLF < 54 && rv.priceIndex > 0.72) rv.priceIndex = Math.round((rv.priceIndex - 0.01) * 100) / 100;

      if (rv.cash > 16000000 && rv.fleetCount < 90 && this.rng() < 0.35) {
        rv.fleetCount += 1;
        rv.cash -= 4500000;
      }

      // Dynamic route expansion across ALL 5,233 airports (NO TOP_HUBS.slice(0, 80) lock!)
      const maxCap = Math.max(24, rv.targetRoutes || 24);
      if (rv.routes.length < Math.min(maxCap + 6, Math.round(rv.fleetCount * 1.4)) && this.rng() < 0.28) {
        const minDist = rv.strategy === 'regional' ? 120 : rv.strategy === 'ulcc' ? 250 : 400;
        const maxDist = rv.strategy === 'regional' ? 2200 : rv.strategy === 'ulcc' ? 3200 : 10500;
        // Sample broadly from all eligible airports (all tiers, including beyond top 80 hubs!)
        const sampleAttempts = 80;
        let bestDest: Airport | null = null;
        let bestScore = -1;
        for (let aIdx = 0; aIdx < sampleAttempts; aIdx++) {
          const ap = eligibleGlobalAirports[Math.floor(this.rng() * eligibleGlobalAirports.length)];
          if (ap.code === rv.hub || this.indexes.rivalHasRoute(rv.id, rv.hub, ap.code)) continue;
          const d = haversineKm(hubAp.lat, hubAp.lon, ap.lat, ap.lon);
          if (d < minDist || d > maxDist) continue;
          // Prefer realistic regional/domestic matches for regional carriers, global gravity for majors
          const sameCountryBonus = ap.country === hubAp.country ? 1.55 : 1.0;
          const tierWeight =
            rv.strategy === 'regional'
              ? (ap.trafficTier === 1 ? 1.25 : ap.trafficTier === 2 ? 1.4 : 0.8)
              : (ap.trafficTier === 3 ? 1.5 : ap.trafficTier === 2 ? 1.15 : 0.7);
          const score = (ap.annualPaxM + 0.5) * sameCountryBonus * tierWeight * (0.5 + this.rng() * 0.5);
          if (score > bestScore) {
            bestScore = score;
            bestDest = ap;
          }
        }
        if (bestDest) {
          rv.routes.push({ from: rv.hub, to: bestDest.code, freq: 1, weeklyProfit: 0 });
          if (newsAdded < 3) {
            const e2 = this.pushNews({
              day: s.clock.day,
              category: 'rival',
              key: 'newsRivalOpenedRoute',
              params: { rival: rv.name, from: rv.hub, to: bestDest.code },
            });
            eventsOut.push(e2);
            newsAdded += 1;
          }
        }
      }

      // Price wars (O(1) rivalHasRoute lookup!)
      for (const pr of s.routes) {
        const pk = pairKey(pr.from, pr.to);
        if (this.indexes.rivalHasRoute(rv.id, pr.from, pr.to) && !rv.priceWars[pk] && this.rng() < 0.08) {
          const disc = 0.14 + Math.round(this.rng() * 8) / 100;
          rv.priceWars[pk] = { discount: disc, daysLeft: 21 };
          if (newsAdded < 3) {
            const e3 = this.pushNews({
              day: s.clock.day,
              category: 'rival',
              key: 'newsRivalPriceWar',
              params: { rival: rv.name, from: pr.from, to: pr.to, pct: Math.round(disc * 100) },
            });
            eventsOut.push(e3);
            newsAdded += 1;
          }
        }
      }
    }

    if (!isDailyDeep) this.indexes.rebuildRivalIndexes(s.rivals);
    return eventsOut;
  }

  // ===================== UNIFIED CORRIDOR FORECASTING & SCANNER =====================

  private buildCorridorInput(
    fromCode: string,
    toCode: string,
    typeId?: string,
    freq?: number,
    customCabin?: Partial<CabinConfig> | null,
    engineId?: string,
    fares?: Partial<RouteFares>
  ): CorridorEvalInput | null {
    const s = this.state;
    const fromAp = AIRPORT_MAP[fromCode];
    const toAp = AIRPORT_MAP[toCode];
    if (!s || !fromAp || !toAp || fromCode === toCode) return null;

    const distKm = Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));
    const tp = AIRCRAFT_MAP[typeId || 'a320neo'] || AIRCRAFT_MAP.a320neo || AIRCRAFT_MAP[AIRCRAFT_TYPES_DATA[0].id];
    const eng = getEngineSpec(tp, engineId);
    const f = freq || 1;
    const cab = customCabin ? normalizeCabin(customCabin, tp) : distanceTemplate(tp, getDistanceTier(distKm));
    const gateA = this.getStationGateMode(fromCode);
    const gateB = this.getStationGateMode(toCode);
    const opsCharges = computeSectorOpsCharges(fromAp, toAp, distKm, tp, f, s, this.indexes, AIRPORT_MAP, gateA, gateB);
    const rivals = this.indexes.getRivalsOnPair(fromCode, toCode);
    const lgA = s.airline.lounges[fromCode] || { loungeTier: 0, fastTrack: false };
    const lgB = s.airline.lounges[toCode] || { loungeTier: 0, fastTrack: false };
    const loungeBonus = (lgA.loungeTier + lgB.loungeTier) * 0.14 + (lgA.fastTrack || lgB.fastTrack ? 0.1 : 0);
    const ffpObj = getFfpTierObj(s.ffp?.tier || 'none', FFP_TIERS);
    const ref = getReferenceFares(distKm);
    const salMult = s.crew?.salaryTier === 'high' ? 1.18 : s.crew?.salaryTier === 'low' ? 0.86 : 1.0;

    return {
      fromAp,
      toAp,
      distKm,
      aircraftType: tp,
      engine: eng,
      cabin: cab,
      freq: f,
      fares: fares
        ? {
            eco: Math.max(20, Math.round(fares.eco ?? ref.eco)),
            biz: Math.max(60, Math.round(fares.biz ?? ref.biz)),
            first: Math.max(120, Math.round(fares.first ?? ref.first)),
          }
        : undefined,
      rivals,
      rating: s.airline.rating || 3.4,
      otpPct: s.airline.otpPct || 92,
      fuelPrice: s.fuelPrice,
      macroDemandIndex: s.macro?.demandIndex || 1.0,
      eventDemandMult: this.getEventDemandMult(fromCode, toCode),
      metroCatchBoost: computeMetroCatchBoost(fromCode, toCode, METRO_GROUPS),
      loungeBonus,
      ffpBizBoost: ffpObj.bizBoost || 0,
      baseAncPerPax: getAncPerPax(s.airline.ancillary),
      ancSatDelta: getAncSatDelta(s.airline.ancillary),
      gateA,
      gateB,
      opsCharges,
      dirPricingMult: s.directors?.vp_pricing ? 1.03 : 1.0,
      dirFuelMult: s.directors?.vp_fuel ? 0.96 : 1.0,
      dirMaintMult: s.directors?.vp_maint ? 0.9 : 1.0,
      maintBudgetMult: s.airline.maintBudgetPct / 100,
      salMult,
      groundTier: this.getRouteGroundTier({ from: fromCode, to: toCode }),
    };
  }

  public estimateRouteProfitRange(
    fromCode: string,
    toCode: string,
    typeId?: string,
    freq?: number,
    customCabin?: Partial<CabinConfig> | null,
    engineId?: string,
    fares?: Partial<RouteFares>
  ): (CorridorEvalResult & { launchCost: ReturnType<SimEngine['getRouteLaunchCost']> }) | null {
    const input = this.buildCorridorInput(fromCode, toCode, typeId, freq, customCabin, engineId, fares);
    if (!input) return null;
    const raw = evaluateCorridorEconomics(input);
    const bmSpec = this.getBusinessModelSpec();
    const invA = computeStationInvestmentBenefits(this.state?.stationInvestments?.[fromCode]);
    const invB = computeStationInvestmentBenefits(this.state?.stationInvestments?.[toCode]);
    const handlingMult = (invA.handlingCostMult + invB.handlingCostMult) / 2;
    const cargoCapMult = Math.max(invA.cargoCaptureMult, invB.cargoCaptureMult);
    const cargoFeeMult = input.aircraftType.isFreighter ? Math.min(invA.cargoFeeMult, invB.cargoFeeMult) : 1.0;
    const regMult =
      (input.fromAp.trafficTier === 1 || input.toAp.trafficTier === 1 || input.fromAp.annualPaxM < 5 || input.toAp.annualPaxM < 5)
        ? (bmSpec.regionalFeeMult || 1.0)
        : 1.0;

    const ecoRev = Math.round((raw.breakdown.ecoRev || 0) * (bmSpec.ecoElasticityMult || 1.0));
    const premRev = Math.round((raw.breakdown.premRev || 0) * (bmSpec.premDemandMult || 1.0));
    const cargoRev = Math.round((raw.breakdown.cargoRev || 0) * (bmSpec.cargoYieldMult || 1.0) * cargoCapMult);
    const ancRev = Math.round((raw.breakdown.ancRev || 0) * (bmSpec.ecoElasticityMult || 1.0));
    const caskMult = bmSpec.caskMult || 1.0;
    const airportCost = Math.round((raw.breakdown.airportCost || 0) * handlingMult * regMult * cargoFeeMult);
    const crewCost = Math.round((raw.breakdown.crewCost || 0) * caskMult);
    const maintCost = Math.round((raw.breakdown.maintCost || 0) * caskMult);
    const amenityCost = Math.round((raw.breakdown.amenityCost || 0) * caskMult);

    const revTotal = ecoRev + premRev + cargoRev + ancRev;
    const costTotal =
      (raw.breakdown.fuelCost || 0) +
      airportCost +
      (raw.breakdown.atcCost || 0) +
      (raw.breakdown.deicingCost || 0) +
      (raw.breakdown.curfewCost || 0) +
      crewCost +
      maintCost +
      amenityCost +
      (raw.breakdown.leaseAlloc || 0) +
      (raw.breakdown.delayCompCost || 0);
    const expected = Math.round(revTotal - costTotal);
    const delta = expected - raw.expected;

    return {
      ...raw,
      expected,
      pessimistic: Math.round(raw.pessimistic + delta),
      optimistic: Math.round(raw.optimistic + delta),
      breakdown: {
        ...raw.breakdown,
        ecoRev,
        premRev,
        cargoRev,
        ancRev,
        airportCost,
        crewCost,
        maintCost,
        amenityCost,
      },
      launchCost: this.getRouteLaunchCost(fromCode, toCode),
    };
  }

  public previewRoute(
    fromCode: string,
    toCode: string,
    customFares?: Partial<RouteFares>,
    opts?: { typeId?: string; freq?: number; engineId?: string; cabin?: Partial<CabinConfig> | null }
  ): RoutePreview | null {
    const input = this.buildCorridorInput(
      fromCode,
      toCode,
      opts?.typeId || 'a320neo',
      opts?.freq || 1,
      opts?.cabin,
      opts?.engineId,
      customFares
    );
    if (!input) return null;
    const existing = this.indexes.findRouteByPair(fromCode, toCode);
    const existingCap = existing ? this.getRouteCapacity(existing.id) : null;
    return previewCorridorFares(
      input,
      customFares,
      existingCap && existingCap.total > 0
        ? { eco: existingCap.eco, biz: existingCap.biz, first: existingCap.first }
        : null
    );
  }

  private waveFromHour(hour: number): WaveId {
    const h = ((Math.floor(hour) % 24) + 24) % 24;
    if (h >= 5 && h < 11) return 'morning';
    if (h >= 11 && h < 16) return 'midday';
    if (h >= 16 && h < 21) return 'evening';
    return 'night';
  }

  private snapDepartureHours(hours: number[] | undefined | null): number[] {
    if (!Array.isArray(hours)) return [];
    return hours
      .filter((h) => typeof h === 'number' && Number.isFinite(h))
      .map((h) => normalizeHour24(h, 0.25));
  }

  private repairAircraftSchedule(ac: Aircraft): boolean {
    if (!ac.assignments || ac.assignments.length === 0) return false;
    const waveToHour: Record<WaveId, number> = {
      morning: 6,
      midday: 12,
      evening: 18,
      night: 22.5,
    };

    let changed = false;

    // 1. Deduplicate any legacy duplicate route assignments on the same aircraft
    const deduped: typeof ac.assignments = [];
    const byRoute = new Map<string, (typeof ac.assignments)[number]>();
    for (const asg of ac.assignments) {
      if (!asg || asg.freqPerDay <= 0) {
        changed = true;
        continue;
      }
      const existing = byRoute.get(asg.routeId);
      if (existing) {
        existing.freqPerDay = Math.round((existing.freqPerDay + asg.freqPerDay) * 10) / 10;
        const mergedHours = [
          ...this.snapDepartureHours(existing.departureHours),
          ...this.snapDepartureHours(asg.departureHours),
        ];
        if (mergedHours.length > 0) existing.departureHours = mergedHours;
        changed = true;
      } else {
        const clone = {
          ...asg,
          departureHours: Array.isArray(asg.departureHours) ? asg.departureHours.slice() : undefined,
        };
        byRoute.set(asg.routeId, clone);
        deduped.push(clone);
      }
    }
    if (changed) {
      ac.assignments = deduped;
    }

    const active = ac.assignments.filter((a) => a.freqPerDay > 0 && !!this.indexes.getRoute(a.routeId));
    if (active.length === 0) return changed;

    // 2. Check whether any assignment lacks departureHours, has wrong count, is out of [0,24), or overlaps
    let needsRepair = false;
    const checkBlocks: Array<{ startHour: number; durationH: number }> = [];
    for (const asg of active) {
      const r = this.indexes.getRoute(asg.routeId)!;
      const rtH = this.getRouteRoundTripHours(ac, r);
      const effDurH = asg.freqPerDay < 1 ? Math.min(24, rtH * asg.freqPerDay) : Math.min(24, rtH);
      const count = Math.max(1, Math.round(asg.freqPerDay));
      const rawHours = Array.isArray(asg.departureHours)
        ? asg.departureHours.filter((h) => typeof h === 'number' && Number.isFinite(h))
        : [];
      if (rawHours.length < count) {
        needsRepair = true;
        break;
      }
      for (let k = 0; k < count; k++) {
        const h = rawHours[k];
        if (h < 0 || h >= 24) {
          needsRepair = true;
          break;
        }
        const snapped = normalizeHour24(h, 0.25);
        if (checkBlocks.some((b) => intervalsOverlap24h(snapped, effDurH, b.startHour, b.durationH))) {
          needsRepair = true;
          break;
        }
        checkBlocks.push({ startHour: snapped, durationH: effDurH });
      }
      if (needsRepair) break;
    }

    if (!needsRepair) return changed;

    // 3. Two-pass repair: preserve already non-overlapping slots first, then spread colliding/missing flights
    const placed: Array<{ startHour: number; durationH: number }> = [];
    const assignedSlots = new Map<string, Array<number | null>>();
    const meta = active.map((asg) => {
      const r = this.indexes.getRoute(asg.routeId)!;
      const rtH = this.getRouteRoundTripHours(ac, r);
      const effDurH = asg.freqPerDay < 1 ? Math.min(24, rtH * asg.freqPerDay) : Math.min(24, rtH);
      const count = Math.max(1, Math.round(asg.freqPerDay));
      const explicit = this.snapDepartureHours(asg.departureHours);
      const basePref =
        typeof asg.depHour === 'number' && Number.isFinite(asg.depHour)
          ? normalizeHour24(asg.depHour, 0.25)
          : waveToHour[asg.wave] ?? 6;
      assignedSlots.set(asg.routeId, new Array(count).fill(null));
      return { asg, effDurH, count, explicit, basePref };
    });

    // Pass 1: Keep valid non-overlapping explicit hours
    for (const m of meta) {
      const arr = assignedSlots.get(m.asg.routeId)!;
      for (let k = 0; k < m.count; k++) {
        if (k < m.explicit.length) {
          const cand = m.explicit[k];
          if (!placed.some((b) => intervalsOverlap24h(cand, m.effDurH, b.startHour, b.durationH))) {
            arr[k] = cand;
            placed.push({ startHour: cand, durationH: m.effDurH });
          }
        }
      }
    }

    // Pass 2: Place missing/colliding slots into earliest available 15-min slot across all 24h
    for (const m of meta) {
      const arr = assignedSlots.get(m.asg.routeId)!;
      for (let k = 0; k < m.count; k++) {
        if (arr[k] !== null) continue;
        const preferred =
          k < m.explicit.length
            ? m.explicit[k]
            : normalizeHour24(m.basePref + k * Math.max(0.5, m.effDurH), 0.25);
        const slot = findNextNonOverlappingStart(placed, m.effDurH, preferred, 0.25);
        const finalH = slot !== null ? slot : preferred;
        arr[k] = finalH;
        placed.push({ startHour: finalH, durationH: m.effDurH });
      }
      const resolved = arr.map((v) => v ?? m.basePref);
      m.asg.departureHours = resolved;
      m.asg.depHour = resolved[0];
      m.asg.wave = this.waveFromHour(resolved[0]);
      changed = true;
    }

    return changed;
  }

  public repairOverlappingAircraftSchedules(): boolean {
    const s = this.state;
    if (!s) return false;
    let anyChanged = false;
    for (const ac of s.fleet || []) {
      if (this.repairAircraftSchedule(ac)) {
        anyChanged = true;
      }
    }
    if (anyChanged) {
      this.markScheduleDirty();
    }
    return anyChanged;
  }

  private buildAircraftExistingBlocks(
    ac: Aircraft,
    excludeRouteIds?: string | Set<string>
  ): TimeBlock24h[] {
    if (this.repairAircraftSchedule(ac)) {
      this.markScheduleDirty();
    }
    const excluded =
      typeof excludeRouteIds === 'string'
        ? new Set([excludeRouteIds])
        : excludeRouteIds ?? new Set<string>();
    const blocks: TimeBlock24h[] = [];
    for (const asg of ac.assignments || []) {
      if (asg.freqPerDay <= 0 || excluded.has(asg.routeId)) continue;
      const r = this.indexes.getRoute(asg.routeId);
      if (!r) continue;
      const rtH = this.getRouteRoundTripHours(ac, r);
      const effDurH = asg.freqPerDay < 1 ? Math.min(24, rtH * asg.freqPerDay) : Math.min(24, rtH);
      const durRounded = Math.round(effDurH * 100) / 100;
      const count = Math.max(1, Math.round(asg.freqPerDay));
      const hours = this.snapDepartureHours(asg.departureHours);
      const routeNet = Math.round(r.lastDayStats?.profit || 0);
      for (let k = 0; k < count; k++) {
        const startHour =
          k < hours.length
            ? hours[k]
            : normalizeHour24((asg.depHour ?? 6) + k * Math.max(0.5, effDurH), 0.25);
        const endHour = Math.round((startHour + durRounded) * 100) / 100;
        blocks.push({
          routeId: r.id,
          label: `${r.from}-${r.to}`,
          startHour,
          durationH: durRounded,
          endHour,
          freq: asg.freqPerDay >= 1 ? 1 : asg.freqPerDay,
          routeDailyNet: routeNet,
          routeTotalFreq: asg.freqPerDay,
        });
      }
    }
    blocks.sort((a, b) => a.startHour - b.startHour);
    return blocks;
  }

  private buildAircraftUniqueRoutes(ac: Aircraft): Array<{
    routeId: string;
    label: string;
    totalFreq: number;
    routeDailyNet: number;
    durationH: number;
  }> {
    const map = new Map<
      string,
      { routeId: string; label: string; totalFreq: number; routeDailyNet: number; durationH: number }
    >();
    for (const asg of ac.assignments || []) {
      if (asg.freqPerDay <= 0) continue;
      const r = this.indexes.getRoute(asg.routeId);
      if (!r) continue;
      const rtH = Math.round(this.getRouteRoundTripHours(ac, r) * 100) / 100;
      const existing = map.get(r.id);
      if (existing) {
        existing.totalFreq = Math.round((existing.totalFreq + asg.freqPerDay) * 10) / 10;
      } else {
        map.set(r.id, {
          routeId: r.id,
          label: `${r.from}-${r.to}`,
          totalFreq: Math.round(asg.freqPerDay * 10) / 10,
          routeDailyNet: Math.round(r.lastDayStats?.profit || 0),
          durationH: rtH,
        });
      }
    }
    return Array.from(map.values());
  }

  public previewRouteTimetable(params: {
    fromCode: string;
    toCode: string;
    fares?: Partial<RouteFares>;
    allocations: Array<{
      aircraftId: string;
      freq: number;
      departureHours: number[];
      replaceRouteId?: string;
    }>;
  }) {
    const s = this.state;
    const fromCode = params.fromCode;
    const toCode = params.toCode;
    const fromAp = AIRPORT_MAP[fromCode];
    const toAp = AIRPORT_MAP[toCode];
    if (!s || !fromAp || !toAp || fromCode === toCode) return null;

    // Ensure legacy overlapping/duplicate aircraft schedules are cleanly separated
    this.repairOverlappingAircraftSchedules();

    const distKm = Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));
    const demand = getBaseDemand(fromCode, toCode, AIRPORT_MAP);
    const refFares = getReferenceFares(distKm);
    const effFares: RouteFares = {
      eco: Math.max(20, Math.round(params.fares?.eco ?? refFares.eco)),
      biz: Math.max(60, Math.round(params.fares?.biz ?? refFares.biz)),
      first: Math.max(120, Math.round(params.fares?.first ?? refFares.first)),
    };
    const hsr = this.getHsrCompetitionForPair(fromCode, toCode);
    const fromSlotLevel = getAirportSlotLevel(fromAp);
    const toSlotLevel = getAirportSlotLevel(toAp);
    const afChk = this.checkAirFreedom(fromCode, toCode);
    const freedomMap: Record<string, number> = {
      '1-4': 3,
      '5th_freedom': 5,
      cabotage: 8,
      eu_open: 9,
      sandbox: 9,
    };
    const airFreedom = afChk
      ? {
          allowed: afChk.allowed,
          freedomLevel: freedomMap[afChk.freedom] ?? 3,
          requiresPermit: afChk.reason === 'fifthFreedomRequired',
          reason: afChk.reason,
        }
      : { allowed: true, freedomLevel: 3, requiresPermit: false };

    const rGh = this.getRouteGroundTier({ from: fromCode, to: toCode });
    const rGm = this.getRouteGateMode({ from: fromCode, to: toCode });
    const minRw = Math.min(fromAp.runwayM, toAp.runwayM);

    const aircraftTimetables = s.fleet.map((ac) => {
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) {
        return {
          aircraftId: ac.id,
          compatible: false,
          reason: 'unknownAircraft',
          blockRoundTripH: 0,
          existingUsedH: 0,
          existingBlocks: [],
          uniqueRoutes: [],
        };
      }
      const compatible =
        (ac.groundedDays || 0) <= 0 &&
        distKm <= tp.rangeKm &&
        minRw >= tp.minRunwayM;
      const reason =
        (ac.groundedDays || 0) > 0
          ? 'grounded'
          : distKm > tp.rangeKm
            ? 'rangeInsufficient'
            : minRw < tp.minRunwayM
              ? 'runwayTooShort'
              : undefined;
      const blockRoundTripH =
        Math.round(roundTripHours(distKm, tp, ac.cabin, rGh, rGm) * 100) / 100;

      const rawBlocks = this.buildAircraftExistingBlocks(ac);
      const uniqueRoutes = this.buildAircraftUniqueRoutes(ac);
      const existingUsedH = rawBlocks.reduce((acc, b) => acc + b.durationH, 0);
      const existingBlocks = rawBlocks.map((b) => ({
        routeId: b.routeId,
        label: b.label,
        startHour: b.startHour,
        durationH: b.durationH,
        endHour: b.endHour,
        freq: b.freq ?? 1,
        routeDailyNet: b.routeDailyNet ?? 0,
        routeTotalFreq: b.routeTotalFreq ?? b.freq ?? 1,
      }));

      return {
        aircraftId: ac.id,
        compatible,
        reason,
        blockRoundTripH,
        existingUsedH: Math.round(existingUsedH * 10) / 10,
        existingBlocks,
        uniqueRoutes,
      };
    });

    const activeAllocs = (params.allocations || []).filter((a) => a && a.freq > 0);
    let routeExpectedRev = 0;
    let routeExpectedCost = 0;
    let expectedPax = 0;
    let totalSeats = 0;
    let totalFreq = 0;
    let repTypeId = 'a320neo';
    let repEngineId: string | undefined;
    let repCabin: Partial<CabinConfig> | null = null;

    if (activeAllocs.length > 0) {
      for (const alloc of activeAllocs) {
        const ac = this.indexes.getAircraft(alloc.aircraftId);
        if (!ac) continue;
        const tp = AIRCRAFT_MAP[ac.typeId];
        if (!tp) continue;
        repTypeId = ac.typeId;
        repEngineId = ac.engineId;
        repCabin = ac.cabin;
        totalFreq += alloc.freq;
        const ev = this.estimateRouteProfitRange(
          fromCode,
          toCode,
          ac.typeId,
          alloc.freq,
          ac.cabin,
          ac.engineId,
          effFares
        );
        if (ev) {
          const rev =
            (ev.breakdown.ecoRev || 0) +
            (ev.breakdown.premRev || 0) +
            (ev.breakdown.cargoRev || 0) +
            (ev.breakdown.ancRev || 0);
          const cost =
            (ev.breakdown.fuelCost || 0) +
            (ev.breakdown.airportCost || 0) +
            (ev.breakdown.atcCost || 0) +
            (ev.breakdown.deicingCost || 0) +
            (ev.breakdown.curfewCost || 0) +
            (ev.breakdown.crewCost || 0) +
            (ev.breakdown.maintCost || 0) +
            (ev.breakdown.amenityCost || 0) +
            (ev.breakdown.leaseAlloc || 0) +
            (ev.breakdown.delayCompCost || 0);
          routeExpectedRev += rev;
          routeExpectedCost += cost;
          expectedPax += ev.breakdown.pax || 0;
          const seatsPerLeg = tp.isFreighter
            ? 0
            : (ac.cabin.eco || 0) + (ac.cabin.premEco || 0) + (ac.cabin.biz || 0) + (ac.cabin.first || 0);
          totalSeats += Math.round(seatsPerLeg * alloc.freq * 2);
        }
      }
      // Adjust combined revenue/LF slightly when multiple aircraft compete for the same route's O&D cap
      const maxTwoWayDemand = Math.max(8, demand.total * 2 * this.getEventDemandMult(fromCode, toCode));
      if (expectedPax > maxTwoWayDemand && expectedPax > 0) {
        const capScale = maxTwoWayDemand / expectedPax;
        expectedPax = Math.round(maxTwoWayDemand);
        routeExpectedRev = Math.round(routeExpectedRev * capScale);
      }
    } else {
      const firstCompat = aircraftTimetables.find((t) => t.compatible);
      const ac = firstCompat ? this.indexes.getAircraft(firstCompat.aircraftId) : s.fleet[0];
      if (ac) {
        repTypeId = ac.typeId;
        repEngineId = ac.engineId;
        repCabin = ac.cabin;
      }
      // 0x/g: leave expected rev/cost/net/pax/seats strictly at 0 (frequency curve below still uses rep aircraft)
      routeExpectedRev = 0;
      routeExpectedCost = 0;
      expectedPax = 0;
      totalSeats = 0;
    }

    routeExpectedRev = Math.round(routeExpectedRev);
    routeExpectedCost = Math.round(routeExpectedCost);
    const routeExpectedNet = routeExpectedRev - routeExpectedCost;
    const expectedLfPct =
      totalSeats > 0 ? Math.min(100, Math.round((expectedPax / totalSeats) * 100)) : 0;

    // Frequency profit curve (1..6 daily flights)
    const maxCurveFreq = Math.min(8, Math.max(4, Math.ceil(totalFreq) + 2));
    const frequencyCurve: Array<{
      freq: number;
      rev: number;
      cost: number;
      net: number;
      lfPct: number;
      pax: number;
    }> = [];
    for (let f = 1; f <= maxCurveFreq; f++) {
      const ev = this.estimateRouteProfitRange(
        fromCode,
        toCode,
        repTypeId,
        f,
        repCabin,
        repEngineId,
        effFares
      );
      if (!ev) continue;
      const rev = Math.round(
        (ev.breakdown.ecoRev || 0) +
          (ev.breakdown.premRev || 0) +
          (ev.breakdown.cargoRev || 0) +
          (ev.breakdown.ancRev || 0)
      );
      const cost = Math.round(
        (ev.breakdown.fuelCost || 0) +
          (ev.breakdown.airportCost || 0) +
          (ev.breakdown.atcCost || 0) +
          (ev.breakdown.deicingCost || 0) +
          (ev.breakdown.curfewCost || 0) +
          (ev.breakdown.crewCost || 0) +
          (ev.breakdown.maintCost || 0) +
          (ev.breakdown.amenityCost || 0) +
          (ev.breakdown.leaseAlloc || 0) +
          (ev.breakdown.delayCompCost || 0)
      );
      frequencyCurve.push({
        freq: f,
        rev,
        cost,
        net: rev - cost,
        lfPct: Math.min(100, Math.round(ev.breakdown.lf || 0)),
        pax: Math.round(ev.breakdown.pax || 0),
      });
    }

    // Compute displaced route opportunity cost if any allocation replaces an existing route
    const displacedMap = new Map<string, number>();
    for (const alloc of activeAllocs) {
      if (alloc.replaceRouteId) {
        displacedMap.set(alloc.replaceRouteId, (displacedMap.get(alloc.replaceRouteId) || 0) + 1);
      }
    }
    const displacedRoutes: Array<{
      routeId: string;
      label: string;
      currentNet: number;
      afterNet: number;
      netDelta: number;
    }> = [];
    let totalDisplacedDelta = 0;

    for (const dispRouteId of displacedMap.keys()) {
      const r = this.indexes.getRoute(dispRouteId);
      if (!r) continue;
      const currentNet = Math.round(r.lastDayStats?.profit || 0);
      const replacedAcIds = new Set(
        activeAllocs.filter((a) => a.replaceRouteId === dispRouteId).map((a) => a.aircraftId)
      );
      const remainingRefs = this.indexes
        .getAssignmentsForRoute(dispRouteId)
        .filter((ref) => !replacedAcIds.has(ref.acId));

      let afterNet = 0;
      if (remainingRefs.length > 0) {
        const remAc = this.indexes.getAircraft(remainingRefs[0].acId);
        const remFreq = remainingRefs.reduce((acc, ref) => acc + ref.freqPerDay, 0);
        if (remAc && remFreq > 0) {
          const evRem = this.estimateRouteProfitRange(
            r.from,
            r.to,
            remAc.typeId,
            remFreq,
            remAc.cabin,
            remAc.engineId,
            r.fares
          );
          if (evRem) afterNet = Math.round(evRem.expected);
        }
      }
      const netDelta = afterNet - currentNet;
      totalDisplacedDelta += netDelta;
      displacedRoutes.push({
        routeId: dispRouteId,
        label: `${r.from}-${r.to}`,
        currentNet,
        afterNet,
        netDelta,
      });
    }

    let curfewSurchargeUsd = 0;
    const curfewWarnings: Array<{
      airportCode: string;
      hour: number;
      surchargeUsd: number;
      restricted: boolean;
      noiseClass: string;
    }> = [];
    for (const alloc of activeAllocs) {
      const ac = this.indexes.getAircraft(alloc.aircraftId);
      const tp = ac ? AIRCRAFT_MAP[ac.typeId] : null;
      for (const hr of alloc.departureHours || []) {
        const cfA = evaluateNightCurfew(fromCode, hr, tp);
        if (cfA.inCurfewWindow) {
          curfewSurchargeUsd += cfA.surchargeUsd;
          curfewWarnings.push({
            airportCode: fromCode,
            hour: hr,
            surchargeUsd: cfA.surchargeUsd,
            restricted: cfA.restricted,
            noiseClass: cfA.noiseClass,
          });
        }
        const cfB = evaluateNightCurfew(toCode, hr, tp);
        if (cfB.inCurfewWindow) {
          curfewSurchargeUsd += cfB.surchargeUsd;
          curfewWarnings.push({
            airportCode: toCode,
            hour: hr,
            surchargeUsd: cfB.surchargeUsd,
            restricted: cfB.restricted,
            noiseClass: cfB.noiseClass,
          });
        }
      }
    }
    const existingRoute = this.indexes.findRouteByPair(fromCode, toCode);
    const seasonMult = existingRoute
      ? getSeasonalProfileMultiplier(existingRoute.seasonalProfile ?? 'flat', s.clock.month, fromAp.climate)
      : 1.0;
    const adjRev = Math.round(routeExpectedRev * seasonMult);
    const adjCost = Math.round(routeExpectedCost + curfewSurchargeUsd);
    const adjNet = adjRev - adjCost;

    return {
      fromCode,
      toCode,
      distKm,
      demand,
      refFares,
      hsr,
      fromSlotLevel,
      toSlotLevel,
      airFreedom,
      routeExpectedRev: adjRev,
      routeExpectedCost: adjCost,
      routeExpectedNet: adjNet,
      expectedLfPct,
      expectedPax: Math.round(expectedPax),
      totalSeats,
      frequencyCurve,
      displacedRoutes,
      totalDisplacedDelta,
      totalAirlineNetDelta: adjNet + totalDisplacedDelta,
      aircraftTimetables,
      curfewSurchargeUsd,
      curfewWarnings,
    };
  }

  private validateAndNormalizeTimetableAllocations(params: {
    fromCode: string;
    toCode: string;
    distKm: number;
    targetRouteId?: string;
    allocations: Array<{
      aircraftId: string;
      freq: number;
      departureHours: number[];
      replaceRouteId?: string;
    }>;
  }): {
    ok: boolean;
    reason?: string;
    normalized?: Array<{
      ac: Aircraft;
      freqPerDay: number;
      departureHours: number[];
      firstHour: number;
      wave: WaveId;
      replaceRouteId?: string;
    }>;
  } {
    const fromAp = AIRPORT_MAP[params.fromCode];
    const toAp = AIRPORT_MAP[params.toCode];
    const minRw = fromAp && toAp ? Math.min(fromAp.runwayM, toAp.runwayM) : 9999;
    const rGh = this.getRouteGroundTier({ from: params.fromCode, to: params.toCode });
    const rGm = this.getRouteGateMode({ from: params.fromCode, to: params.toCode });

    const seenAc = new Set<string>();
    const normalized: Array<{
      ac: Aircraft;
      freqPerDay: number;
      departureHours: number[];
      firstHour: number;
      wave: WaveId;
      replaceRouteId?: string;
    }> = [];

    for (const alloc of params.allocations || []) {
      if (!alloc || alloc.freq <= 0) continue;
      if (seenAc.has(alloc.aircraftId)) continue;
      seenAc.add(alloc.aircraftId);

      const ac = this.indexes.getAircraft(alloc.aircraftId);
      if (!ac) continue;
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp || params.distKm > tp.rangeKm || minRw < tp.minRunwayM) continue;

      const freqPerDay = Math.max(0.5, Math.round(alloc.freq * 10) / 10);
      const targetCount = Math.max(1, Math.round(freqPerDay));
      const rtH = roundTripHours(params.distKm, tp, ac.cabin, rGh, rGm);
      const effDurH = freqPerDay < 1 ? Math.min(24, rtH * freqPerDay) : rtH;

      const excludeSet = new Set<string>();
      if (params.targetRouteId) excludeSet.add(params.targetRouteId);
      if (alloc.replaceRouteId) excludeSet.add(alloc.replaceRouteId);
      const keptBlocks = this.buildAircraftExistingBlocks(ac, excludeSet);

      const cleanHours = this.snapDepartureHours(alloc.departureHours);
      let finalHours: number[];

      if (cleanHours.length === 0) {
        finalHours = [];
        const occupied = keptBlocks.map((b) => ({ startHour: b.startHour, durationH: b.durationH }));
        let pref = 6;
        for (let k = 0; k < targetCount; k++) {
          const slot = findNextNonOverlappingStart(occupied, effDurH, pref, 0.25);
          if (slot === null) {
            return { ok: false, reason: 'scheduleOverlap' };
          }
          finalHours.push(slot);
          occupied.push({ startHour: slot, durationH: effDurH });
          pref = normalizeHour24(slot + effDurH, 0.25);
        }
      } else if (cleanHours.length < targetCount) {
        finalHours = cleanHours.slice();
        const occupied = [
          ...keptBlocks.map((b) => ({ startHour: b.startHour, durationH: b.durationH })),
          ...finalHours.map((h) => ({ startHour: h, durationH: effDurH })),
        ];
        let pref = normalizeHour24(finalHours[finalHours.length - 1] + effDurH, 0.25);
        while (finalHours.length < targetCount) {
          const slot = findNextNonOverlappingStart(occupied, effDurH, pref, 0.25);
          if (slot === null) {
            return { ok: false, reason: 'scheduleOverlap' };
          }
          finalHours.push(slot);
          occupied.push({ startHour: slot, durationH: effDurH });
          pref = normalizeHour24(slot + effDurH, 0.25);
        }
      } else {
        finalHours = cleanHours.slice(0, targetCount);
      }

      const validation = validateSchedule24h(keptBlocks, finalHours, effDurH);
      if (!validation.valid) {
        return { ok: false, reason: 'scheduleOverlap' };
      }

      const firstHour = finalHours[0];
      normalized.push({
        ac,
        freqPerDay,
        departureHours: finalHours,
        firstHour,
        wave: this.waveFromHour(firstHour),
        replaceRouteId: alloc.replaceRouteId,
      });
    }

    return { ok: true, normalized };
  }

  public openRouteWithTimetable(params: {
    fromCode: string;
    toCode: string;
    fares?: Partial<RouteFares>;
    allocations: Array<{
      aircraftId: string;
      freq: number;
      departureHours: number[];
      replaceRouteId?: string;
    }>;
  }): { ok: boolean; reason?: string; route?: Route; launchCost?: number; appliedCount?: number } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };

    const fromAp = AIRPORT_MAP[params.fromCode];
    const toAp = AIRPORT_MAP[params.toCode];
    if (!fromAp || !toAp || params.fromCode === params.toCode) {
      return { ok: false, reason: 'invalidRoute' };
    }

    const existingRoute = this.indexes.findRouteByPair(params.fromCode, params.toCode);
    const estDistKm = existingRoute
      ? existingRoute.distKm
      : Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));

    // Strict zero-overlap validation BEFORE opening route or mutating any aircraft
    const plan = this.validateAndNormalizeTimetableAllocations({
      fromCode: params.fromCode,
      toCode: params.toCode,
      distKm: estDistKm,
      targetRouteId: existingRoute?.id,
      allocations: params.allocations || [],
    });
    if (!plan.ok || !plan.normalized) {
      return { ok: false, reason: plan.reason || 'scheduleOverlap' };
    }

    let route = existingRoute;
    let launchCost = 0;
    if (!route) {
      const opened = this.openRoute(params.fromCode, params.toCode, params.fares);
      if (!opened.ok || !opened.route) {
        return { ok: false, reason: opened.error || 'openFailed' };
      }
      route = opened.route;
      launchCost = opened.launchCost || 0;
    } else if (params.fares) {
      const ref = getReferenceFares(route.distKm);
      this.updateFares(route.id, {
        eco: params.fares.eco ?? route.fares.eco ?? ref.eco,
        biz: params.fares.biz ?? route.fares.biz ?? ref.biz,
        first: params.fares.first ?? route.fares.first ?? ref.first,
      });
    }

    let appliedCount = 0;
    for (const item of plan.normalized) {
      const { ac, freqPerDay, departureHours, firstHour, wave, replaceRouteId } = item;

      if (replaceRouteId && replaceRouteId !== route.id) {
        const oldIdx = ac.assignments.findIndex((a) => a.routeId === replaceRouteId);
        if (oldIdx !== -1) {
          ac.assignments.splice(oldIdx, 1);
          this.indexes.removeAssignment(ac.id, replaceRouteId);
        }
      }

      const ex = ac.assignments.find((a) => a.routeId === route!.id);
      if (ex) {
        const prevFreq = ex.freqPerDay;
        const prevWave = ex.wave;
        ex.freqPerDay = freqPerDay;
        ex.wave = wave;
        ex.depHour = firstHour;
        ex.departureHours = departureHours;
        this.indexes.upsertAssignment(ac.id, route.id, freqPerDay, wave, prevFreq, prevWave);
      } else {
        ac.assignments.push({
          routeId: route.id,
          freqPerDay,
          wave,
          depHour: firstHour,
          departureHours,
        });
        this.indexes.upsertAssignment(ac.id, route.id, freqPerDay, wave);
      }
      ac.configured = true;
      appliedCount += 1;
    }

    this.markScheduleDirty();
    this.checkMilestones();
    return { ok: true, route, launchCost, appliedCount };
  }

  public updateRouteTimetable(params: {
    routeId: string;
    fares?: Partial<RouteFares>;
    allocations: Array<{
      aircraftId: string;
      freq: number;
      departureHours: number[];
      replaceRouteId?: string;
    }>;
  }): { ok: boolean; reason?: string; route?: Route; appliedCount?: number } {
    const s = this.state;
    const route = this.indexes.getRoute(params.routeId);
    if (!s || !route) return { ok: false, reason: 'notFound' };

    // Strict zero-overlap validation BEFORE modifying fares or removing/updating any assignment
    const plan = this.validateAndNormalizeTimetableAllocations({
      fromCode: route.from,
      toCode: route.to,
      distKm: route.distKm,
      targetRouteId: route.id,
      allocations: params.allocations || [],
    });
    if (!plan.ok || !plan.normalized) {
      return { ok: false, reason: plan.reason || 'scheduleOverlap' };
    }

    if (params.fares) {
      this.updateFares(route.id, {
        eco: params.fares.eco ?? route.fares.eco,
        biz: params.fares.biz ?? route.fares.biz,
        first: params.fares.first ?? route.fares.first,
      });
    }

    const activeAcIds = new Set(plan.normalized.map((item) => item.ac.id));

    // Remove assignments to this route from aircraft not listed in active allocations
    for (const ac of s.fleet) {
      if (!activeAcIds.has(ac.id)) {
        const had = ac.assignments.some((a) => a.routeId === route.id);
        if (had) {
          ac.assignments = ac.assignments.filter((a) => a.routeId !== route.id);
          this.indexes.removeAssignment(ac.id, route.id);
        }
      }
    }

    let appliedCount = 0;
    for (const item of plan.normalized) {
      const { ac, freqPerDay, departureHours, firstHour, wave, replaceRouteId } = item;

      if (replaceRouteId && replaceRouteId !== route.id) {
        const oldIdx = ac.assignments.findIndex((a) => a.routeId === replaceRouteId);
        if (oldIdx !== -1) {
          ac.assignments.splice(oldIdx, 1);
          this.indexes.removeAssignment(ac.id, replaceRouteId);
        }
      }

      const ex = ac.assignments.find((a) => a.routeId === route.id);
      if (ex) {
        const prevFreq = ex.freqPerDay;
        const prevWave = ex.wave;
        ex.freqPerDay = freqPerDay;
        ex.wave = wave;
        ex.depHour = firstHour;
        ex.departureHours = departureHours;
        this.indexes.upsertAssignment(ac.id, route.id, freqPerDay, wave, prevFreq, prevWave);
      } else {
        ac.assignments.push({
          routeId: route.id,
          freqPerDay,
          wave,
          depHour: firstHour,
          departureHours,
        });
        this.indexes.upsertAssignment(ac.id, route.id, freqPerDay, wave);
      }
      ac.configured = true;
      appliedCount += 1;
    }

    this.markScheduleDirty();
    return { ok: true, route, appliedCount };
  }

  // ===================== DIAGNOSTICS, FIDS & CALENDAR =====================

  public diagnoseRoute(r: Route): string[] {
    const st = r.lastDayStats;
    const tags: string[] = [];
    if (!st || (!st.capacity && !st.cargoTonCap)) return tags;
    const tot = (st.fuelCost || 0) + (st.airportCost || 0) + (st.crewMaintCost || 0) + (st.delayCompCost || 0);
    if (tot > 0 && st.fuelCost / tot > 0.44) tags.push('diagFuel');
    if (tot > 0 && st.airportCost / tot > 0.25) tags.push('diagAirport');
    if ((st.loadFactor || 0) < 55) tags.push('diagLowLF');
    if ((st.curfewCost || 0) > 0) tags.push('diagCurfew');
    if ((st.delayCompCost || 0) > 1500 || (st.otpPct || 100) < 80) tags.push('diagDelay');
    if (this.indexes.getRivalsOnPair(r.from, r.to).some((x) => !!x.priceWar)) tags.push('diagPriceWar');
    return tags;
  }

  public computeAlerts(): AlertItem[] {
    const s = this.state;
    const alerts: AlertItem[] = [];
    if (!s) return alerts;
    for (const ac of s.fleet) {
      const idle = Math.round((24 - this.getAircraftUsedHours(ac)) * 7);
      if (idle >= 28 && s.routes.length > 0) {
        alerts.push({ kind: 'info', tab: 'fleet', key: 'alertIdleAc', params: { reg: ac.reg, h: idle } });
      }
      if (ac.ownership === 'wet' && ac.wetDaysLeft <= 14) {
        alerts.push({ kind: 'warn', tab: 'fleet', key: 'alertWetExp', params: { reg: ac.reg, d: ac.wetDaysLeft } });
      }
    }
    for (const r of s.routes) {
      for (const x of this.indexes.getRivalsOnPair(r.from, r.to)) {
        if (x.priceWar) {
          alerts.push({
            kind: 'warn',
            tab: 'routes',
            key: 'alertPriceWar',
            params: { rival: x.name, from: r.from, to: r.to, pct: Math.round(x.priceWar.discount * 100) },
          });
        }
      }
      if (r.lastDayStats && (r.lastDayStats.capacity > 0 || (r.lastDayStats.cargoTonCap || 0) > 0) && r.lastDayStats.profit < 0) {
        alerts.push({
          kind: 'bad',
          tab: 'routes',
          key: 'alertLosingRoute',
          params: { from: r.from, to: r.to, cause: this.diagnoseRoute(r)[0] || 'diagLowLF' },
        });
      }
    }
    const hedged = s.fuelHedges.reduce((a, h) => a + h.pct, 0);
    if (s.fuelPrice <= 0.75 && hedged < 30) {
      alerts.push({ kind: 'ok', tab: 'finance', key: 'alertHedgeChance', params: { price: s.fuelPrice.toFixed(2) } });
    }
    return alerts.slice(0, 8);
  }

  public getDepartureBoard(airportCode?: string): DepartureBoardRow[] {
    const s = this.state;
    if (!s) return [];
    const active = this.getActiveFlights();
    const seen = new Set<string>();
    const filter = (from: string, to: string) => !airportCode || from === airportCode || to === airportCode;

    const rows: DepartureBoardRow[] = [];
    for (const fl of active) {
      if (!filter(fl.from, fl.to)) continue;
      seen.add(fl.callsign);
      rows.push({
        callsign: fl.callsign,
        from: fl.from,
        to: fl.to,
        reg: fl.reg,
        typeId: fl.typeId,
        typeName: fl.typeName,
        isFreighter: fl.isFreighter,
        cargoTon: fl.cargoTon,
        cargoOnboardTon: fl.cargoOnboardTon,
        gate: fl.gate,
        lf: fl.lf,
        seatsTotal: fl.seatsTotal,
        paxOnboard: fl.paxOnboard,
        statusKey: fl.statusKey,
        progress: fl.progress,
        flight: fl,
      });
    }

    let acIdx = 0;
    for (const ac of s.fleet) {
      if ((ac.groundedDays || 0) > 0) {
        acIdx += 1;
        continue;
      }
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) {
        acIdx += 1;
        continue;
      }
      const seatsTotal = tp.isFreighter ? 0 : (ac.cabin.eco || 0) + (ac.cabin.biz || 0) + (ac.cabin.first || 0);
      let assignIdx = 0;
      for (const asg of ac.assignments) {
        const r = this.indexes.getRoute(asg.routeId);
        if (!r || asg.freqPerDay <= 0 || !filter(r.from, r.to)) {
          assignIdx += 1;
          continue;
        }
        const slotCount = Math.max(1, Math.ceil(asg.freqPerDay));
        for (let k = 0; k < slotCount; k++) {
          const cs = `${s.airline.iata}${100 + ((acIdx * 17 + assignIdx * 5 + k * 2) % 860)}`;
          if (!seen.has(cs)) {
            seen.add(cs);
            const gateNum = ((r.from.charCodeAt(0) + cs.charCodeAt(cs.length - 1)) % 36) + 1;
            const gateLetter = String.fromCharCode(65 + (r.from.charCodeAt(1) % 4));
            const lf = r.lastDayStats?.loadFactor || 0;
            rows.push({
              callsign: cs,
              from: r.from,
              to: r.to,
              reg: ac.reg,
              typeId: ac.typeId,
              typeName: tp.name,
              isFreighter: !!tp.isFreighter,
              cargoTon: tp.cargoTon || 0,
              cargoOnboardTon: tp.isFreighter ? Math.round((tp.cargoTon || 0) * ((lf || 72) / 100) * 10) / 10 : 0,
              gate: `${gateLetter}${gateNum}`,
              lf,
              seatsTotal,
              paxOnboard: tp.isFreighter ? 0 : Math.round((seatsTotal * lf) / 100),
              statusKey: 'stBoarding',
              progress: 0,
              flight: null,
            });
          }
        }
        assignIdx += 1;
      }
      acIdx += 1;
    }

    return rows.slice(0, 40);
  }

  public advanceCalendarOneDay(): void {
    const s = this.state;
    if (!s) return;
    const c = s.clock;
    const dim = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    c.day += 1;
    c.week = Math.floor((c.day - 1) / 7) + 1;
    c.dayOfMonth += 1;
    if (c.dayOfMonth > dim[(c.month - 1) % 12]) {
      c.dayOfMonth = 1;
      c.month += 1;
      if (c.month > 12) {
        c.month = 1;
        c.year += 1;
      }
    }
  }

  public simulateDeepDay(_pauseOnCrisis = false): DeepDayResult | null {
    const s = this.state;
    if (!s) return null;
    this.advanceCalendarOneDay();
    const res = this.simulateDay(true, { skipWeeklyRivals: true });
    let evs = this.tickRivalsAI(true);
    s._deepDays = (s._deepDays || 0) + 1;
    if (s._deepDays >= 7) {
      s._deepDays = 0;
      this.refreshUsedMarket();
      evs = evs.concat(this.tickRivalsAI(false));
    }
    return {
      day: s.clock.day,
      week: s.clock.week,
      pl: res?.pl ?? null,
      macroIndex: s.macro?.demandIndex ?? 1.0,
      eventsAdded: evs,
      crisisHit: false,
    };
  }

  public simulateOneWeek(_pauseOnCrisis = false): WeeklySummary | null {
    const s = this.state;
    if (!s) return null;
    if (s.activeCrisis) {
      this.applyCrisisPolicyChoice(s.activeCrisis, true);
      s.activeCrisis = null;
    }
    let rev = 0;
    let cost = 0;
    let profit = 0;
    let pax = 0;
    let lfSum = 0;
    let otpSum = 0;
    let days = 0;
    const sw = s.clock.week;
    let events: NewsEntry[] = [];

    for (let d = 0; d < 7; d++) {
      const dr = this.simulateDeepDay(false);
      days += 1;
      if (dr?.pl) {
        rev += dr.pl.ticketRev + (dr.pl.cargoRev || 0) + dr.pl.ancillaryRev + (dr.pl.ffpRev || 0);
        cost += dr.pl.totalCost || 0;
        profit += dr.pl.netProfit;
        pax += dr.pl.totalPax || 0;
        lfSum += dr.pl.avgLF || 0;
        otpSum += dr.pl.otpPct || 95;
      }
      if (dr?.eventsAdded?.length) events = events.concat(dr.eventsAdded);
    }

    const summary: WeeklySummary = {
      week: sw,
      rev: Math.round(rev),
      cost: Math.round(cost),
      profit: Math.round(profit),
      pax: Math.round(pax),
      avgLF: Math.round(lfSum / Math.max(1, days)),
      otp: Math.round(otpSum / Math.max(1, days)),
      cash: Math.round(s.airline.cash),
      macroIndex: s.macro ? Math.round(s.macro.demandIndex * 100) / 100 : 1.0,
      rank: this.getGlobalRank(),
      events,
      crisisHit: false,
    };
    s.weeklyHistory.unshift(summary);
    if (s.weeklyHistory.length > MAX_WEEKLY_HISTORY) s.weeklyHistory.pop();
    s.clock.paused = true;
    return summary;
  }

  public skipWeeks(
    weeks: number,
    _pauseOnCrisis = false,
    onProgress?: (completed: number, total: number, summary: WeeklySummary) => void
  ): WeeklySummary[] {
    const total = Math.max(1, Math.min(52, Math.floor(weeks || 1)));
    const summaries: WeeklySummary[] = [];
    for (let i = 0; i < total; i++) {
      const sum = this.simulateOneWeek(false);
      if (!sum) break;
      summaries.push(sum);
      if (onProgress) onProgress(i + 1, total, sum);
    }
    return summaries;
  }

  public getCurrentWeeklyProfit(): number {
    const s = this.state;
    if (!s) return 0;
    const hist = s.history || [];
    if (hist.length >= 7) {
      let sum7 = 0;
      for (let i = hist.length - 7; i < hist.length; i++) sum7 += hist[i].profit || 0;
      return Math.round(sum7);
    }
    if (hist.length > 0) {
      let sumN = 0;
      for (let j = 0; j < hist.length; j++) sumN += hist[j].profit || 0;
      return Math.round((sumN / hist.length) * 7);
    }
    return 0;
  }

  public getGlobalRank(): number {
    const s = this.state;
    if (!s) return 1;
    const youWk = this.getCurrentWeeklyProfit();
    let rank = 1;
    for (const rv of s.rivals || []) {
      if (!rv.bankrupt && (rv.weeklyProfit || 0) > youWk) rank += 1;
    }
    return rank;
  }

  /**
   * Advance the simulation clock by `dtSec` wall-clock seconds.
   * Returns `{ dayChanged, days }` — never touches `localStorage` or DOM directly.
   */
  public tick(dtSec: number): { dayChanged: boolean; results: SimulateDayResult[] } {
    const s = this.state;
    if (!s || s.clock.paused) return { dayChanged: false, results: [] };
    const mm: Record<number, number> = { 1: 2, 3: 10, 10: 40, 30: 140 };
    s.clock.minuteOfDay += dtSec * (mm[s.clock.speed] || 2);
    const results: SimulateDayResult[] = [];
    while (s.clock.minuteOfDay >= 1440) {
      s.clock.minuteOfDay -= 1440;
      this.advanceCalendarOneDay();
      const res = this.simulateDay(true);
      if (res) results.push(res);
      if (s.clock.day > 1 && (s.clock.day - 1) % 7 === 0 && s.history.length >= 7) {
        const wkSlice = s.history.slice(-7);
        let wRev = 0;
        let wCost = 0;
        let wProf = 0;
        let wPax = 0;
        let wLf = 0;
        let wOtp = 0;
        for (const d of wkSlice) {
          wRev += d.rev || 0;
          wCost += d.cost || 0;
          wProf += d.profit || 0;
          wPax += d.pax || 0;
          wLf += d.avgLF || 0;
          wOtp += d.otpPct || 95;
        }
        s.weeklyHistory.unshift({
          week: s.clock.week,
          rev: Math.round(wRev),
          cost: Math.round(wCost),
          profit: Math.round(wProf),
          pax: Math.round(wPax),
          avgLF: Math.round(wLf / 7),
          otp: Math.round(wOtp / 7),
          cash: Math.round(s.airline.cash),
          macroIndex: s.macro ? Math.round(s.macro.demandIndex * 100) / 100 : 1.0,
          rank: this.getGlobalRank(),
        });
        if (s.weeklyHistory.length > MAX_WEEKLY_HISTORY) s.weeklyHistory.pop();
      }
    }
    return { dayChanged: results.length > 0, results };
  }

  /**
   * Decoupled milestone evaluation: emits structured `{ key, params, day, category }`
   * entries (ZERO `window.FL.t`, `window.FL.I18N`, or `window.FL.fmtCompactMoney`!).
   */
  public checkMilestones(): UnlockedMilestone[] {
    const s = this.state;
    if (!s) return [];
    s.milestones = s.milestones || {};
    const newly: UnlockedMilestone[] = [];
    const transferPax = s.lastPL?.transferPax || 0;
    const wkProf = this.getCurrentWeeklyProfit();
    const hasLong = s.routes.some((r) => r.distKm >= 5500);
    const checks: Record<string, boolean> = {
      first_route: s.routes.length >= 1,
      fleet_5: s.fleet.length >= 5,
      intercontinental: hasLong,
      hub_architect: transferPax >= 50,
      rating_45: (s.airline.rating || 0) >= 4.5,
      weekly_1m: wkProf >= 1000000,
      top_10: (s.rivals?.length || 0) >= 10 && s.clock.day >= 14 && wkProf > 0 && this.getGlobalRank() <= 10,
    };

    for (const m of MILESTONES) {
      if (!s.milestones[m.id] && checks[m.id]) {
        s.milestones[m.id] = { day: s.clock.day };
        s.airline.cash += m.reward;
        this.pushNews({
          day: s.clock.day,
          category: 'milestone',
          key: 'milestoneUnlocked',
          params: { milestoneKey: m.key, reward: m.reward },
        });
        newly.push({ id: m.id, key: m.key, reward: m.reward, day: s.clock.day });
      }
    }
    if (newly.length > 0 && this.onMilestone) {
      this.onMilestone(newly);
    }
    return newly;
  }

  public getHubStats() {
    const s = this.state;
    if (!s) return [];
    const map = new Map<string, { code: string; city: string; routeCount: number; pax: number; transferPax: number; profit: number }>();
    const hubTr = s.lastHubTransfers || {};
    for (const r of s.routes) {
      for (const c of [r.from, r.to]) {
        let entry = map.get(c);
        if (!entry) {
          entry = { code: c, city: AIRPORT_MAP[c]?.city || c, routeCount: 0, pax: 0, transferPax: hubTr[c] || 0, profit: 0 };
          map.set(c, entry);
        }
        entry.routeCount += 1;
        entry.pax += (r.lastDayStats.directPax || 0) + (r.lastDayStats.connectPax || 0);
        entry.profit += (r.lastDayStats.profit || 0) * 0.5;
      }
    }
    if (!map.has(s.airline.hubCode)) {
      const ha = AIRPORT_MAP[s.airline.hubCode];
      map.set(s.airline.hubCode, {
        code: s.airline.hubCode,
        city: ha ? ha.city : s.airline.hubCode,
        routeCount: 0,
        pax: 0,
        transferPax: hubTr[s.airline.hubCode] || 0,
        profit: 0,
      });
    }
    return Array.from(map.values()).sort((a, b) => (b.routeCount !== a.routeCount ? b.routeCount - a.routeCount : b.transferPax - a.transferPax));
  }

  // ===================== PHASE 2: 3-TIER ECOSYSTEM, PHYSICS, SLOTS, MRO & ACCOUNTING =====================

  public enableGlobalEcosystem(opts?: { tier1Count?: number; includeTier2?: boolean; includeTier3?: boolean; seed?: number }): GlobalEcosystemRuntime {
    this.ecosystem = createGlobalEcosystem(AIRPORTS_LIST, {
      tier1Count: opts?.tier1Count ?? Math.max(100, this.state?.aiCount ?? 100),
      includeTier2: opts?.includeTier2 ?? true,
      includeTier3: opts?.includeTier3 ?? true,
      seed: opts?.seed,
    });
    return this.ecosystem;
  }

  public sampleRivalFlightBuffer(outBuffer: Float32Array, maxCount = 800): { count: number; minuteOfDay: number; day: number } {
    if (!this.state || !this.ecosystem) {
      return { count: 0, minuteOfDay: this.state?.clock.minuteOfDay ?? 360, day: this.state?.clock.day ?? 1 };
    }
    const count = sampleRivalFlightsBuffer(this.ecosystem, this.state.clock.minuteOfDay, maxCount, outBuffer);
    return { count, minuteOfDay: this.state.clock.minuteOfDay, day: this.state.clock.day };
  }

  public getAirportInspection(airportCode: string) {
    const s = this.state;
    const ap = AIRPORT_MAP[airportCode];
    if (!ap) return null;
    const playerStat = this.indexes.getPlayerStationStats(airportCode);
    const extraGates = s?.terminalCoInvestments?.[airportCode]?.extraContactGates ?? 0;
    const playerServed = !!s && (airportCode === s.airline.hubCode || this.indexes.getAirportRouteCount(airportCode) > 0);
    const portfolio = s ? this.getSlotPortfolio(airportCode) : null;

    const hsrRoutes: Array<{ dest: string; railMinutes: number; railFareUsd: number; railFreqPerDay: number }> = [];
    for (const c of HSR_CORRIDORS) {
      if (c.from === airportCode) {
        hsrRoutes.push({ dest: c.to, railMinutes: c.railMinutes, railFareUsd: c.railFareUsd, railFreqPerDay: c.railFreqPerDay });
      } else if (c.to === airportCode) {
        hsrRoutes.push({ dest: c.from, railMinutes: c.railMinutes, railFareUsd: c.railFareUsd, railFreqPerDay: c.railFreqPerDay });
      }
    }

    const stationInv: StationInvestmentState =
      s?.stationInvestments?.[airportCode] ?? createDefaultStationInvestment(airportCode);
    const curfewSpec = CURFEW_AIRPORTS[airportCode.toUpperCase()];
    const curfewInfo = curfewSpec
      ? {
          hasCurfew: true,
          startHour: curfewSpec.startHour,
          endHour: curfewSpec.endHour,
          strictBanNoisy: curfewSpec.strictBanNoisy,
          baseSurchargeUsd: curfewSpec.baseSurchargeUsd,
          labelEn: curfewSpec.labelEn,
          labelTr: curfewSpec.labelTr,
        }
      : { hasCurfew: false };
    const playerOwnedHourly = portfolio?.ownedHourly ?? new Array(24).fill(0);
    const preferRemote = !!this.getBusinessModelSpec().preferRemoteStand;
    const weatherCode = s?.regionWeather?.[ap.region] || 'clear';

    if (this.ecosystem) {
      const real = getAirportRealTraffic(this.ecosystem, ap, {
        playerDeps: playerStat?.dailyDeps ?? 0,
        playerHourlyDeps: playerStat?.hourlyDeps ?? null,
        playerServed,
        playerName: s?.airline.name,
        playerIata: s?.airline.iata,
        playerColor: s?.airline.color,
        playerRouteCount: playerStat?.routeCount ?? 0,
        extraContactGates: extraGates,
      });
      const fids = getAirportFids(
        this.ecosystem,
        airportCode,
        s?.clock.minuteOfDay ?? 480,
        s,
        this.getCompiledSchedule(),
        'all',
        50
      );
      const hourlySlotAvailability = Array.from({ length: 24 }, (_, h) =>
        getHourlySlotAvailability(
          ap,
          h,
          Math.max(0, (real.hourlyDepartures[h] || 0) - (playerStat?.hourlyDeps?.[h] || 0)),
          playerOwnedHourly[h] || 0
        )
      );
      const peakHourDeps = Math.max(...real.hourlyDepartures, 0);
      const gateOutcome = computeGateAssignmentOutcome(
        ap,
        8,
        peakHourDeps,
        stationInv.dedicatedGates,
        preferRemote,
        weatherCode
      );
      const gateBreakdown = {
        contactGatesTotal: real.contactGatesTotal,
        contactGatesUsed: real.contactGatesUsed,
        remoteStandsTotal: real.remoteStandsTotal,
        dedicatedGates: stationInv.dedicatedGates,
        contactOccupancyPct: Math.max(real.gateOccupancyPct, gateOutcome.contactOccupancyPct),
        bumpToRemoteActive: gateOutcome.gateType === 'remote',
        remoteTurnDeltaMin: gateOutcome.turnDeltaMin,
        remoteFeeDeltaUsd: gateOutcome.feeDeltaUsd,
        remoteSatDelta: gateOutcome.satisfactionDelta,
      };
      const playerIsCargo = s?.airline.businessModel === 'cargo';
      const residentCarriers = real.residentCarriers.map((c) => ({
        ...c,
        isCargoOnly: c.isPlayer ? playerIsCargo : !!this.ecosystem?.carrierById.get(c.id)?.isCargoOnly,
      }));
      return {
        airportCode,
        slotLevel: real.slotLevel,
        dailyDeps: real.totalDailyDeps,
        carriersServing: real.carriersServing,
        contactGatesTotal: real.contactGatesTotal,
        contactGatesUsed: real.contactGatesUsed,
        extraPlayerGates: extraGates,
        remoteStandsTotal: real.remoteStandsTotal,
        gateOccupancyPct: real.gateOccupancyPct,
        slotCongestionPct: real.slotCongestionPct,
        hourlyArrivals: real.hourlyArrivals,
        hourlyDepartures: real.hourlyDepartures,
        hourlySlotCap: real.hourlySlotCap,
        playerSlotsHeld: playerOwnedHourly,
        residentCarriers,
        fids,
        hasMroHangar: !!(s?.mroHangars?.[airportCode]),
        hsrRoutes,
        stationInvestments: stationInv,
        hourlySlotAvailability,
        gateBreakdown,
        curfewInfo,
      };
    }

    // Fallback when global ecosystem mode is not active (classic mode)
    const tr = this.getAirportTraffic(airportCode);
    const hourlyDepartures = playerStat ? Array.from(playerStat.hourlyDeps) : new Array(24).fill(0);
    const hourlyArrivals = hourlyDepartures.map((_, h) => hourlyDepartures[(h + 23) % 24]);
    const hourlySlotAvailability = Array.from({ length: 24 }, (_, h) =>
      getHourlySlotAvailability(ap, h, Math.max(0, Math.round(tr.totalDailyDeps / 16)), playerOwnedHourly[h] || 0)
    );
    const peakHourDeps = Math.max(...hourlyDepartures, Math.round(tr.totalDailyDeps / 16));
    const gateOutcome = computeGateAssignmentOutcome(
      ap,
      8,
      peakHourDeps,
      stationInv.dedicatedGates,
      preferRemote,
      weatherCode
    );
    const gateBreakdown = {
      contactGatesTotal: tr.contactGatesTotal + extraGates,
      contactGatesUsed: tr.contactGatesUsed,
      remoteStandsTotal: tr.remoteStandsTotal,
      dedicatedGates: stationInv.dedicatedGates,
      contactOccupancyPct: Math.max(tr.gateOccupancyPct, gateOutcome.contactOccupancyPct),
      bumpToRemoteActive: gateOutcome.gateType === 'remote',
      remoteTurnDeltaMin: gateOutcome.turnDeltaMin,
      remoteFeeDeltaUsd: gateOutcome.feeDeltaUsd,
      remoteSatDelta: gateOutcome.satisfactionDelta,
    };
    return {
      airportCode,
      slotLevel: getAirportSlotLevel(ap),
      dailyDeps: tr.totalDailyDeps,
      carriersServing: tr.carriersServing,
      contactGatesTotal: tr.contactGatesTotal + extraGates,
      contactGatesUsed: tr.contactGatesUsed,
      extraPlayerGates: extraGates,
      remoteStandsTotal: tr.remoteStandsTotal,
      gateOccupancyPct: tr.gateOccupancyPct,
      slotCongestionPct: tr.slotCongestionPct,
      hourlyArrivals,
      hourlyDepartures,
      hourlySlotCap: getHourlyMovementCapacity(ap, extraGates),
      playerSlotsHeld: playerOwnedHourly,
      residentCarriers: [],
      fids: this.getDepartureBoard(airportCode).map((r) => ({
        ...r,
        carrierIata: s?.airline.iata,
        carrierName: s?.airline.name,
        carrierColor: s?.airline.color,
        carrierTier: 1 as const,
        direction: 'dep' as const,
        scheduledTime: '08:00',
        isPlayer: true,
        flightIndex: null,
      })),
      hasMroHangar: !!(s?.mroHangars?.[airportCode]),
      hsrRoutes,
      stationInvestments: stationInv,
      hourlySlotAvailability,
      gateBreakdown,
      curfewInfo,
    };
  }

  public getTakeoffPerformance(
    typeId: string,
    airportCode: string,
    distKm: number,
    engineId?: string,
    requestedPayloadKg?: number
  ): TakeoffPerformanceResult | null {
    const tp = AIRCRAFT_MAP[typeId];
    const ap = AIRPORT_MAP[airportCode];
    if (!tp || !ap) return null;
    const eng = getEngineSpec(tp, engineId);
    const elevM = ap.elevM ?? getAirportElevationM(airportCode);
    return computeTakeoffPerformance(tp, eng, { ...ap, elevM }, distKm, requestedPayloadKg);
  }

  public getP2FConversionQuote(acId: string): P2FConversionQuote | null {
    const ac = this.indexes.getAircraft(acId);
    if (!ac) return null;
    const tp = AIRCRAFT_MAP[ac.typeId];
    return getP2FConversionQuote(ac, tp);
  }

  public convertAircraftP2F(acId: string): { ok: boolean; reason?: string; quote?: P2FConversionQuote; aircraft?: Aircraft } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac) return { ok: false, reason: 'notFound' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    const quote = getP2FConversionQuote(ac, tp);
    if (!quote.ok || !quote.targetTypeId) return { ok: false, reason: quote.reason ?? 'noConversionProgram', quote };
    if (s.airline.cash < quote.cost) return { ok: false, reason: 'notEnoughCash', quote };

    const targetTp = AIRCRAFT_MAP[quote.targetTypeId];
    if (!targetTp) return { ok: false, reason: 'noConversionProgram', quote };

    s.airline.cash -= quote.cost;
    ac.typeId = targetTp.id;
    ac.cabin = normalizeCabin({}, targetTp);
    ac.configured = true;
    ac.groundedDays = Math.max(ac.groundedDays || 0, quote.downtimeDays);
    this.markScheduleDirty();
    this.pushNews({
      day: s.clock.day,
      category: 'fleet',
      key: 'newsP2FConverted',
      params: { reg: ac.reg, target: targetTp.name, days: quote.downtimeDays },
    });
    return { ok: true, quote, aircraft: ac };
  }

  public getOemStanding(manufacturer: string): OemStanding | null {
    if (!this.state) return null;
    return computeOemStanding(this.state, manufacturer, AIRCRAFT_MAP);
  }

  public getHsrCompetitionForPair(fromCode: string, toCode: string) {
    const a = AIRPORT_MAP[fromCode];
    const b = AIRPORT_MAP[toCode];
    if (!a || !b) return null;
    const distKm = Math.round(haversineKm(a.lat, a.lon, b.lat, b.lon));
    const explicit = getHsrCorridor(fromCode, toCode);
    const list = explicit ? [explicit] : HSR_CORRIDORS;
    return getHsrCompetition(a, b, distKm, list);
  }

  private computeRouteLeakageSnapshot(r: Route, st: Route['lastDayStats']): MarketLeakageBreakdown | null {
    const s = this.state;
    if (!s) return null;
    const a = AIRPORT_MAP[r.from];
    const b = AIRPORT_MAP[r.to];
    if (!a || !b) return null;
    const base = getBaseDemand(r.from, r.to, AIRPORT_MAP);
    const evM = this.getEventDemandMult(r.from, r.to);
    const fallbackPax =
      st.capacity > 0 && st.loadFactor > 0 ? Math.round((st.capacity * st.loadFactor) / 100) : 0;
    const directLocal = (st.directPax || 0) > 0 ? st.directPax : fallbackPax;
    const ownHubFeed = st.connectPax || 0;
    const tam = Math.max(
      directLocal + ownHubFeed,
      Math.round(base.total * 2 * evM)
    );
    const rivals = this.indexes.getRivalsOnPair(r.from, r.to);
    const hsr = this.getHsrCompetitionForPair(r.from, r.to);
    const sibs = getMetroSiblings(r.from, METRO_GROUPS).length + getMetroSiblings(r.to, METRO_GROUPS).length;
    return computeMarketLeakageBreakdown({
      totalAddressableMarket: tam,
      directLocal,
      ownHubFeed,
      rivalDirectWeight: Math.max(0, rivals.length * 0.8),
      rival1StopWeight: r.distKm > 1200 ? 0.45 : 0.1,
      siblingWeight: sibs * 0.18,
      hsrWeight: hsr ? hsr.competitiveness * 1.1 : 0,
    });
  }

  public getRouteLeakage(routeId: string): MarketLeakageBreakdown | null {
    const r = this.indexes.getRoute(routeId);
    if (!r) return null;
    return this.computeRouteLeakageSnapshot(r, r.lastDayStats);
  }

  private computePlayerHourlyDepsByAirport(): Map<string, number[]> {
    const out = new Map<string, number[]>();
    const s = this.state;
    if (!s) return out;
    const ensure = (code: string) => {
      let arr = out.get(code);
      if (!arr) {
        arr = new Array<number>(24).fill(0);
        out.set(code, arr);
      }
      return arr;
    };
    const waveToHour: Record<WaveId, number> = {
      morning: 7,
      midday: 13,
      evening: 18,
      night: 23,
    };
    ensure(s.airline.hubCode);
    for (const r of s.routes) {
      ensure(r.from);
      ensure(r.to);
    }
    for (const ac of s.fleet) {
      const tp = AIRCRAFT_MAP[ac.typeId];
      for (const asg of ac.assignments || []) {
        if (asg.freqPerDay <= 0) continue;
        const r = this.indexes.getRoute(asg.routeId);
        if (!r) continue;
        const aArr = ensure(r.from);
        const bArr = ensure(r.to);
        const legH = tp ? r.distKm / tp.speedKmh + 0.42 : 2.0;
        const count = Math.max(1, Math.round(asg.freqPerDay));
        const hasExplicit = Array.isArray(asg.departureHours) && asg.departureHours.length > 0;
        for (let k = 0; k < count; k++) {
          const baseH = hasExplicit
            ? asg.departureHours![k % asg.departureHours!.length]
            : typeof asg.depHour === 'number'
              ? asg.depHour + k * Math.max(2, Math.round(legH * 2 + 1))
              : (waveToHour[asg.wave] ?? 7) + k * Math.max(2, Math.round(legH * 2 + 1));
          const depH = ((Math.floor(baseH) % 24) + 24) % 24;
          const retH = ((Math.floor(baseH + legH + 0.8) % 24) + 24) % 24;
          aArr[depH] += 1;
          bArr[retH] += 1;
        }
      }
    }
    return out;
  }

  public syncSlotPortfolios(): void {
    const s = this.state;
    if (!s) return;
    s.slotPortfolios = s.slotPortfolios || {};
    const hourlyByAp = this.computePlayerHourlyDepsByAirport();
    for (const [code, hourly] of hourlyByAp.entries()) {
      const ap = AIRPORT_MAP[code];
      if (!ap) continue;
      let portfolio = s.slotPortfolios[code];
      if (!portfolio) {
        portfolio = createSlotPortfolio(ap);
      } else {
        portfolio.slotLevel = getAirportSlotLevel(ap);
      }
      for (let h = 0; h < 24; h++) {
        const dailyUsed = hourly[h] || 0;
        portfolio.usedHourly[h] = dailyUsed * 7;
        // Grant operating baseline slots for active player flights so Ops never shows 0/0 or 7/0
        if (dailyUsed > 0 && portfolio.ownedHourly[h] < dailyUsed) {
          portfolio.ownedHourly[h] = dailyUsed;
        }
      }
      s.slotPortfolios[code] = evaluateSlotCompliance8020(portfolio);
    }
  }

  public getSlotPortfolio(airportCode: string): SlotPortfolio | null {
    const s = this.state;
    const ap = AIRPORT_MAP[airportCode];
    if (!s || !ap) return null;
    this.syncSlotPortfolios();
    return s.slotPortfolios?.[airportCode] ?? null;
  }

  public leaseSlots(
    airportCode: string,
    hour: number,
    count = 1,
    useSecondaryMarket = false
  ): {
    ok: boolean;
    reason?: string;
    cost?: number;
    secondaryPriceUsd?: number;
    freePoolRemaining?: number;
    usedSecondaryMarket?: boolean;
    portfolio?: SlotPortfolio;
  } {
    const s = this.state;
    const ap = AIRPORT_MAP[airportCode];
    if (!s || !ap) return { ok: false, reason: 'notFound' };
    const h = Math.max(0, Math.min(23, Math.floor(hour)));
    const n = Math.max(1, Math.min(24, Math.floor(count)));
    this.syncSlotPortfolios();
    const portfolio = s.slotPortfolios?.[airportCode];
    if (!portfolio) return { ok: false, reason: 'notFound' };

    const incIdx = this.ecosystem?.airportIndex.get(airportCode);
    const incumbentHourly = incIdx ? (incIdx.hourlyDepartures[h] || 0) : Math.max(0, Math.round(this.getAirportTraffic(airportCode).totalDailyDeps / 16));
    const avail = getHourlySlotAvailability(ap, h, incumbentHourly, portfolio.ownedHourly[h] || 0);

    let cost = 0;
    let usedSecondary = false;
    if (avail.freePoolRemaining >= n) {
      cost = (avail.poolLeasePriceUsd || getSlotLeasePrice(ap, h)) * n;
    } else if (useSecondaryMarket) {
      const fromPool = Math.max(0, avail.freePoolRemaining);
      const fromSec = n - fromPool;
      if (avail.secondaryMarketAvailable < fromSec) {
        return {
          ok: false,
          reason: 'secondaryMarketExhausted',
          secondaryPriceUsd: avail.secondaryPriceUsd,
          freePoolRemaining: avail.freePoolRemaining,
        };
      }
      cost = fromPool * (avail.poolLeasePriceUsd || getSlotLeasePrice(ap, h)) + fromSec * avail.secondaryPriceUsd;
      usedSecondary = fromSec > 0;
    } else {
      return {
        ok: false,
        reason: 'slotPoolExhausted',
        secondaryPriceUsd: avail.secondaryPriceUsd,
        freePoolRemaining: avail.freePoolRemaining,
      };
    }

    if (s.airline.cash < cost) {
      return {
        ok: false,
        reason: 'notEnoughCash',
        cost,
        secondaryPriceUsd: avail.secondaryPriceUsd,
        freePoolRemaining: avail.freePoolRemaining,
      };
    }
    s.airline.cash -= cost;
    portfolio.ownedHourly[h] += n;
    const evaluated = evaluateSlotCompliance8020(portfolio);
    s.slotPortfolios![airportCode] = evaluated;
    return {
      ok: true,
      cost,
      secondaryPriceUsd: avail.secondaryPriceUsd,
      freePoolRemaining: Math.max(0, avail.freePoolRemaining - n),
      usedSecondaryMarket: usedSecondary,
      portfolio: evaluated,
    };
  }

  public upgradeStationInvestment(
    airportCode: string,
    kind: StationInvestmentKind | 'dedicatedGates'
  ): {
    ok: boolean;
    reason?: string;
    costUsd?: number;
    investment?: StationInvestmentState;
  } {
    const s = this.state;
    const code = (airportCode || '').toUpperCase();
    const ap = AIRPORT_MAP[code];
    if (!s || !ap) return { ok: false, reason: 'notFound' };
    const normalizedKind: StationInvestmentKind =
      kind === 'dedicatedGates' ? 'dedicatedGate' : kind;
    s.stationInvestments = s.stationInvestments || {};
    const cur = s.stationInvestments[code] ?? createDefaultStationInvestment(code);
    const quote = getStationInvestmentQuote(ap, cur, normalizedKind);
    if (!quote.ok) {
      return { ok: false, reason: quote.reason, investment: cur };
    }
    if (s.airline.cash < quote.costUsd) {
      return { ok: false, reason: 'notEnoughCash', costUsd: quote.costUsd, investment: cur };
    }
    s.airline.cash -= quote.costUsd;
    const next: StationInvestmentState = { ...cur };
    if (normalizedKind === 'dedicatedGate') {
      next.dedicatedGates = quote.nextLevel;
    } else if (normalizedKind === 'checkIn') {
      next.checkInTier = quote.nextLevel as 0 | 1 | 2;
    } else if (normalizedKind === 'gse') {
      next.gseTier = quote.nextLevel as 0 | 1 | 2;
    } else if (normalizedKind === 'cargoFacility') {
      next.cargoFacilityTier = quote.nextLevel as 0 | 1 | 2;
    }
    s.stationInvestments[code] = next;
    this.computeAirlineRating();
    return { ok: true, costUsd: quote.costUsd, investment: next };
  }

  public releaseSlots(airportCode: string, hour: number, count = 1): { ok: boolean; reason?: string; portfolio?: SlotPortfolio } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    this.syncSlotPortfolios();
    const portfolio = s.slotPortfolios?.[airportCode];
    if (!portfolio) return { ok: false, reason: 'notFound' };
    const h = Math.max(0, Math.min(23, Math.floor(hour)));
    const n = Math.max(1, Math.floor(count));
    portfolio.ownedHourly[h] = Math.max(0, portfolio.ownedHourly[h] - n);
    const evaluated = evaluateSlotCompliance8020(portfolio);
    s.slotPortfolios![airportCode] = evaluated;
    return { ok: true, portfolio: evaluated };
  }

  public coinvestTerminal(airportCode: string, extraGates: number): { ok: boolean; reason?: string; cost?: number } {
    const s = this.state;
    const ap = AIRPORT_MAP[airportCode];
    if (!s || !ap) return { ok: false, reason: 'notFound' };
    const quote = computeTerminalCoInvestQuote(ap, extraGates);
    if (s.airline.cash < quote.cost) return { ok: false, reason: 'notEnoughCash', cost: quote.cost };
    s.airline.cash -= quote.cost;
    s.terminalCoInvestments = s.terminalCoInvestments || {};
    const existing = s.terminalCoInvestments[airportCode];
    s.terminalCoInvestments[airportCode] = {
      airportCode,
      extraContactGates: (existing?.extraContactGates ?? 0) + quote.extraGates,
      totalInvested: (existing?.totalInvested ?? 0) + quote.cost,
      builtDay: existing?.builtDay ?? s.clock.day,
    };
    return { ok: true, cost: quote.cost };
  }

  public createFleetGroup(input: {
    name: string;
    typeId: string;
    cabinTemplate?: CabinConfig;
    rmPolicy?: RmPolicy;
    overbookingPct?: OverbookingPct;
    retireAtAgeYears?: number;
    autoReplace?: boolean;
  }): FleetGroup | null {
    const s = this.state;
    if (!s) return null;
    s.fleetGroups = s.fleetGroups || [];
    const group = createFleetGroup({
      id: this.nextId('fg'),
      name: input.name,
      typeId: input.typeId,
      cabinTemplate: input.cabinTemplate,
      rmPolicy: input.rmPolicy,
      overbookingPct: input.overbookingPct,
      retireAtAgeYears: input.retireAtAgeYears,
      autoReplace: input.autoReplace,
    });
    s.fleetGroups.push(group);
    return group;
  }

  public updateFleetGroup(groupId: string, patch: Partial<FleetGroup>): { ok: boolean; group?: FleetGroup } {
    const s = this.state;
    const group = s?.fleetGroups?.find((g) => g.id === groupId);
    if (!s || !group) return { ok: false };
    Object.assign(group, patch, { id: group.id });
    for (const ac of s.fleet) {
      if (ac.fleetGroupId === groupId) applyFleetGroupPolicy(ac, group);
    }
    this.markScheduleDirty();
    return { ok: true, group };
  }

  public deleteFleetGroup(groupId: string): boolean {
    const s = this.state;
    if (!s?.fleetGroups) return false;
    const before = s.fleetGroups.length;
    s.fleetGroups = s.fleetGroups.filter((g) => g.id !== groupId);
    for (const ac of s.fleet) {
      if (ac.fleetGroupId === groupId) delete ac.fleetGroupId;
    }
    return s.fleetGroups.length !== before;
  }

  public assignAircraftToFleetGroup(acIds: string[], groupId: string | null): { ok: boolean; count: number } {
    const s = this.state;
    if (!s) return { ok: false, count: 0 };
    const group = groupId ? s.fleetGroups?.find((g) => g.id === groupId) : null;
    if (groupId && !group) return { ok: false, count: 0 };
    let count = 0;
    for (const id of acIds) {
      const ac = this.indexes.getAircraft(id);
      if (!ac) continue;
      if (group) {
        applyFleetGroupPolicy(ac, group);
      } else {
        delete ac.fleetGroupId;
      }
      count += 1;
    }
    this.markScheduleDirty();
    return { ok: true, count };
  }

  public assignRotation(
    acId: string,
    input: { name?: string; pattern: 'triangle' | 'tag_on' | 'w_pattern' | 'custom'; routeIds: string[]; wave: WaveId; freqPerDay?: number }
  ): { ok: boolean; reason?: string; rotation?: RotationChain } {
    const ac = this.indexes.getAircraft(acId);
    if (!ac) return { ok: false, reason: 'notFound' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    const routes = input.routeIds.map((id) => this.indexes.getRoute(id)).filter((r): r is Route => !!r);
    if (routes.length < 2) return { ok: false, reason: 'invalidRotation' };

    const stops = [routes[0].from, routes[0].to, routes[1].to];
    const chain =
      input.pattern === 'w_pattern'
        ? buildWPatternRotation(this.nextId('rot'), input.name || 'W-Pattern', stops[0], stops[1], stops[2], AIRPORT_MAP, input.wave, input.freqPerDay ?? 1)
        : buildTriangleRotation(this.nextId('rot'), input.name || 'Triangle', stops[0], stops[1], stops[2], AIRPORT_MAP, input.wave, input.freqPerDay ?? 1);

    const validation = validateRotation(chain, tp, ac.cabin, AIRPORT_MAP);
    if (!validation.valid) {
      return { ok: false, reason: validation.errors[0] || 'invalidRotation' };
    }
    ac.rotations = ac.rotations || [];
    ac.rotations.push(chain);
    this.markScheduleDirty();
    return { ok: true, rotation: chain };
  }

  public removeRotation(acId: string, rotationId: string): boolean {
    const ac = this.indexes.getAircraft(acId);
    if (!ac?.rotations) return false;
    const before = ac.rotations.length;
    ac.rotations = ac.rotations.filter((r) => r.id !== rotationId);
    if (ac.rotations.length !== before) {
      this.markScheduleDirty();
      return true;
    }
    return false;
  }

  public getFleetCommonality(): FleetCommonalityResult | null {
    if (!this.state) return null;
    return computeFleetCommonality(this.state, AIRCRAFT_MAP);
  }

  public setAircraftBase(acId: string, baseCode: string): { ok: boolean; reason?: string } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac || !AIRPORT_MAP[baseCode]) return { ok: false, reason: 'notFound' };
    ac.baseCode = baseCode;
    s.secondaryBases = s.secondaryBases || [];
    if (baseCode !== s.airline.hubCode && !s.secondaryBases.includes(baseCode)) {
      s.secondaryBases.push(baseCode);
    }
    return { ok: true };
  }

  public buildMroHangar(
    airportCode: string,
    size: 'narrow' | 'wide',
    bays = 1
  ): { ok: boolean; reason?: string; cost?: number; hangar?: MroHangar } {
    const s = this.state;
    const ap = AIRPORT_MAP[airportCode];
    if (!s || !ap) return { ok: false, reason: 'notFound' };
    const quote = computeHangarBuildQuote(ap, size, bays);
    if (s.airline.cash < quote.cost) return { ok: false, reason: 'notEnoughCash', cost: quote.cost };
    s.airline.cash -= quote.cost;
    s.mroHangars = s.mroHangars || {};
    const existing = s.mroHangars[airportCode];
    const hangar: MroHangar = {
      airportCode,
      narrowBays: (existing?.narrowBays ?? 0) + (size === 'narrow' ? quote.count : 0),
      wideBays: (existing?.wideBays ?? 0) + (size === 'wide' ? quote.count : 0),
      totalInvested: (existing?.totalInvested ?? 0) + quote.cost,
      dailyOpCost: (existing?.dailyOpCost ?? 0) + quote.dailyOpCost,
      builtDay: existing?.builtDay ?? s.clock.day,
    };
    s.mroHangars[airportCode] = hangar;
    return { ok: true, cost: quote.cost, hangar };
  }

  public runDCheck(acId: string): { ok: boolean; reason?: string; cost?: number; groundedDays?: number; inHouse?: boolean } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac || ac.ownership === 'wet') return { ok: false, reason: 'alreadyNew' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    const inHouse = hasEligibleMroHangar(s, ac, tp) !== null;
    const commonality = computeFleetCommonality(s, AIRCRAFT_MAP);
    const quote = computeCheckQuote(ac, tp, 'D', inHouse, commonality.maintCostMult);
    if (s.airline.cash < quote.cost) return { ok: false, reason: 'notEnoughCash', cost: quote.cost };
    s.airline.cash -= quote.cost;
    ac.fhSinceA = 0;
    ac.fhSinceC = 0;
    ac.fhSinceD = 0;
    ac.condition = 100;
    ac.groundedDays = Math.max(ac.groundedDays || 0, quote.groundedDays);
    this.markScheduleDirty();
    return { ok: true, cost: quote.cost, groundedDays: quote.groundedDays, inHouse: quote.inHouse };
  }

  public getLeaseBuyoutQuote(acId: string): LeaseBuyoutQuote | null {
    const ac = this.indexes.getAircraft(acId);
    if (!ac) return null;
    return computeLeaseBuyoutQuote(ac, AIRCRAFT_MAP[ac.typeId]);
  }

  public buyoutLease(acId: string): { ok: boolean; reason?: string; quote?: LeaseBuyoutQuote } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac) return { ok: false, reason: 'notFound' };
    const quote = computeLeaseBuyoutQuote(ac, AIRCRAFT_MAP[ac.typeId]);
    if (!quote.ok) return { ok: false, reason: quote.reason, quote };
    if (s.airline.cash < quote.buyoutPrice) return { ok: false, reason: 'notEnoughCash', quote };
    s.airline.cash -= quote.buyoutPrice;
    ac.ownership = 'owned';
    ac.purchasePrice = quote.buyoutPrice;
    ac.leaseMonthly = 0;
    delete ac.leaseTermMonths;
    delete ac.leaseDaysLeft;
    this.updateCreditRating();
    return { ok: true, quote };
  }

  public renewLease(acId: string, termMonths: DryLeaseTermMonths): { ok: boolean; reason?: string; leaseMonthly?: number } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac || ac.ownership !== 'lease') return { ok: false, reason: 'notLeased' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    const monthly = computeDryLeaseMonthly(tp.monthlyLease, termMonths);
    ac.leaseMonthly = monthly;
    ac.leaseTermMonths = termMonths;
    ac.leaseStartDay = s.clock.day;
    ac.leaseDaysLeft = termMonths * 30;
    return { ok: true, leaseMonthly: monthly };
  }

  public getLeaseTermSummary(typeId: string) {
    const tp = AIRCRAFT_MAP[typeId];
    return tp ? getLeaseTermSummary(tp) : null;
  }

  public issueBond(amount: number, termDays = 365): { ok: boolean; reason?: string; bond?: CorporateBond } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const res = computeBondTerms(s.airline.creditRating, amount, termDays);
    if (!res.ok || !res.bond) return { ok: false, reason: res.reason };
    const bond: CorporateBond = { id: this.nextId('bnd'), ...res.bond };
    s.bonds = s.bonds || [];
    s.bonds.push(bond);
    s.airline.cash += bond.principal;
    this.updateCreditRating();
    return { ok: true, bond };
  }

  public setRouteRmPolicy(routeId: string, rmPolicy: RmPolicy, overbookingPct: OverbookingPct): { ok: boolean; reason?: string } {
    const r = this.indexes.getRoute(routeId);
    if (!r) return { ok: false, reason: 'notFound' };
    r.rmPolicy = rmPolicy;
    r.overbookingPct = overbookingPct;
    return { ok: true };
  }

  public getFinancialStatements(periodDays = 30): FinancialStatements | null {
    if (!this.state) return null;
    return computeFinancialStatements(this.state, AIRCRAFT_MAP, periodDays);
  }

  // ===================== PHASE 3: ALLIANCES, CONTRACTS, SUBSIDIARIES, CARGO & AIRSPACE =====================

  public joinAlliance(allianceId: AllianceId): { ok: boolean; reason?: string; alliances?: AllianceState[] } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const target = this.alliances.find((a) => a.id === allianceId);
    if (!target) return { ok: false, reason: 'notFound' };
    const elig = canJoinAlliance(s.airline.rating, s.airline.otpPct, target);
    if (!elig.ok) return { ok: false, reason: elig.reason };
    const res = joinAllianceFn(this.alliances, allianceId, s.airline.rating, s.airline.otpPct, s.clock.day);
    if (!res.ok) return { ok: false, reason: res.reason };
    this.alliances = res.alliances;
    this.pushNews({
      day: s.clock.day,
      category: 'rival',
      key: 'newsJoinedAlliance',
      params: { alliance: target.name },
    });
    return { ok: true, alliances: this.alliances };
  }

  public leaveAlliance(): { ok: boolean; alliances: AllianceState[] } {
    this.alliances = leaveAllianceFn(this.alliances);
    return { ok: true, alliances: this.alliances };
  }

  public acceptPsoTender(tenderId: string): { ok: boolean; reason?: string; tender?: PsoTender } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const tender = this.psoTenders.find((t) => t.id === tenderId);
    if (!tender) return { ok: false, reason: 'notFound' };
    if (this.acceptedPsoIds.has(tenderId)) return { ok: true, tender };
    const psoMult = this.getBusinessModelSpec().psoBonusMult || 1.0;
    tender.subsidyPerFlightUsd = Math.round(tender.subsidyPerFlightUsd * psoMult);
    this.acceptedPsoIds.add(tenderId);
    tender.awardedToPlayer = true;
    this.pushNews({
      day: s.clock.day,
      category: 'ops',
      key: 'newsPsoAccepted',
      params: { from: tender.from, to: tender.to, subsidy: tender.subsidyPerFlightUsd },
    });
    return { ok: true, tender };
  }

  public signCharterBlock(offerId: string, seatSharePct?: number): { ok: boolean; reason?: string; offer?: CharterBlockOffer } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const offer = this.charterOffers.find((o) => o.id === offerId);
    if (!offer) return { ok: false, reason: 'notFound' };
    if (seatSharePct !== undefined) {
      const pct = seatSharePct <= 1 ? Math.round(seatSharePct * 100) : Math.round(seatSharePct);
      offer.seatAllocationPct = Math.max(20, Math.min(60, pct));
    }
    this.signedCharterIds.add(offerId);
    offer.active = true;
    return { ok: true, offer };
  }

  public bidCorporateRfp(rfpId: string): { ok: boolean; reason?: string; rfp?: CorporateRfp } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const rfp = this.corporateRfps.find((r) => r.id === rfpId);
    if (!rfp) return { ok: false, reason: 'notFound' };
    if (s.airline.otpPct < rfp.minOtpPct) return { ok: false, reason: 'otpTooLow' };
    this.activeRfpIds.add(rfpId);
    rfp.active = true;
    return { ok: true, rfp };
  }

  public launchMarketing(
    scope: MarketingScope,
    target: string,
    durationDays = 30
  ): { ok: boolean; reason?: string; cost?: number; campaign?: MarketingCampaign } {
    const s = this.state;
    if (!s) return { ok: false, reason: 'noState' };
    const q = quoteMarketingCampaign(scope, durationDays);
    if (s.airline.cash < q.cost) return { ok: false, reason: 'notEnoughCash', cost: q.cost };
    s.airline.cash -= q.cost;
    const campaign = createMarketingCampaign({
      id: this.nextId('mkt'),
      scope,
      target,
      durationDays: q.durationDays,
    });
    this.marketingCampaigns.push(campaign);
    return { ok: true, cost: q.cost, campaign };
  }

  public createSubsidiary(params: {
    name: string;
    iata: string;
    hubCode: string;
    archetype: SubsidiaryArchetype;
    primaryColor?: string;
    secondaryColor?: string;
    logoId?: string;
    capitalUsd?: number;
  }): { ok: boolean; reason?: string; subsidiary?: AirlineSubsidiary } {
    const s = this.state;
    const hub = AIRPORT_MAP[params.hubCode];
    if (!s || !hub) return { ok: false, reason: 'notFound' };
    const spec = SUBSIDIARY_ARCHETYPE_SPECS[params.archetype] ?? SUBSIDIARY_ARCHETYPE_SPECS.regional_feeder;
    const capital = Math.max(spec.setupCostUsd, Math.round(params.capitalUsd ?? spec.setupCostUsd));
    if (s.airline.cash < capital) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= capital;
    const sub = createSubsidiaryFn({
      id: this.nextId('sub'),
      name: params.name,
      iata: params.iata.toUpperCase().slice(0, 2),
      archetype: spec.id,
      aocCountry: hub.country,
      hubCode: hub.code,
      livery: {
        primary: params.primaryColor || s.airline.livery.primary,
        secondary: params.secondaryColor || s.airline.livery.secondary,
        pattern: s.airline.livery.pattern,
      },
      logoId: params.logoId || s.airline.logoId || 'wings',
      capitalUsd: capital,
      capitalInjected: capital,
    });
    this.subsidiaries.push(sub);
    return { ok: true, subsidiary: sub };
  }

  public addSubsidiaryRoute(
    subsidiaryId: string,
    fromCode: string,
    toCode: string
  ): { ok: boolean; reason?: string; subsidiary?: AirlineSubsidiary } {
    const sub = this.subsidiaries.find((x) => x.id === subsidiaryId);
    if (!sub) return { ok: false, reason: 'notFound' };
    const res = addSubsidiaryRouteFn(sub, fromCode, toCode, AIRPORT_MAP);
    if (!res.ok) return { ok: false, reason: res.reason, subsidiary: sub };
    return { ok: true, subsidiary: sub };
  }

  public removeSubsidiaryRoute(
    subsidiaryId: string,
    routeId: string
  ): { ok: boolean; reason?: string; subsidiary?: AirlineSubsidiary } {
    const sub = this.subsidiaries.find((x) => x.id === subsidiaryId);
    if (!sub) return { ok: false, reason: 'notFound' };
    const res = removeSubsidiaryRouteFn(sub, routeId);
    return { ok: res.ok, reason: res.ok ? undefined : 'notFound', subsidiary: sub };
  }

  public updateSubsidiaryAutonomy(
    subsidiaryId: string,
    autonomy: Partial<SubsidiaryAutonomy>
  ): { ok: boolean; reason?: string; subsidiary?: AirlineSubsidiary } {
    const sub = this.subsidiaries.find((x) => x.id === subsidiaryId);
    if (!sub) return { ok: false, reason: 'notFound' };
    sub.autonomy = {
      autoFleet: autonomy.autoFleet ?? sub.autonomy.autoFleet,
      autoFreq: autonomy.autoFreq ?? sub.autonomy.autoFreq,
      autoPricing: autonomy.autoPricing ?? sub.autonomy.autoPricing,
    };
    return { ok: true, subsidiary: sub };
  }

  public getAirlineDossier(rivalId: string) {
    const s = this.state;
    const ecoCarrier = this.ecosystem?.carrierById.get(rivalId) ?? null;
    const rv = s?.rivals?.find((x) => x.id === rivalId) ?? null;
    if (!ecoCarrier && !rv) return null;

    const playerPairs = new Set<string>();
    if (s) {
      for (const r of s.routes) playerPairs.add(pairKey(r.from, r.to));
    }

    const id = ecoCarrier?.id ?? rv!.id;
    const name = ecoCarrier?.name ?? rv!.name;
    const iata = ecoCarrier?.iata ?? rv!.iata;
    const tier = (ecoCarrier?.tier ?? rv!.tier ?? 3) as 1 | 2 | 3;
    const strategy = ecoCarrier?.strategy ?? rv!.strategy ?? 'flag';
    const homeHub = ecoCarrier?.hub ?? rv!.hub;
    const primaryColor = ecoCarrier?.color ?? rv!.color ?? '#64748b';
    const bankrupt = rv?.bankrupt ?? false;

    const alliance = getAllianceForCarrier(this.alliances, id, false);
    const allianceId = alliance?.id ?? ecoCarrier?.allianceId ?? null;
    const allianceName = alliance?.name ?? null;

    // Fleet breakdown from ecosystem route aircraft specifications
    const fleetMap = new Map<string, { typeId: string; name: string; count: number }>();
    const ecoRoutes = ecoCarrier?.routes ?? [];
    let overlapRoutesCount = 0;
    const topRoutes: Array<{ from: string; to: string; freq: number; distKm: number; competesWithPlayer: boolean }> = [];
    const hubCounts = new Map<string, number>();

    if (ecoRoutes.length > 0) {
      for (const rt of ecoRoutes) {
        const competes = playerPairs.has(pairKey(rt.from, rt.to));
        if (competes) overlapRoutesCount += 1;
        const apA = AIRPORT_MAP[rt.from];
        const apB = AIRPORT_MAP[rt.to];
        const distKm = apA && apB ? Math.round(haversineKm(apA.lat, apA.lon, apB.lat, apB.lon)) : 0;
        const tp = AIRCRAFT_MAP[rt.aircraftTypeId];
        const cur = fleetMap.get(rt.aircraftTypeId);
        if (cur) cur.count += 1;
        else fleetMap.set(rt.aircraftTypeId, { typeId: rt.aircraftTypeId, name: tp?.name ?? rt.aircraftTypeId.toUpperCase(), count: 1 });
        if (rt.from !== homeHub) hubCounts.set(rt.from, (hubCounts.get(rt.from) || 0) + rt.freq);
        if (rt.to !== homeHub) hubCounts.set(rt.to, (hubCounts.get(rt.to) || 0) + rt.freq);
        topRoutes.push({ from: rt.from, to: rt.to, freq: rt.freq, distKm, competesWithPlayer: competes });
      }
    } else if (rv?.routes?.length) {
      for (const rt of rv.routes) {
        const competes = playerPairs.has(pairKey(rt.from, rt.to));
        if (competes) overlapRoutesCount += 1;
        const apA = AIRPORT_MAP[rt.from];
        const apB = AIRPORT_MAP[rt.to];
        const distKm = apA && apB ? Math.round(haversineKm(apA.lat, apA.lon, apB.lat, apB.lon)) : 0;
        if (rt.from !== homeHub) hubCounts.set(rt.from, (hubCounts.get(rt.from) || 0) + (rt.freq || 1));
        if (rt.to !== homeHub) hubCounts.set(rt.to, (hubCounts.get(rt.to) || 0) + (rt.freq || 1));
        topRoutes.push({ from: rt.from, to: rt.to, freq: rt.freq || 1, distKm, competesWithPlayer: competes });
      }
      fleetMap.set('a320neo', { typeId: 'a320neo', name: 'Airbus A320neo', count: Math.max(1, rv.fleetCount || rv.routes.length) });
    }

    const totalAcTarget = ecoCarrier?.fleetCount ?? rv?.fleetCount ?? Math.max(1, topRoutes.length);
    const rawFleetSum = Array.from(fleetMap.values()).reduce((a, b) => a + b.count, 0) || 1;
    const fleetBreakdown = Array.from(fleetMap.values())
      .map((item) => ({
        ...item,
        count: Math.max(1, Math.round((item.count / rawFleetSum) * totalAcTarget)),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    topRoutes.sort((a, b) => (b.competesWithPlayer ? 1 : 0) - (a.competesWithPlayer ? 1 : 0) || b.freq - a.freq);

    const focusCities = ecoCarrier?.focusBases?.length
      ? ecoCarrier.focusBases.slice(0, 5)
      : Array.from(hubCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([code]) => code);

    const ecoStats = this.ecosystem?.carrierStats.get(id);
    const weeklyRev = Math.round(ecoStats?.weeklyRev ?? rv?.weeklyRev ?? 0);
    const weeklyProfit = Math.round(ecoStats?.weeklyProfit ?? rv?.weeklyProfit ?? 0);
    const estimatedCash = Math.round(rv?.cash ?? ecoCarrier?.startCash ?? (tier === 1 ? 45_000_000 : tier === 2 ? 14_000_000 : 4_000_000));

    let hubMarketSharePct = 0;
    const hubIdx = this.ecosystem?.airportIndex.get(homeHub);
    if (hubIdx && hubIdx.dailyDeps > 0) {
      const cStat = hubIdx.carriers.get(id);
      hubMarketSharePct = cStat ? Math.round((cStat.dailyDeps / hubIdx.dailyDeps) * 1000) / 10 : 0;
    } else if (rv) {
      hubMarketSharePct = Math.min(100, Math.round(Math.max(5, Math.min(60, topRoutes.length * 4))));
    }

    return {
      id,
      name,
      iata,
      tier,
      strategy,
      homeHub,
      focusCities,
      allianceId,
      allianceName,
      primaryColor,
      fleetCount: totalAcTarget,
      fleetBreakdown,
      routeCount: ecoRoutes.length || rv?.routes?.length || 0,
      topRoutes: topRoutes.slice(0, 12),
      overlapRoutesCount,
      avgPriceIndex: Math.round((ecoCarrier?.priceIndex ?? rv?.priceIndex ?? 1.0) * 100) / 100,
      quality: Math.round((ecoCarrier?.quality ?? rv?.quality ?? 0.7) * 100) / 100,
      weeklyRev,
      weeklyProfit,
      estimatedCash,
      hubMarketSharePct,
      bankrupt,
    };
  }

  public installColdChainKit(acId: string): { ok: boolean; reason?: string; cost?: number; downtimeDays?: number } {
    const s = this.state;
    const ac = this.indexes.getAircraft(acId);
    if (!s || !ac) return { ok: false, reason: 'notFound' };
    const tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    if (this.coldChainAircraftIds.has(acId)) return { ok: true, cost: 0, downtimeDays: 0 };
    const q = getColdChainKitQuote(sizeCategory(tp) === 'wide');
    if (s.airline.cash < q.cost) return { ok: false, reason: 'notEnoughCash', cost: q.cost };
    s.airline.cash -= q.cost;
    this.coldChainAircraftIds.add(acId);
    ac.groundedDays = Math.max(ac.groundedDays || 0, q.downtimeDays);
    this.markScheduleDirty();
    return { ok: true, cost: q.cost, downtimeDays: q.downtimeDays };
  }

  public setCargoTariffs(routeId: string, tariffs: CargoTariffsPerKg): { ok: boolean; reason?: string; tariffs?: CargoTariffsPerKg } {
    const r = this.indexes.getRoute(routeId);
    if (!r) return { ok: false, reason: 'notFound' };
    const ref = getReferenceCargoTariffs(r.distKm);
    const clean: CargoTariffsPerKg = {
      general: Math.max(0.1, Number.isFinite(tariffs.general) ? tariffs.general : ref.general),
      express: Math.max(0.15, Number.isFinite(tariffs.express) ? tariffs.express : ref.express),
      cold_chain: Math.max(0.2, Number.isFinite(tariffs.cold_chain) ? tariffs.cold_chain : ref.cold_chain),
    };
    this.cargoTariffsByRoute.set(routeId, clean);
    return { ok: true, tariffs: clean };
  }

  public checkAirFreedom(fromCode: string, toCode: string): AirFreedomCheckResult | null {
    const s = this.state;
    const fromAp = AIRPORT_MAP[fromCode];
    const toAp = AIRPORT_MAP[toCode];
    const homeAp = s ? AIRPORT_MAP[s.airline.hubCode] : null;
    if (!s || !fromAp || !toAp || !homeAp) return null;
    return evaluateAirFreedom({
      homeCountry: homeAp.country,
      fromAp,
      toAp,
      openSkiesSandbox: this.openSkiesSandbox,
      fifthFreedomPermits: this.fifthFreedomPermits,
      subsidiaryCountries: this.subsidiaries.map((sub) => sub.aocCountry),
    });
  }

  public requestFifthFreedom(fromCode: string, toCode: string): { ok: boolean; reason?: string; cost?: number } {
    const s = this.state;
    const fromAp = AIRPORT_MAP[fromCode];
    const toAp = AIRPORT_MAP[toCode];
    if (!s || !fromAp || !toAp) return { ok: false, reason: 'notFound' };
    const chk = this.checkAirFreedom(fromCode, toCode);
    if (!chk) return { ok: false, reason: 'notFound' };
    if (chk.allowed) return { ok: true, cost: 0 };
    const cost = Math.max(0, chk.permitFeeUsd);
    if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash', cost };
    s.airline.cash -= cost;
    this.fifthFreedomPermits.add(pairKey(fromAp.country, toAp.country));
    return { ok: true, cost };
  }

  public getRouteDetour(fromCode: string, toCode: string, cruiseSpeedKmh = 840): DetourArcResult | null {
    const fromAp = AIRPORT_MAP[fromCode];
    const toAp = AIRPORT_MAP[toCode];
    if (!fromAp || !toAp) return null;
    return computeDetouredGreatCircle(fromAp, toAp, this.airspaceZones, cruiseSpeedKmh);
  }

  public getWorldIntel() {
    const s = this.state;
    const day = s?.clock.day ?? 1;
    const playerAlliance = getAllianceForCarrier(this.alliances, 'player', true);
    return {
      startEra: this.startEra,
      openSkiesSandbox: this.openSkiesSandbox,
      alliances: this.alliances,
      playerAllianceId: playerAlliance?.id ?? null,
      regionalEconomy: this.regionalEconomy,
      forecast90d: getForecastWithinDays(this.upcomingEvents, day, 90),
      psoTenders: this.psoTenders,
      acceptedPsoIds: Array.from(this.acceptedPsoIds),
      charterOffers: this.charterOffers,
      signedCharterIds: Array.from(this.signedCharterIds),
      corporateRfps: this.corporateRfps,
      activeRfpIds: Array.from(this.activeRfpIds),
      marketingCampaigns: this.marketingCampaigns,
      subsidiaries: this.subsidiaries,
      airspaceZones: this.airspaceZones,
      fifthFreedomPermits: Array.from(this.fifthFreedomPermits),
      coldChainAircraftIds: Array.from(this.coldChainAircraftIds),
      cargoTariffs: Object.fromEntries(this.cargoTariffsByRoute.entries()),
      crisisPolicies: s?.crisisPolicies ?? createDefaultCrisisPolicies(CRISES),
      crisisHistory: s?.crisisHistory ?? [],
    };
  }
}

export { getPilotCategory, FLIGHT_BUFFER_STRIDE, D_CHECK_INTERVAL_FH };
