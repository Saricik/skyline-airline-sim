/**
 * Dedicated Simulation Web Worker for SkyLine.
 *
 * Hosts `SimEngine`, manages the internal simulation tick loop:
 *  - ~30 Hz transferable `Float32Array` `FLIGHT_BUFFER` streaming when unpaused
 *  - ~5 Hz `CLOCK_TICK` updates when unpaused
 *  - STOP interval completely when paused / no state / active crisis (~0% idle CPU)
 *  - `DAY_COMMITTED` event once per simulated day
 *  - Debounced async IndexedDB persistence (`AutosaveController`, max once per 3s)
 *
 * ZERO react, react-dom, or DOM imports.
 */

import {
  AutosaveController,
  deleteCareerSlot,
  exportSaveGzip,
  importSaveGzip,
  listCareerSlots,
  loadCareerSlot,
  migrateV3LocalStorage,
  saveCareerSlot,
  saveWorldSnapshot,
  type CareerSlotId,
  type CareerSlotMetadata,
} from '../sim/persistence';
import { SimEngine } from '../sim/simEngine';
import { getAirportFids } from '../sim/ecosystem';
import type { CabinConfig, GameState, WaveId } from '../sim/types';
import {
  FLIGHT_BUFFER_STRIDE,
  RIVAL_FLIGHT_BUFFER_STRIDE,
  type AirportInspectionPayload,
  type ClockTickPayload,
  type FidsRow,
  type FidsScope,
  type SimSpeed,
  type SkipWeekSummary,
  type StructuredNewsPayload,
  type WorkerActionResult,
  type WorkerCommand,
  type WorkerEvent,
} from './protocol';

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

const TICK_INTERVAL_MS = 33; // ~30 Hz when unpaused
const CLOCK_EMIT_INTERVAL_MS = 200; // ~5 Hz HUD clock updates
const RIVAL_EMIT_INTERVAL_MS = 100; // ~10 Hz ambient global rival flight buffer

let activeSlotId: CareerSlotId = 'autosave';
let tickTimer: ReturnType<typeof setInterval> | null = null;
let lastTickAt = 0;
let lastClockEmitAt = 0;
let lastRivalEmitAt = 0;
let rivalTrafficCap = 600;
let rivalTrafficEnabled = true;
let skipCancelRequested = false;
let skipRunning = false;
let flightScratch = new Float32Array(FLIGHT_BUFFER_STRIDE * 64);
let rivalScratch = new Float32Array(RIVAL_FLIGHT_BUFFER_STRIDE * 800);

function toSimSpeed(value: number | undefined): SimSpeed {
  if (value === 3 || value === 10 || value === 30) return value;
  return 1;
}

function postEvent(event: WorkerEvent, transfer?: Transferable[]): void {
  if (transfer && transfer.length > 0) {
    ctx.postMessage(event, transfer);
  } else {
    ctx.postMessage(event);
  }
}

function postError(
  code: string,
  message: string,
  commandType?: WorkerCommand['type'],
  requestId?: string
): void {
  postEvent({
    type: 'ERROR',
    requestId,
    error: { code, message, commandType },
  });
}

const engine = new SimEngine();

const autosave = new AutosaveController({
  slotId: 'autosave',
  debounceMs: 3000,
  recordLedger: true,
  getSnapshot: () => engine.exportEnvelope(),
  onStatus: (status) => {
    postEvent({ type: 'SAVE_STATUS', status });
  },
});

function scheduleAutosave(): void {
  const env = engine.exportEnvelope();
  if (env) {
    autosave.schedule(env);
  }
}

function buildClockPayload(state: GameState): ClockTickPayload {
  return {
    day: state.clock.day,
    week: state.clock.week,
    year: state.clock.year,
    month: state.clock.month,
    dayOfMonth: state.clock.dayOfMonth,
    minuteOfDay: state.clock.minuteOfDay,
    speed: toSimSpeed(state.clock.speed),
    paused: !!state.clock.paused,
  };
}

function emitStateSnapshot(requestId?: string, actionResult?: WorkerActionResult): void {
  if (!engine.state) return;
  postEvent({
    type: 'STATE_SNAPSHOT',
    requestId,
    state: engine.state,
    lastId: engine.lastId,
    globalRank: engine.getGlobalRank(),
    activeSlotId,
    actionResult,
  });
}

function emitClockTick(): void {
  if (!engine.state) return;
  postEvent({
    type: 'CLOCK_TICK',
    clock: buildClockPayload(engine.state),
  });
}

function emitFlightBuffer(): void {
  if (!engine.state) return;
  const needed = engine.getRequiredFlightBufferSize();
  if (flightScratch.length < needed) {
    flightScratch = new Float32Array(Math.max(needed, flightScratch.length * 2));
  }
  const { count, minuteOfDay, day } = engine.sampleFlightBuffer(flightScratch);
  const floatCount = count * FLIGHT_BUFFER_STRIDE;
  // Allocate an exact-sized transferable copy so zero-copy transfer detaches safely.
  const transferBuf = new Float32Array(floatCount);
  if (floatCount > 0) {
    transferBuf.set(flightScratch.subarray(0, floatCount));
  }
  postEvent(
    {
      type: 'FLIGHT_BUFFER',
      buffer: transferBuf,
      count,
      minuteOfDay,
      day,
    },
    [transferBuf.buffer]
  );
}

function emitAirportInspection(airportCode: string): void {
  const inspection = engine.getAirportInspection(airportCode);
  if (!inspection) return;
  postEvent({
    type: 'AIRPORT_INSPECTION_RESULT',
    airportCode,
    inspection: inspection as AirportInspectionPayload,
  });
}

