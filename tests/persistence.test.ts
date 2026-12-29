import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AutosaveController,
  LEGACY_SAVE_KEY,
  STORE_CAREER_SLOTS,
  STORE_FINANCIAL_LEDGER,
  STORE_WORLD_SNAPSHOTS,
  deleteCareerSlot,
  exportSaveGzip,
  getFinancialLedger,
  getWorldSnapshots,
  importSaveGzip,
  listCareerSlots,
  loadCareerSlot,
  migrateV3LocalStorage,
  openSkylineDB,
  saveCareerSlot,
  saveWorldSnapshot,
  appendFinancialLedgerEntry,
  type SaveStatusEvent,
  type StorageLike,
} from '../src/sim/persistence';

function makeSampleState(name = 'Bosphorus Test', day = 12, cash = 24_500_000) {
  return {
    version: 3,
    difficulty: 'normal',
    aiCount: 30,
    clock: { day, week: Math.ceil(day / 7), year: 2026, month: 4, dayOfMonth: day, minuteOfDay: 480, speed: 1, paused: false },
    airline: {
      name,
      iata: 'BT',
      hubCode: 'IST',
      cash,
      rating: 4.2,
      otpPct: 91,
      maintBudgetPct: 100,
    },
    routes: [{ id: 'r_1', from: 'IST', to: 'LHR', distKm: 2487, fares: { eco: 360, biz: 920, first: 1600 } }],
    fleet: [{ id: 'ac_1', reg: 'TC-TST', typeId: 'a320neo', engineId: 'cfm_leap1a', ownership: 'owned', assignments: [] }],
    lastPL: { day, netProfit: 125000, totalRev: 400000, totalCost: 275000 },
  };
}

function makeMemoryStorage(initial: Record<string, string> = {}): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { store.set(k, v); },
    removeItem: (k) => { store.delete(k); },
  };
}

