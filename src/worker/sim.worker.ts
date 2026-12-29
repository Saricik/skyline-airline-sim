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
import type { GameState, WaveId } from '../sim/types';
import {
  FLIGHT_BUFFER_STRIDE,
  type ClockTickPayload,
  type FidsRow,
  type OpportunityRow,
  type SimSpeed,
  type StructuredNewsPayload,
  type WorkerActionResult,
  type WorkerCommand,
  type WorkerEvent,
} from './protocol';

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

const TICK_INTERVAL_MS = 33; // ~30 Hz when unpaused
const CLOCK_EMIT_INTERVAL_MS = 200; // ~5 Hz HUD clock updates

let activeSlotId: CareerSlotId = 'autosave';
let tickTimer: ReturnType<typeof setInterval> | null = null;
let lastTickAt = 0;
let lastClockEmitAt = 0;
let flightScratch = new Float32Array(FLIGHT_BUFFER_STRIDE * 64);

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

function stopLoop(): void {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function syncLoopState(): void {
  const s = engine.state;
  const shouldRun = !!s && !s.clock.paused && !s.activeCrisis;
  if (!shouldRun) {
    stopLoop();
    return;
  }
  if (tickTimer !== null) return;

  lastTickAt = performance.now();
  lastClockEmitAt = lastTickAt;
  tickTimer = setInterval(() => {
    const cur = engine.state;
    if (!cur || cur.clock.paused || cur.activeCrisis) {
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
          crisisActive: !!cur.activeCrisis,
        });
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

      if (cur.clock.paused || cur.activeCrisis) {
        emitFlightBuffer();
        stopLoop();
        return;
      }
    } else if (now - lastClockEmitAt >= CLOCK_EMIT_INTERVAL_MS) {
      emitClockTick();
      lastClockEmitAt = now;
    }

    emitFlightBuffer();
  }, TICK_INTERVAL_MS);
}

function buildFidsRows(airportCode?: string): FidsRow[] {
  const s = engine.state;
  if (!s) return [];
  const compiled = engine.getCompiledSchedule();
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
      emitClockTick();
      scheduleAutosave();
      syncLoopState();
      break;
    }

    case 'TOGGLE_PAUSE': {
      if (!assertHasState(cmd)) return;
      const cur = engine.state!;
      const next = cmd.paused !== undefined ? !!cmd.paused : !cur.clock.paused;
      cur.clock.paused = cur.activeCrisis ? true : next;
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
      const res = engine.leaseAircraft(cmd.typeId, cmd.engineId);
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

    case 'SCAN_OPPORTUNITIES': {
      if (!assertHasState(cmd)) return;
      const scope = cmd.scope ?? 'hub';
      const opportunities = engine.scanOpportunities({ scope, limit: cmd.limit }) as OpportunityRow[];
      postEvent({
        type: 'OPPORTUNITIES_RESULT',
        requestId: reqId,
        scope,
        opportunities,
      });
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

    case 'SKIP_WEEKS': {
      if (!assertHasState(cmd)) return;
      stopLoop();
      const total = Math.max(1, Math.min(52, Math.floor(cmd.weeks || 1)));
      const pauseOnCrisis = cmd.pauseOnCrisis ?? true;
      engine.skipWeeks(total, pauseOnCrisis, (completed, totalWeeks, summary) => {
        const crisisHit = !!summary.crisisHit;
        const done = completed >= totalWeeks || crisisHit;
        postEvent({
          type: 'SKIP_PROGRESS',
          requestId: reqId,
          progress: {
            completedWeeks: completed,
            totalWeeks,
            currentWeek: summary.week,
            done,
            crisisHit,
            lastWeekSummary: {
              ...summary,
              crisisHit,
              events: (summary.events || []) as StructuredNewsPayload[],
            },
          },
        });
      });

      emitStateSnapshot(reqId, { ok: true });
      emitClockTick();
      emitFlightBuffer();
      const env = engine.exportEnvelope();
      if (env) {
        autosave.schedule(env);
        await autosave.flush();
      }
      syncLoopState();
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
        rows: buildFidsRows(cmd.airportCode),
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