function stopLoop(): void {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function syncLoopState(): void {
  const s = engine.state;
  const shouldRun = !!s && !s.clock.paused;
  if (!shouldRun) {
    stopLoop();
    return;
  }
  if (tickTimer !== null) return;

  lastTickAt = performance.now();
  lastClockEmitAt = lastTickAt;
  tickTimer = setInterval(() => {
    const cur = engine.state;
    if (!cur || cur.clock.paused) {
      stopLoop();
      return;
    }

    const now = performance.now();
    const dtSec = Math.min(0.1, Math.max(0, (now - lastTickAt) / 1000));
    lastTickAt = now;

    const { dayChanged, results } = engine.tick(dtSec);

    if (dayChanged) {
      for (const res of results) {
        postEvent({
          type: 'DAY_COMMITTED',
          state: cur,
          day: cur.clock.day,
          week: cur.clock.week,
          pl: res.pl,
          globalRank: engine.getGlobalRank(),
          milestonesUnlocked: res.milestonesUnlocked,
          newsAdded: res.newsAdded as StructuredNewsPayload[],
          crisisActive: false,
        });
      }

      if (
        engine.subsidiaries.length > 0 ||
        results.some((r) => r.newsAdded.some((n) => n.category === 'crisis'))
      ) {
        postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      }

      if (cur.clock.day % 7 === 0) {
        void saveWorldSnapshot(activeSlotId, cur.clock.day, {
          day: cur.clock.day,
          week: cur.clock.week,
          cash: cur.airline.cash,
          macro: cur.macro,
          fuelPrice: cur.fuelPrice,
          routeCount: cur.routes.length,
          fleetCount: cur.fleet.length,
          rank: engine.getGlobalRank(),
        }).catch(() => {
          // Non-fatal snapshot failure; primary autosave emits explicit errors.
        });
      }

      scheduleAutosave();
      emitClockTick();
      lastClockEmitAt = now;

      if (cur.clock.paused) {
        emitFlightBuffer();
        stopLoop();
        return;
      }
    } else if (now - lastClockEmitAt >= CLOCK_EMIT_INTERVAL_MS) {
      emitClockTick();
      lastClockEmitAt = now;
    }

    emitFlightBuffer();
    if (rivalTrafficEnabled && engine.ecosystem && now - lastRivalEmitAt >= RIVAL_EMIT_INTERVAL_MS) {
      emitRivalFlightBuffer();
      lastRivalEmitAt = now;
    }
  }, TICK_INTERVAL_MS);
}

function emitRivalFlightBuffer(): void {
  if (!engine.state || !engine.ecosystem || !rivalTrafficEnabled || rivalTrafficCap <= 0) {
    const empty = new Float32Array(0);
    postEvent({
      type: 'RIVAL_FLIGHT_BUFFER',
      buffer: empty,
      count: 0,
      minuteOfDay: engine.state?.clock.minuteOfDay ?? 360,
      day: engine.state?.clock.day ?? 1,
    }, [empty.buffer]);
    return;
  }
  const needed = rivalTrafficCap * RIVAL_FLIGHT_BUFFER_STRIDE;
  if (rivalScratch.length < needed) {
    rivalScratch = new Float32Array(needed);
  }
  const { count, minuteOfDay, day } = engine.sampleRivalFlightBuffer(rivalScratch, rivalTrafficCap);
  const floatCount = count * RIVAL_FLIGHT_BUFFER_STRIDE;
  const transferBuf = new Float32Array(floatCount);
  if (floatCount > 0) {
    transferBuf.set(rivalScratch.subarray(0, floatCount));
  }
  postEvent(
    {
      type: 'RIVAL_FLIGHT_BUFFER',
      buffer: transferBuf,
      count,
      minuteOfDay,
      day,
    },
    [transferBuf.buffer]
  );
}

function buildFidsRows(airportCode?: string, scope?: FidsScope): FidsRow[] {
  const s = engine.state;
  if (!s) return [];
  const compiled = engine.getCompiledSchedule();
  if (engine.ecosystem && airportCode && scope !== 'player') {
    return getAirportFids(
      engine.ecosystem,
      airportCode,
      s.clock.minuteOfDay,
      s,
      compiled,
      'all',
      60
    );
  }
  const rows = engine.getDepartureBoard(airportCode);
  return rows.map((row): FidsRow => ({
    callsign: row.callsign,
    from: row.from,
    to: row.to,
    reg: row.reg,
    typeId: row.typeId,
    typeName: row.typeName,
    isFreighter: row.isFreighter,
    cargoTon: row.cargoTon,
    cargoOnboardTon: row.cargoOnboardTon,
    gate: row.gate,
    lf: row.lf,
    seatsTotal: row.seatsTotal,
    paxOnboard: row.paxOnboard,
    statusKey: row.statusKey,
    progress: row.progress,
    carrierIata: s.airline.iata,
    carrierName: s.airline.name,
    carrierColor: s.airline.color,
    carrierTier: 1,
    direction: 'dep',
    isPlayer: true,
    flightIndex:
      row.flight && compiled ? (compiled.legIndexByFlightId.get(row.flight.id) ?? null) : null,
  }));
}

function buildRouteAnalysis(routeId: string): Record<string, unknown> | null {
  const s = engine.state;
  const route = engine.getRoute(routeId);
  if (!s || !route) return null;

  const cap = engine.getRouteCapacity(routeId);
  const rivals = engine.getRivalsOnPair(route.from, route.to);
  const diagnoses = engine.diagnoseRoute(route);
  const gateA = engine.getStationGateMode(route.from);
  const gateB = engine.getStationGateMode(route.to);
  const groundTier = engine.getRouteGroundTier(route);
  const launchCost = engine.getRouteLaunchCost(route.from, route.to);

  // Use first assigned aircraft if present, else default A320neo estimate
  const refs = engine.indexes.getAssignmentsForRoute(routeId);
  const firstAc = refs.length > 0 ? engine.getAircraft(refs[0].acId) : null;
  const estimate = engine.estimateRouteProfitRange(
    route.from,
    route.to,
    firstAc?.typeId,
    cap.freq > 0 ? cap.freq : 1,
    firstAc?.cabin ?? null,
    firstAc?.engineId,
    route.fares
  );

  return {
    route,
    capacity: cap,
    rivals,
    diagnoses,
    gateA,
    gateB,
    groundTier,
    launchCost,
    estimate,
    hubTransfers: s.lastHubTransfers || {},
    leakage: engine.getRouteLeakage(routeId),
    hsr: engine.getHsrCompetitionForPair(route.from, route.to),
  };
}

function assertHasState(cmd: WorkerCommand): boolean {
  if (!engine.state) {
    postError('NO_STATE', 'No active game loaded. Start a new game or load a save slot.', cmd.type, cmd.requestId);
    return false;
  }
  return true;
}

async function handleCommand(cmd: WorkerCommand): Promise<void> {
  const reqId = cmd.requestId;

  switch (cmd.type) {
    case 'INIT': {
      let migratedFromV3 = false;
      if (cmd.autoMigrateV3 !== false) {
        try {
          const mig = await migrateV3LocalStorage();
          migratedFromV3 = mig.migrated;
        } catch {
          migratedFromV3 = false;
        }
      }

      let slots: CareerSlotMetadata[] = [];
      try {
        slots = await listCareerSlots();
      } catch (err) {
        postEvent({
          type: 'SAVE_STATUS',
          requestId: reqId,
          status: {
            phase: 'error',
            slotId: 'autosave',
            error: {
              code: 'unavailable',
              message: err instanceof Error ? err.message : 'Could not access IndexedDB',
            },
          },
        });
      }

      postEvent({
        type: 'READY',
        requestId: reqId,
        hasAutosave: slots.some((s) => s.slotId === 'autosave'),
        slots,
        migratedFromV3,
      });
      break;
    }

    case 'NEW_GAME': {
      stopLoop();
      const targetSlot: CareerSlotId = cmd.slotId ?? 'autosave';
      activeSlotId = targetSlot;
      engine.createNewGame(cmd.options);
      emitStateSnapshot(reqId, { ok: true });
      emitClockTick();
      emitFlightBuffer();
      const env = engine.exportEnvelope();
      if (env) {
        autosave.schedule(env);
        await autosave.flush();
      }
      if (targetSlot !== 'autosave' && env) {
        await saveCareerSlot(targetSlot, env);
        const slots = await listCareerSlots();
        postEvent({ type: 'SLOTS_LIST', slots });
      }
      syncLoopState();
      break;
    }

    case 'LOAD_SLOT': {
      stopLoop();
      const rec = await loadCareerSlot<GameState>(cmd.slotId);
      if (!rec) {
        postError('SLOT_NOT_FOUND', `Save slot "${cmd.slotId}" is empty.`, cmd.type, reqId);
        return;
      }
      const loaded = engine.loadState(rec.state, rec.lastId);
      if (!loaded) {
        postError('INVALID_SAVE', `Save slot "${cmd.slotId}" could not be validated.`, cmd.type, reqId);
        return;
      }
      activeSlotId = cmd.slotId;
      emitStateSnapshot(reqId, { ok: true });
      emitClockTick();
      emitFlightBuffer();
      syncLoopState();
      break;
    }

    case 'SAVE_SLOT': {
      if (!assertHasState(cmd)) return;
      const env = engine.exportEnvelope()!;
      postEvent({
        type: 'SAVE_STATUS',
        requestId: reqId,
        status: { phase: 'saving', slotId: cmd.slotId },
      });
      try {
        if (cmd.slotId === 'autosave') {
          autosave.schedule(env);
          await autosave.flush();
        } else {
          const { record, byteSize } = await saveCareerSlot(cmd.slotId, env, { label: cmd.label });
          activeSlotId = cmd.slotId;
          postEvent({
            type: 'SAVE_STATUS',
            requestId: reqId,
            status: {
              phase: 'saved',
              slotId: cmd.slotId,
              savedAt: record.savedAt,
              byteSize,
            },
          });
        }
        const slots = await listCareerSlots();
        postEvent({ type: 'SLOTS_LIST', slots });
      } catch (err) {
        postEvent({
          type: 'SAVE_STATUS',
          requestId: reqId,
          status: {
            phase: 'error',
            slotId: cmd.slotId,
            error: {
              code: 'unknown',
              message: err instanceof Error ? err.message : 'Save failed',
            },
          },
        });
      }
      break;
    }

    case 'DELETE_SLOT': {
      await deleteCareerSlot(cmd.slotId);
      const slots = await listCareerSlots();
      postEvent({ type: 'SLOTS_LIST', requestId: reqId, slots });
      break;
    }

    case 'LIST_SLOTS': {
      const slots = await listCareerSlots();
      postEvent({ type: 'SLOTS_LIST', requestId: reqId, slots });
      break;
    }

    case 'EXPORT_SAVE': {
      let envelope = engine.exportEnvelope();
      if (cmd.slotId) {
        const rec = await loadCareerSlot<GameState>(cmd.slotId);
        if (rec) envelope = { state: rec.state, lastId: rec.lastId };
      }
      if (!envelope) {
        postError('NO_STATE', 'Nothing to export.', cmd.type, reqId);
        return;
      }
      const exported = await exportSaveGzip(envelope, { label: cmd.label });
      const exactBuf = exported.bytes.slice().buffer;
      postEvent(
        {
          type: 'EXPORT_READY',
          requestId: reqId,
          bytes: exactBuf,
          filename: exported.filename,
          mimeType: exported.mimeType,
          compressed: exported.compressed,
        },
        [exactBuf]
      );
      break;
    }

    case 'IMPORT_SAVE': {
      const imported = await importSaveGzip<GameState>(cmd.bytes);
      const targetSlot: CareerSlotId = cmd.targetSlot ?? 'slot_1';
      await saveCareerSlot(targetSlot, imported.envelope, { label: imported.label });
      const loaded = engine.loadState(imported.envelope.state, imported.envelope.lastId);
      if (!loaded) {
        postError('INVALID_SAVE', 'Imported save state failed validation.', cmd.type, reqId);
        return;
      }
      activeSlotId = targetSlot;
      stopLoop();
      const slots = await listCareerSlots();
      postEvent({ type: 'SLOTS_LIST', slots });
      emitStateSnapshot(reqId, { ok: true, data: { wasCompressed: imported.wasCompressed, slotId: targetSlot } });
      emitClockTick();
      emitFlightBuffer();
      syncLoopState();
      break;
    }

    case 'SET_SPEED': {
      if (!assertHasState(cmd)) return;
      engine.state!.clock.speed = toSimSpeed(cmd.speed);
      engine.state!.clock.paused = false;
      emitClockTick();
      emitFlightBuffer();
      scheduleAutosave();
      syncLoopState();
      break;
    }

    case 'TOGGLE_PAUSE': {
      if (!assertHasState(cmd)) return;
      const cur = engine.state!;
      const next = cmd.paused !== undefined ? !!cmd.paused : !cur.clock.paused;
      cur.clock.paused = next;
      emitClockTick();
      emitFlightBuffer();
      scheduleAutosave();
      syncLoopState();
      break;
    }

    case 'OPEN_ROUTE': {
      if (!assertHasState(cmd)) return;
      const res = engine.openRoute(cmd.fromCode, cmd.toCode, cmd.fares);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.error, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'CLOSE_ROUTE': {
      if (!assertHasState(cmd)) return;
      const rem = engine.closeRoute(cmd.routeId);
      emitStateSnapshot(reqId, { ok: !!rem, reason: rem ? undefined : 'notFound', data: rem });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'UPDATE_FARES': {
      if (!assertHasState(cmd)) return;
      const ok = engine.updateFares(cmd.routeId, cmd.fares);
      emitStateSnapshot(reqId, { ok, reason: ok ? undefined : 'notFound' });
      scheduleAutosave();
      break;
    }

    case 'AUTO_OPTIMIZE_FARES': {
      if (!assertHasState(cmd)) return;
      const res = engine.autoOptimizeAllFares();
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      scheduleAutosave();
      break;
    }

    case 'ASSIGN_AIRCRAFT': {
      if (!assertHasState(cmd)) return;
      const res = engine.assignAircraft(cmd.aircraftId, cmd.routeId, cmd.deltaFreq, cmd.wave as WaveId | undefined);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'UNASSIGN_AIRCRAFT': {
      if (!assertHasState(cmd)) return;
      const delta = cmd.freq !== undefined ? -Math.abs(cmd.freq) : -1;
      const res = engine.assignAircraft(cmd.aircraftId, cmd.routeId, delta);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'MOVE_AIRCRAFT_ROUTE': {
      if (!assertHasState(cmd)) return;
      const res = engine.moveAircraftRoute(cmd.aircraftId, cmd.oldRouteId, cmd.newRouteId, cmd.freq);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'SET_ASSIGNMENT_WAVE': {
      if (!assertHasState(cmd)) return;
      const res = engine.setAssignmentWave(cmd.aircraftId, cmd.routeId, cmd.wave as WaveId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'BUY_AIRCRAFT': {
      if (!assertHasState(cmd)) return;
      const res = engine.orderNewAircraft(cmd.typeId, cmd.qty, cmd.engineId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'LEASE_AIRCRAFT': {
      if (!assertHasState(cmd)) return;
      const res = engine.leaseAircraft(cmd.typeId, cmd.engineId, cmd.termMonths);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'WET_LEASE_AIRCRAFT': {
      if (!assertHasState(cmd)) return;
      const res = engine.wetLeaseAircraft(cmd.typeId, cmd.weeks, cmd.engineId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'SELL_AIRCRAFT': {
      if (!assertHasState(cmd)) return;
      const res = engine.removeAircraft(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: !!res, reason: res ? undefined : 'notFound', data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'SALE_LEASEBACK': {
      if (!assertHasState(cmd)) return;
      const res = engine.saleLeaseback(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'BUY_USED': {
      if (!assertHasState(cmd)) return;
      const res = engine.buyUsedAircraft(cmd.usedId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'UPDATE_CABIN': {
      if (!assertHasState(cmd)) return;
      const res = engine.updateCabin(cmd.aircraftId, cmd.cabin, cmd.chargeRefit ?? true);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'SAVE_CABIN_TEMPLATE': {
      if (!assertHasState(cmd)) return;
      const tpl = engine.saveCabinTemplate(cmd.name, cmd.typeId, cmd.cabin);
      emitStateSnapshot(reqId, { ok: !!tpl, reason: tpl ? undefined : 'invalidTemplate', data: tpl });
      scheduleAutosave();
      break;
    }

    case 'DELETE_CABIN_TEMPLATE': {
      if (!assertHasState(cmd)) return;
      const ok = engine.deleteCabinTemplate(cmd.templateId);
      emitStateSnapshot(reqId, { ok, reason: ok ? undefined : 'notFound' });
      scheduleAutosave();
      break;
    }

    case 'APPLY_CABIN_TEMPLATE': {
      if (!assertHasState(cmd)) return;
      const res = engine.applyTemplateToModel(cmd.typeId, cmd.cabin);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'RUN_CHECK': {
      if (!assertHasState(cmd)) return;
      const res = engine.runCheck(cmd.aircraftId, cmd.kind);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'RUN_MAINTENANCE': {
      if (!assertHasState(cmd)) return;
      const res = engine.runMaintenance(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'MAINTAIN_ALL_FLEET': {
      if (!assertHasState(cmd)) return;
      const res = engine.maintainAllFleet(cmd.thresholdPct);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'SET_MAINT_BUDGET': {
      if (!assertHasState(cmd)) return;
      engine.setMaintBudget(cmd.pct);
      emitStateSnapshot(reqId, { ok: true });
      scheduleAutosave();
      break;
    }

    case 'UPGRADE_STATION': {
      if (!assertHasState(cmd)) return;
      let res: { ok: boolean; reason?: string };
      if (cmd.kind === 'ground') {
        res = engine.setGroundHandling(cmd.airportCode, (cmd.tier as 'economy' | 'standard' | 'self') ?? 'standard');
      } else if (cmd.kind === 'gate') {
        res = engine.setStationGateMode(cmd.airportCode, (cmd.tier as 'contact' | 'remote') ?? 'contact');
      } else if (cmd.kind === 'fastTrack') {
        res = engine.upgradeLounge(cmd.airportCode, 'fastTrack');
      } else {
        res = engine.upgradeLounge(cmd.airportCode, 'lounge');
      }
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitAirportInspection(cmd.airportCode);
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'HIRE_DIRECTOR': {
      if (!assertHasState(cmd)) return;
      const res = engine.toggleDirector(cmd.directorId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'HIRE_CREW': {
      if (!assertHasState(cmd)) return;
      const res = engine.hireCrew(cmd.role, cmd.count);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'FIRE_CREW': {
      if (!assertHasState(cmd)) return;
      const res = engine.fireCrew(cmd.role, cmd.count);
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      scheduleAutosave();
      break;
    }

    case 'AUTO_FILL_CREW': {
      if (!assertHasState(cmd)) return;
      const res = engine.autoFillCrew();
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'SET_CREW_POLICY': {
      if (!assertHasState(cmd)) return;
      if (cmd.salaryTier !== undefined) engine.setCrewSalaryTier(cmd.salaryTier);
      if (cmd.autoHire !== undefined) engine.setAutoCrew(cmd.autoHire);
      emitStateSnapshot(reqId, { ok: true });
      scheduleAutosave();
      break;
    }

    case 'SIGN_PARTNERSHIP': {
      if (!assertHasState(cmd)) return;
      const res = engine.signPartnership(cmd.rivalId, cmd.tier);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'TAKE_LOAN': {
      if (!assertHasState(cmd)) return;
      const res = engine.takeLoan(cmd.amount, cmd.termDays);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'REPAY_LOAN': {
      if (!assertHasState(cmd)) return;
      const res = engine.payOffLoan(cmd.loanId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'FUEL_HEDGE': {
      if (!assertHasState(cmd)) return;
      const res = engine.addFuelHedge(cmd.pct, cmd.weeks);
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      scheduleAutosave();
      break;
    }

    case 'UPGRADE_FFP': {
      if (!assertHasState(cmd)) return;
      const res = engine.upgradeFFP(cmd.name, cmd.tier);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'UPDATE_LIVERY': {
      if (!assertHasState(cmd)) return;
      engine.updateLivery(cmd.livery);
      emitStateSnapshot(reqId, { ok: true });
      scheduleAutosave();
      break;
    }

    case 'UPDATE_BRAND': {
      if (!assertHasState(cmd)) return;
      engine.updateBrand({
        ancillary: cmd.ancillary,
        ifeTier: cmd.ifeTier,
        automation: cmd.automation,
        quickStartDismissed: cmd.quickStartDismissed,
      });
      emitStateSnapshot(reqId, { ok: true });
      scheduleAutosave();
      break;
    }

    case 'PREVIEW_ROUTE_TIMETABLE': {
      if (!assertHasState(cmd)) return;
      const preview = engine.previewRouteTimetable({
        fromCode: cmd.fromCode,
        toCode: cmd.toCode,
        fares: cmd.fares,
        allocations: cmd.allocations || [],
      });
      if (!preview) {
        postError('INVALID_ROUTE', `Could not preview timetable for ${cmd.fromCode}-${cmd.toCode}.`, cmd.type, reqId);
        return;
      }
      postEvent({
        type: 'ROUTE_TIMETABLE_PREVIEW_RESULT',
        requestId: reqId,
        ...preview,
      });
      break;
    }

    case 'OPEN_ROUTE_WITH_TIMETABLE': {
      if (!assertHasState(cmd)) return;
      const res = engine.openRouteWithTimetable({
        fromCode: cmd.fromCode,
        toCode: cmd.toCode,
        fares: cmd.fares,
        allocations: cmd.allocations || [],
      });
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'UPDATE_ROUTE_TIMETABLE': {
      if (!assertHasState(cmd)) return;
      const res = engine.updateRouteTimetable({
        routeId: cmd.routeId,
        fares: cmd.fares,
        allocations: cmd.allocations || [],
      });
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'PREVIEW_ROUTE': {
      if (!assertHasState(cmd)) return;
      const preview = engine.previewRoute(cmd.fromCode, cmd.toCode, cmd.fares, {
        typeId: cmd.typeId,
        freq: cmd.freq,
        engineId: cmd.engineId,
        cabin: cmd.cabin,
      });
      const estimate = engine.estimateRouteProfitRange(
        cmd.fromCode,
        cmd.toCode,
        cmd.typeId,
        cmd.freq,
        cmd.cabin,
        cmd.engineId,
        cmd.fares
      );
      postEvent({
        type: 'ROUTE_PREVIEW_RESULT',
        requestId: reqId,
        fromCode: cmd.fromCode,
        toCode: cmd.toCode,
        preview,
        estimate,
      });
      break;
    }

    case 'CANCEL_SKIP_WEEKS': {
      skipCancelRequested = true;
      break;
    }

    case 'SKIP_WEEKS': {
      if (!assertHasState(cmd)) return;
      if (skipRunning) return;
      stopLoop();
      skipRunning = true;
      skipCancelRequested = false;

      const total = Math.max(1, Math.min(52, Math.floor(cmd.weeks || 1)));
      const accumulated: SkipWeekSummary[] = [];
      let actionOk = true;
      let actionReason: string | undefined;

      const makeCurrentWeekSummary = (crisisHit: boolean): SkipWeekSummary => {
        const s = engine.state!;
        return {
          week: s.clock.week,
          rev: 0,
          cost: 0,
          profit: 0,
          pax: 0,
          avgLF: 0,
          otp: 100,
          cash: Math.round(s.airline.cash),
          macroIndex: s.macro ? Math.round(s.macro.demandIndex * 100) / 100 : 1.0,
          rank: engine.getGlobalRank(),
          events: [],
          crisisHit,
        };
      };

      try {
        for (let i = 0; i < total; i++) {
          if (skipCancelRequested) break;
          const sum = engine.simulateOneWeek(false);
          if (!sum) break;
          const entry: SkipWeekSummary = {
            ...sum,
            crisisHit: false,
            events: (sum.events || []) as StructuredNewsPayload[],
          };
          accumulated.push(entry);
          const isDone = i + 1 >= total || skipCancelRequested;
          postEvent({
            type: 'SKIP_PROGRESS',
            requestId: reqId,
            progress: {
              completedWeeks: accumulated.length,
              totalWeeks: total,
              currentWeek: entry.week,
              done: isDone,
              crisisHit: false,
              ...(skipCancelRequested ? { cancelled: true } : {}),
              weeks: accumulated.slice(),
              lastWeekSummary: entry,
            },
          });
          if (skipCancelRequested) break;
          if (i + 1 < total) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
            if (skipCancelRequested) {
              postEvent({
                type: 'SKIP_PROGRESS',
                requestId: reqId,
                progress: {
                  completedWeeks: accumulated.length,
                  totalWeeks: total,
                  currentWeek: entry.week,
                  done: true,
                  crisisHit: false,
                  cancelled: true,
                  weeks: accumulated.slice(),
                  lastWeekSummary: entry,
                },
              });
              break;
            }
          }
        }

        if (skipCancelRequested && accumulated.length === 0) {
          postEvent({
            type: 'SKIP_PROGRESS',
            requestId: reqId,
            progress: {
              completedWeeks: 0,
              totalWeeks: total,
              currentWeek: engine.state!.clock.week,
              done: true,
              crisisHit: false,
              cancelled: true,
              weeks: [],
              lastWeekSummary: makeCurrentWeekSummary(false),
            },
          });
        }
      } catch (err) {
        actionOk = false;
        actionReason = err instanceof Error ? err.message : 'skipFailed';
        postError(
          'SKIP_WEEKS_ERROR',
          err instanceof Error ? err.message : 'Skip weeks simulation error',
          cmd.type,
          reqId
        );
        const last = accumulated[accumulated.length - 1] ?? makeCurrentWeekSummary(false);
        postEvent({
          type: 'SKIP_PROGRESS',
          requestId: reqId,
          progress: {
            completedWeeks: accumulated.length,
            totalWeeks: total,
            currentWeek: last.week,
            done: true,
            crisisHit: false,
            cancelled: true,
            weeks: accumulated.slice(),
            lastWeekSummary: last,
          },
        });
      } finally {
        skipRunning = false;
        skipCancelRequested = false;
        emitStateSnapshot(reqId, actionReason ? { ok: actionOk, reason: actionReason } : { ok: actionOk });
        emitClockTick();
        emitFlightBuffer();
        postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
        const env = engine.exportEnvelope();
        if (env) {
          autosave.schedule(env);
          await autosave.flush();
        }
        syncLoopState();
      }
      break;
    }

    case 'RESOLVE_CRISIS': {
      if (!assertHasState(cmd)) return;
      const res = engine.resolveCrisis(cmd.choiceId);
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      emitClockTick();
      scheduleAutosave();
      syncLoopState();
      break;
    }

    case 'GET_FIDS': {
      if (!assertHasState(cmd)) return;
      postEvent({
        type: 'FIDS_RESULT',
        requestId: reqId,
        airportCode: cmd.airportCode ?? null,
        rows: buildFidsRows(cmd.airportCode, cmd.scope),
      });
      break;
    }

    case 'GET_ROUTE_ANALYSIS': {
      if (!assertHasState(cmd)) return;
      postEvent({
        type: 'ROUTE_ANALYSIS_RESULT',
        requestId: reqId,
        routeId: cmd.routeId,
        analysis: buildRouteAnalysis(cmd.routeId),
      });
      break;
    }

    case 'GET_FLIGHT_TELEMETRY': {
      if (!assertHasState(cmd)) return;
      postEvent({
        type: 'FLIGHT_TELEMETRY_RESULT',
        requestId: reqId,
        flightIndex: cmd.flightIndex,
        telemetry: engine.getFlightTelemetry(cmd.flightIndex),
      });
      break;
    }

    // ===================== PHASE 2 COMMANDS =====================

    case 'CONVERT_P2F': {
      if (!assertHasState(cmd)) return;
      const res = engine.convertAircraftP2F(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'CREATE_FLEET_GROUP': {
      if (!assertHasState(cmd)) return;
      const g = engine.createFleetGroup({
        name: cmd.group.name,
        typeId: cmd.group.typeId ?? cmd.group.familyId ?? 'a320neo',
        cabinTemplate: cmd.group.cabinTemplate as CabinConfig | undefined,
        rmPolicy: cmd.group.rmPolicy,
        overbookingPct: cmd.group.overbookingPct,
        retireAtAgeYears: cmd.group.autoReplaceAgeYears,
      });
      emitStateSnapshot(reqId, { ok: !!g, data: g });
      scheduleAutosave();
      break;
    }

    case 'UPDATE_FLEET_GROUP': {
      if (!assertHasState(cmd)) return;
      const res = engine.updateFleetGroup(cmd.groupId, {
        ...(cmd.patch.name !== undefined ? { name: cmd.patch.name } : {}),
        ...(cmd.patch.rmPolicy !== undefined ? { rmPolicy: cmd.patch.rmPolicy } : {}),
        ...(cmd.patch.overbookingPct !== undefined ? { overbookingPct: cmd.patch.overbookingPct } : {}),
        ...(cmd.patch.autoReplaceAgeYears !== undefined ? { retireAtAgeYears: cmd.patch.autoReplaceAgeYears } : {}),
        ...(cmd.patch.cabinTemplate !== undefined ? { cabinTemplate: cmd.patch.cabinTemplate as CabinConfig } : {}),
      });
      emitStateSnapshot(reqId, { ok: res.ok, data: res.group });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'DELETE_FLEET_GROUP': {
      if (!assertHasState(cmd)) return;
      const ok = engine.deleteFleetGroup(cmd.groupId);
      emitStateSnapshot(reqId, { ok });
      scheduleAutosave();
      break;
    }

    case 'ASSIGN_TO_FLEET_GROUP': {
      if (!assertHasState(cmd)) return;
      const res = engine.assignAircraftToFleetGroup(cmd.aircraftIds, cmd.groupId);
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'ASSIGN_ROTATION': {
      if (!assertHasState(cmd)) return;
      const res = engine.assignRotation(cmd.aircraftId, cmd.rotation);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'REMOVE_ROTATION': {
      if (!assertHasState(cmd)) return;
      const ok = engine.removeRotation(cmd.aircraftId, cmd.rotationId);
      emitStateSnapshot(reqId, { ok });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'LEASE_SLOTS': {
      if (!assertHasState(cmd)) return;
      const res = engine.leaseSlots(cmd.airportCode, cmd.hour, cmd.count, !!cmd.useSecondaryMarket);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitAirportInspection(cmd.airportCode);
      scheduleAutosave();
      break;
    }

    case 'RELEASE_SLOTS': {
      if (!assertHasState(cmd)) return;
      const res = engine.releaseSlots(cmd.airportCode, cmd.hour, cmd.count);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitAirportInspection(cmd.airportCode);
      scheduleAutosave();
      break;
    }

    case 'COINVEST_TERMINAL': {
      if (!assertHasState(cmd)) return;
      const res = engine.coinvestTerminal(cmd.airportCode, cmd.extraGates);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitAirportInspection(cmd.airportCode);
      scheduleAutosave();
      break;
    }

    case 'UPGRADE_STATION_INVESTMENT': {
      if (!assertHasState(cmd)) return;
      const res = engine.upgradeStationInvestment(cmd.airportCode, cmd.kind);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitAirportInspection(cmd.airportCode);
      scheduleAutosave();
      break;
    }

    case 'SET_AIRCRAFT_BASE': {
      if (!assertHasState(cmd)) return;
      const res = engine.setAircraftBase(cmd.aircraftId, cmd.baseCode);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason });
      scheduleAutosave();
      break;
    }

    case 'BUILD_MRO_HANGAR': {
      if (!assertHasState(cmd)) return;
      const res = engine.buildMroHangar(cmd.airportCode, cmd.size, cmd.bays);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'RUN_D_CHECK': {
      if (!assertHasState(cmd)) return;
      const res = engine.runDCheck(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      scheduleAutosave();
      break;
    }

    case 'BUYOUT_LEASE': {
      if (!assertHasState(cmd)) return;
      const res = engine.buyoutLease(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'RENEW_LEASE': {
      if (!assertHasState(cmd)) return;
      const res = engine.renewLease(cmd.aircraftId, cmd.termMonths);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'ISSUE_BOND': {
      if (!assertHasState(cmd)) return;
      const res = engine.issueBond(cmd.amount, cmd.termDays);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'SET_RM_POLICY': {
      if (!assertHasState(cmd)) return;
      const res = engine.setRouteRmPolicy(cmd.routeId, cmd.rmPolicy, cmd.overbookingPct);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason });
      scheduleAutosave();
      break;
    }

    case 'SET_ROUTE_SEASONAL_PROFILE': {
      if (!assertHasState(cmd)) return;
      const res = engine.setRouteSeasonalProfile(cmd.routeId, cmd.profile);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      scheduleAutosave();
      break;
    }

    case 'GET_AIRPORT_INSPECTION': {
      const inspection = engine.getAirportInspection(cmd.airportCode);
      if (!inspection) {
        postError('AIRPORT_NOT_FOUND', `Airport "${cmd.airportCode}" not found.`, cmd.type, reqId);
        return;
      }
      postEvent({
        type: 'AIRPORT_INSPECTION_RESULT',
        requestId: reqId,
        airportCode: cmd.airportCode,
        inspection: inspection as AirportInspectionPayload,
      });
      break;
    }

    case 'GET_BALANCE_SHEET': {
      if (!assertHasState(cmd)) return;
      postEvent({
        type: 'BALANCE_SHEET_RESULT',
        requestId: reqId,
        statements: engine.getFinancialStatements(30),
      });
      break;
    }

    case 'SET_RIVAL_TRAFFIC_CAP': {
      rivalTrafficCap = Math.max(0, Math.min(3000, Math.floor(cmd.maxCount)));
      if (cmd.enabled !== undefined) rivalTrafficEnabled = !!cmd.enabled;
      if (rivalTrafficEnabled && engine.state && !engine.ecosystem) {
        engine.enableGlobalEcosystem();
      }
      emitRivalFlightBuffer();
      break;
    }

    // ===================== PHASE 3 COMMANDS =====================

    case 'JOIN_ALLIANCE': {
      if (!assertHasState(cmd)) return;
      const res = engine.joinAlliance(cmd.allianceId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'LEAVE_ALLIANCE': {
      if (!assertHasState(cmd)) return;
      const res = engine.leaveAlliance();
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'ACCEPT_PSO_TENDER': {
      if (!assertHasState(cmd)) return;
      const res = engine.acceptPsoTender(cmd.tenderId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'SIGN_CHARTER_BLOCK': {
      if (!assertHasState(cmd)) return;
      const res = engine.signCharterBlock(cmd.offerId, cmd.seatSharePct);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'BID_CORPORATE_RFP': {
      if (!assertHasState(cmd)) return;
      const res = engine.bidCorporateRfp(cmd.rfpId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'LAUNCH_MARKETING': {
      if (!assertHasState(cmd)) return;
      const res = engine.launchMarketing(cmd.scope, cmd.target, cmd.durationDays);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'CREATE_SUBSIDIARY': {
      if (!assertHasState(cmd)) return;
      const res = engine.createSubsidiary({
        name: cmd.name,
        iata: cmd.iata,
        hubCode: cmd.hubCode,
        archetype: cmd.archetype,
        primaryColor: cmd.primaryColor,
        secondaryColor: cmd.secondaryColor,
        logoId: cmd.logoId,
        capitalUsd: cmd.capitalUsd,
      });
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'ADD_SUBSIDIARY_ROUTE': {
      if (!assertHasState(cmd)) return;
      const res = engine.addSubsidiaryRoute(cmd.subsidiaryId, cmd.fromCode, cmd.toCode);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'REMOVE_SUBSIDIARY_ROUTE': {
      if (!assertHasState(cmd)) return;
      const res = engine.removeSubsidiaryRoute(cmd.subsidiaryId, cmd.routeId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'UPDATE_SUBSIDIARY_AUTONOMY': {
      if (!assertHasState(cmd)) return;
      const res = engine.updateSubsidiaryAutonomy(cmd.subsidiaryId, cmd.autonomy);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'SET_CRISIS_POLICY': {
      if (!assertHasState(cmd)) return;
      const res = engine.setCrisisPolicy(cmd.crisisId, cmd.choiceIdx);
      emitStateSnapshot(reqId, { ok: res.ok, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'GET_AIRLINE_DOSSIER': {
      if (!assertHasState(cmd)) return;
      postEvent({
        type: 'AIRLINE_DOSSIER_RESULT',
        requestId: reqId,
        rivalId: cmd.rivalId,
        dossier: engine.getAirlineDossier(cmd.rivalId),
      });
      break;
    }

    case 'INSTALL_COLD_CHAIN_KIT': {
      if (!assertHasState(cmd)) return;
      const res = engine.installColdChainKit(cmd.aircraftId);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      emitFlightBuffer();
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'SET_CARGO_TARIFFS': {
      if (!assertHasState(cmd)) return;
      const res = engine.setCargoTariffs(cmd.routeId, cmd.tariffs);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'REQUEST_FIFTH_FREEDOM': {
      if (!assertHasState(cmd)) return;
      const res = engine.requestFifthFreedom(cmd.fromCode, cmd.toCode);
      emitStateSnapshot(reqId, { ok: res.ok, reason: res.reason, data: res });
      postEvent({ type: 'WORLD_INTEL_RESULT', intel: engine.getWorldIntel() });
      scheduleAutosave();
      break;
    }

    case 'GET_WORLD_INTEL': {
      if (!assertHasState(cmd)) return;
      postEvent({
        type: 'WORLD_INTEL_RESULT',
        requestId: reqId,
        intel: engine.getWorldIntel(),
      });
      break;
    }
  }
}

ctx.onmessage = (event: MessageEvent<WorkerCommand>) => {
  const cmd = event.data;
  if (!cmd || typeof cmd !== 'object' || !('type' in cmd)) return;
  void handleCommand(cmd).catch((err) => {
    postError(
      'WORKER_EXCEPTION',
      err instanceof Error ? err.message : 'Unexpected simulation worker error',
      cmd.type,
      cmd.requestId
    );
  });
};