describe('IndexedDB Persistence, v3 Migration & .skyline.gz Export/Import (Phase 1.4)', () => {
  let dbName: string;

  beforeEach(() => {
    dbName = `skyline_test_${Math.random().toString(36).slice(2, 10)}`;
  });

  it('creates skyline_idb with career_slots, world_snapshots, and financial_ledger stores', async () => {
    const db = await openSkylineDB(undefined, dbName);
    try {
      expect(db.objectStoreNames.contains(STORE_CAREER_SLOTS)).toBe(true);
      expect(db.objectStoreNames.contains(STORE_WORLD_SNAPSHOTS)).toBe(true);
      expect(db.objectStoreNames.contains(STORE_FINANCIAL_LEDGER)).toBe(true);
    } finally {
      db.close();
    }
  });

  it('supports multi-slot save, list, load, ledger, snapshots, and cascading delete', async () => {
    await saveCareerSlot('slot_1', { state: makeSampleState('Alpha Air', 5, 10_000_000), lastId: 105 }, { dbName });
    await saveCareerSlot('slot_3', { state: makeSampleState('Gamma Air', 20, 42_000_000), lastId: 220 }, { dbName });
    await saveCareerSlot('autosave', { state: makeSampleState('Auto Air', 21, 45_000_000), lastId: 225 }, { dbName });

    await saveWorldSnapshot('slot_1', 5, { fuelPrice: 0.88 }, { dbName });
    await appendFinancialLedgerEntry('slot_1', 5, { netProfit: 90000 }, { dbName });

    const slots = await listCareerSlots({ dbName });
    expect(slots.map((s) => s.slotId)).toEqual(['autosave', 'slot_1', 'slot_3']);
    expect(slots[1].summary.airlineName).toBe('Alpha Air');
    expect(slots[1].summary.day).toBe(5);
    expect(slots[1].summary.cash).toBe(10_000_000);

    const loaded = await loadCareerSlot<ReturnType<typeof makeSampleState>>('slot_3', { dbName });
    expect(loaded).not.toBeNull();
    expect(loaded!.lastId).toBe(220);
    expect(loaded!.state.airline.name).toBe('Gamma Air');

    expect((await getWorldSnapshots('slot_1', { dbName })).length).toBe(1);
    expect((await getFinancialLedger('slot_1', { dbName })).length).toBe(1);

    await deleteCareerSlot('slot_1', { dbName });
    expect(await loadCareerSlot('slot_1', { dbName })).toBeNull();
    expect((await getWorldSnapshots('slot_1', { dbName })).length).toBe(0);
    expect((await getFinancialLedger('slot_1', { dbName })).length).toBe(0);
  });

  it('migrates legacy localStorage["skyline_airline_sim_v3"] cleanly into slot_1 without data loss', async () => {
    const legacyState = makeSampleState('Legacy Wings', 42, 77_777_777);
    const storage = makeMemoryStorage({
      [LEGACY_SAVE_KEY]: JSON.stringify({ state: legacyState, lastId: 999 }),
    });

    const res = await migrateV3LocalStorage({ dbName, storage });
    expect(res.migrated).toBe(true);
    expect(res.slotId).toBe('slot_1');
    // Does not silently delete original key unless requested
    expect(storage.getItem(LEGACY_SAVE_KEY)).not.toBeNull();

    const loaded = await loadCareerSlot<ReturnType<typeof makeSampleState>>('slot_1', { dbName });
    expect(loaded).not.toBeNull();
    expect(loaded!.migratedFromV3).toBe(true);
    expect(loaded!.lastId).toBe(999);
    expect(loaded!.state.airline.name).toBe('Legacy Wings');
    expect(loaded!.state.airline.cash).toBe(77_777_777);
    expect(loaded!.state.clock.day).toBe(42);

    // Second migration does not overwrite occupied slot_1
    const res2 = await migrateV3LocalStorage({ dbName, storage });
    expect(res2.migrated).toBe(false);
    expect(res2.reason).toBe('slot_occupied');
  });

  it('round-trips .skyline.gz export/import (gzip and JSON fallback)', async () => {
    const envelope = { state: makeSampleState('Portable Air', 18, 33_000_000), lastId: 318 };

    const gz = await exportSaveGzip(envelope, { label: 'Career Backup' });
    expect(gz.bytes.byteLength).toBeGreaterThan(20);
    const importedGz = await importSaveGzip<ReturnType<typeof makeSampleState>>(gz.bytes);
    expect(importedGz.label).toBe('Career Backup');
    expect(importedGz.envelope.lastId).toBe(318);
    expect(importedGz.envelope.state.airline.name).toBe('Portable Air');
    expect(importedGz.envelope.state.airline.cash).toBe(33_000_000);
    expect(importedGz.envelope.state.clock.day).toBe(18);

    const jsonFallback = await exportSaveGzip(envelope, { disableCompression: true });
    expect(jsonFallback.compressed).toBe(false);
    expect(jsonFallback.filename).toMatch(/\.skyline\.json$/);
    const importedJson = await importSaveGzip<ReturnType<typeof makeSampleState>>(jsonFallback.bytes);
    expect(importedJson.wasCompressed).toBe(false);
    expect(importedJson.envelope.state.airline.name).toBe('Portable Air');
  });

  it('rejects corrupted import payloads with explicit corruption error', async () => {
    await expect(importSaveGzip(new Uint8Array([1, 2, 3, 4]))).rejects.toMatchObject({
      code: 'corruption',
    });
  });

  it('AutosaveController flushes immediately on demand and emits explicit status events', async () => {
    const statuses: SaveStatusEvent[] = [];
    const controller = new AutosaveController({
      dbName,
      debounceMs: 3000,
      onStatus: (ev) => statuses.push(ev),
    });

    controller.schedule({ state: makeSampleState('Flush Air', 7, 15_000_000), lastId: 107 });
    await controller.flush();
    controller.dispose();

    expect(statuses.some((s) => s.phase === 'saving')).toBe(true);
    expect(statuses.some((s) => s.phase === 'saved')).toBe(true);
    const saved = await loadCareerSlot<ReturnType<typeof makeSampleState>>('autosave', { dbName });
    expect(saved?.state.airline.name).toBe('Flush Air');
  });
});
