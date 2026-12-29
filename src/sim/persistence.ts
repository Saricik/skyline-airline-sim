/**
 * Async IndexedDB multi-slot persistence, legacy v3 localStorage migration,
 * portable .skyline.gz export/import, and debounced autosave controller.
 *
 * Pure TypeScript (zero React/DOM-required imports; works in Web Workers and tests).
 */

export const IDB_NAME = 'skyline_idb';
export const IDB_VERSION = 1;
export const LEGACY_SAVE_KEY = 'skyline_airline_sim_v3';

export const STORE_CAREER_SLOTS = 'career_slots';
export const STORE_WORLD_SNAPSHOTS = 'world_snapshots';
export const STORE_FINANCIAL_LEDGER = 'financial_ledger';

export const CAREER_SLOTS = [
  'autosave',
  'slot_1',
  'slot_2',
  'slot_3',
  'slot_4',
  'slot_5',
] as const;

export type CareerSlotId = (typeof CAREER_SLOTS)[number];

export type PersistenceErrorCode =
  | 'quota_exceeded'
  | 'permission_denied'
  | 'serialization'
  | 'corruption'
  | 'unavailable'
  | 'not_found'
  | 'unknown';

export interface PersistenceError {
  code: PersistenceErrorCode;
  message: string;
  cause?: unknown;
}

export type SavePhase = 'idle' | 'saving' | 'saved' | 'error';

export interface SaveStatusEvent {
  phase: SavePhase;
  slotId: CareerSlotId;
  savedAt?: number;
  byteSize?: number;
  error?: PersistenceError;
}

export interface SaveEnvelope<TState = unknown> {
  state: TState;
  lastId: number;
}

export interface CareerSlotSummary {
  airlineName: string;
  iata: string;
  hubCode: string;
  difficulty: string;
  day: number;
  week: number;
  year: number;
  month: number;
  dayOfMonth: number;
  cash: number;
  routeCount: number;
  fleetCount: number;
  rating: number;
}

export interface CareerSlotMetadata {
  slotId: CareerSlotId;
  label: string;
  savedAt: number;
  version: number;
  lastId: number;
  summary: CareerSlotSummary;
  migratedFromV3?: boolean;
}

export interface CareerSlotRecord<TState = unknown> extends CareerSlotMetadata {
  state: TState;
}

export interface WorldSnapshotRecord<TSnapshot = unknown> {
  id: string;
  slotId: CareerSlotId;
  day: number;
  savedAt: number;
  snapshot: TSnapshot;
}

export interface FinancialLedgerRecord<TEntry = unknown> {
  id: string;
  slotId: CareerSlotId;
  day: number;
  savedAt: number;
  entry: TEntry;
}

export interface ExportFilePayload<TState = unknown> {
  format: 'skyline-save';
  schemaVersion: number;
  exportedAt: number;
  label?: string;
  lastId: number;
  state: TState;
}

export interface MigrationResult {
  migrated: boolean;
  slotId?: CareerSlotId;
  reason?: 'no_legacy_save' | 'slot_occupied' | 'invalid_payload' | 'error';
  error?: PersistenceError;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem?(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface LifecycleTargets {
  document?: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'> | null;
  window?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
}

const DEFAULT_DEBOUNCE_MS = 3000;
const GZIP_MAGIC_0 = 0x1f;
const GZIP_MAGIC_1 = 0x8b;

function classifyError(err: unknown, fallbackMessage: string): PersistenceError {
  if (err && typeof err === 'object') {
    const rec = err as { name?: string; message?: string; code?: string };
    const name = rec.name || '';
    const msg = rec.message || fallbackMessage;
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return { code: 'quota_exceeded', message: msg, cause: err };
    }
    if (name === 'SecurityError' || name === 'NotAllowedError') {
      return { code: 'permission_denied', message: msg, cause: err };
    }
    if (name === 'DataCloneError' || name === 'SyntaxError') {
      return { code: 'serialization', message: msg, cause: err };
    }
    if (
      rec.code === 'quota_exceeded' ||
      rec.code === 'permission_denied' ||
      rec.code === 'serialization' ||
      rec.code === 'corruption' ||
      rec.code === 'unavailable' ||
      rec.code === 'not_found' ||
      rec.code === 'unknown'
    ) {
      return { code: rec.code, message: msg, cause: err };
    }
    return { code: 'unknown', message: msg, cause: err };
  }
  return { code: 'unknown', message: typeof err === 'string' ? err : fallbackMessage, cause: err };
}

function makePersistenceError(code: PersistenceErrorCode, message: string, cause?: unknown): Error & PersistenceError {
  const e = new Error(message) as Error & PersistenceError;
  e.code = code;
  e.cause = cause;
  return e;
}

function buildSummary(state: unknown): CareerSlotSummary {
  const s = (state && typeof state === 'object') ? (state as Record<string, unknown>) : {};
  const airline = (s.airline && typeof s.airline === 'object') ? (s.airline as Record<string, unknown>) : {};
  const clock = (s.clock && typeof s.clock === 'object') ? (s.clock as Record<string, unknown>) : {};
  const routes = Array.isArray(s.routes) ? s.routes : [];
  const fleet = Array.isArray(s.fleet) ? s.fleet : [];

  return {
    airlineName: typeof airline.name === 'string' ? airline.name : 'SkyLine',
    iata: typeof airline.iata === 'string' ? airline.iata : 'SL',
    hubCode: typeof airline.hubCode === 'string' ? airline.hubCode : 'IST',
    difficulty: typeof s.difficulty === 'string' ? s.difficulty : 'normal',
    day: typeof clock.day === 'number' ? clock.day : 1,
    week: typeof clock.week === 'number' ? clock.week : 1,
    year: typeof clock.year === 'number' ? clock.year : 2026,
    month: typeof clock.month === 'number' ? clock.month : 4,
    dayOfMonth: typeof clock.dayOfMonth === 'number' ? clock.dayOfMonth : 1,
    cash: typeof airline.cash === 'number' ? Math.round(airline.cash) : 0,
    routeCount: routes.length,
    fleetCount: fleet.length,
    rating: typeof airline.rating === 'number' ? airline.rating : 3.0,
  };
}

function validateSaveEnvelope(raw: unknown): raw is SaveEnvelope<Record<string, unknown>> {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (!obj.state || typeof obj.state !== 'object') return false;
  const state = obj.state as Record<string, unknown>;
  if (state.version !== 3) return false;
  if (!state.airline || typeof state.airline !== 'object') return false;
  const airline = state.airline as Record<string, unknown>;
  if (typeof airline.hubCode !== 'string' || !airline.hubCode) return false;
  return true;
}

function isIndexedDBAvailable(customFactory?: IDBFactory): boolean {
  if (customFactory) return true;
  return typeof globalThis.indexedDB !== 'undefined' && globalThis.indexedDB !== null;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export function openSkylineDB(factory?: IDBFactory, dbName: string = IDB_NAME): Promise<IDBDatabase> {
  if (!isIndexedDBAvailable(factory)) {
    return Promise.reject(makePersistenceError('unavailable', 'IndexedDB is not available in this environment'));
  }
  const idb = factory || globalThis.indexedDB;
  return new Promise<IDBDatabase>((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = idb.open(dbName, IDB_VERSION);
    } catch (err) {
      reject(classifyError(err, 'Failed to open IndexedDB'));
      return;
    }

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CAREER_SLOTS)) {
        db.createObjectStore(STORE_CAREER_SLOTS, { keyPath: 'slotId' });
      }
      if (!db.objectStoreNames.contains(STORE_WORLD_SNAPSHOTS)) {
        const snapStore = db.createObjectStore(STORE_WORLD_SNAPSHOTS, { keyPath: 'id' });
        snapStore.createIndex('by_slot', 'slotId', { unique: false });
        snapStore.createIndex('by_slot_day', ['slotId', 'day'], { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FINANCIAL_LEDGER)) {
        const ledgerStore = db.createObjectStore(STORE_FINANCIAL_LEDGER, { keyPath: 'id' });
        ledgerStore.createIndex('by_slot', 'slotId', { unique: false });
        ledgerStore.createIndex('by_slot_day', ['slotId', 'day'], { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(classifyError(req.error, 'Failed to open skyline_idb'));
    req.onblocked = () => reject(makePersistenceError('unavailable', 'IndexedDB upgrade blocked by another open tab'));
  });
}

export interface DBOperationOptions {
  db?: IDBDatabase;
  factory?: IDBFactory;
  dbName?: string;
}

async function withDB<T>(opts: DBOperationOptions | undefined, fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  if (opts?.db) {
    return fn(opts.db);
  }
  const db = await openSkylineDB(opts?.factory, opts?.dbName);
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}

export function isCareerSlotId(id: string): id is CareerSlotId {
  return (CAREER_SLOTS as readonly string[]).includes(id);
}

export async function saveCareerSlot<TState = unknown>(
  slotId: CareerSlotId,
  envelope: SaveEnvelope<TState>,
  options?: DBOperationOptions & { label?: string; migratedFromV3?: boolean }
): Promise<{ record: CareerSlotRecord<TState>; byteSize: number }> {
  const sObj = (envelope.state && typeof envelope.state === 'object')
    ? (envelope.state as Record<string, unknown>)
    : {};
  const summary = buildSummary(envelope.state);
  const now = Date.now();
  const label = options?.label ?? (slotId === 'autosave' ? `Autosave (${summary.airlineName})` : summary.airlineName);

  // Clone via structured JSON round-trip to catch serialization issues early and compute exact byte size.
  let serialized: string;
  let clonedState: TState;
  try {
    serialized = JSON.stringify(envelope.state);
    clonedState = JSON.parse(serialized) as TState;
  } catch (err) {
    throw classifyError(err, 'Failed to serialize career state');
  }

  const record: CareerSlotRecord<TState> = {
    slotId,
    label,
    savedAt: now,
    version: typeof sObj.version === 'number' ? sObj.version : 3,
    lastId: envelope.lastId,
    summary,
    state: clonedState,
    ...(options?.migratedFromV3 ? { migratedFromV3: true } : {}),
  };

  await withDB(options, async (db) => {
    const tx = db.transaction(STORE_CAREER_SLOTS, 'readwrite');
    tx.objectStore(STORE_CAREER_SLOTS).put(record);
    try {
      await txDone(tx);
    } catch (err) {
      throw classifyError(err, `Failed to persist slot ${slotId}`);
    }
  });

  const byteSize = new TextEncoder().encode(serialized).byteLength;
  return { record, byteSize };
}

export async function loadCareerSlot<TState = unknown>(
  slotId: CareerSlotId,
  options?: DBOperationOptions
): Promise<CareerSlotRecord<TState> | null> {
  return withDB(options, async (db) => {
    const tx = db.transaction(STORE_CAREER_SLOTS, 'readonly');
    const store = tx.objectStore(STORE_CAREER_SLOTS);
    const res = await requestToPromise(store.get(slotId) as IDBRequest<CareerSlotRecord<TState> | undefined>);
    await txDone(tx);
    return res ?? null;
  });
}

export async function listCareerSlots(options?: DBOperationOptions): Promise<CareerSlotMetadata[]> {
  return withDB(options, async (db) => {
    const tx = db.transaction(STORE_CAREER_SLOTS, 'readonly');
    const store = tx.objectStore(STORE_CAREER_SLOTS);
    const rows = await requestToPromise(store.getAll() as IDBRequest<CareerSlotRecord[]>);
    await txDone(tx);
    return rows
      .map((r): CareerSlotMetadata => ({
        slotId: r.slotId,
        label: r.label,
        savedAt: r.savedAt,
        version: r.version,
        lastId: r.lastId,
        summary: r.summary,
        ...(r.migratedFromV3 ? { migratedFromV3: true } : {}),
      }))
      .sort((a, b) => {
        if (a.slotId === 'autosave') return -1;
        if (b.slotId === 'autosave') return 1;
        return a.slotId.localeCompare(b.slotId);
      });
  });
}

export async function deleteCareerSlot(
  slotId: CareerSlotId,
  options?: DBOperationOptions
): Promise<void> {
  await withDB(options, async (db) => {
    const tx = db.transaction([STORE_CAREER_SLOTS, STORE_WORLD_SNAPSHOTS, STORE_FINANCIAL_LEDGER], 'readwrite');
    tx.objectStore(STORE_CAREER_SLOTS).delete(slotId);

    for (const storeName of [STORE_WORLD_SNAPSHOTS, STORE_FINANCIAL_LEDGER] as const) {
      const idx = tx.objectStore(storeName).index('by_slot');
      const keys = await requestToPromise(idx.getAllKeys(slotId));
      const store = tx.objectStore(storeName);
      for (const k of keys) {
        store.delete(k);
      }
    }
    await txDone(tx);
  });
}

export async function saveWorldSnapshot<TSnapshot = unknown>(
  slotId: CareerSlotId,
  day: number,
  snapshot: TSnapshot,
  options?: DBOperationOptions
): Promise<WorldSnapshotRecord<TSnapshot>> {
  const rec: WorldSnapshotRecord<TSnapshot> = {
    id: `${slotId}:d${day}`,
    slotId,
    day,
    savedAt: Date.now(),
    snapshot,
  };
  await withDB(options, async (db) => {
    const tx = db.transaction(STORE_WORLD_SNAPSHOTS, 'readwrite');
    tx.objectStore(STORE_WORLD_SNAPSHOTS).put(rec);
    await txDone(tx);
  });
  return rec;
}

export async function getWorldSnapshots<TSnapshot = unknown>(
  slotId: CareerSlotId,
  options?: DBOperationOptions
): Promise<WorldSnapshotRecord<TSnapshot>[]> {
  return withDB(options, async (db) => {
    const tx = db.transaction(STORE_WORLD_SNAPSHOTS, 'readonly');
    const idx = tx.objectStore(STORE_WORLD_SNAPSHOTS).index('by_slot');
    const rows = await requestToPromise(idx.getAll(slotId) as IDBRequest<WorldSnapshotRecord<TSnapshot>[]>);
    await txDone(tx);
    return rows.sort((a, b) => a.day - b.day);
  });
}

export async function appendFinancialLedgerEntry<TEntry = unknown>(
  slotId: CareerSlotId,
  day: number,
  entry: TEntry,
  options?: DBOperationOptions
): Promise<FinancialLedgerRecord<TEntry>> {
  const rec: FinancialLedgerRecord<TEntry> = {
    id: `${slotId}:d${day}`,
    slotId,
    day,
    savedAt: Date.now(),
    entry,
  };
  await withDB(options, async (db) => {
    const tx = db.transaction(STORE_FINANCIAL_LEDGER, 'readwrite');
    tx.objectStore(STORE_FINANCIAL_LEDGER).put(rec);
    await txDone(tx);
  });
  return rec;
}

export async function getFinancialLedger<TEntry = unknown>(
  slotId: CareerSlotId,
  options?: DBOperationOptions & { fromDay?: number; toDay?: number }
): Promise<FinancialLedgerRecord<TEntry>[]> {
  return withDB(options, async (db) => {
    const tx = db.transaction(STORE_FINANCIAL_LEDGER, 'readonly');
    const idx = tx.objectStore(STORE_FINANCIAL_LEDGER).index('by_slot');
    const rows = await requestToPromise(idx.getAll(slotId) as IDBRequest<FinancialLedgerRecord<TEntry>[]>);
    await txDone(tx);
    return rows
      .filter((r) => (options?.fromDay === undefined || r.day >= options.fromDay) && (options?.toDay === undefined || r.day <= options.toDay))
      .sort((a, b) => a.day - b.day);
  });
}

/**
 * Automatically migrates legacy `localStorage['skyline_airline_sim_v3']` JSON into
 * IndexedDB `slot_1` without data loss. Does NOT delete the legacy key until the
 * caller explicitly asks (`removeLegacyKey: true`), and never overwrites an existing
 * `slot_1` unless `force: true`.
 */
export async function migrateV3LocalStorage(
  options?: DBOperationOptions & {
    storage?: StorageLike | null;
    targetSlot?: CareerSlotId;
    force?: boolean;
    removeLegacyKey?: boolean;
  }
): Promise<MigrationResult> {
  const storage = options?.storage !== undefined
    ? options.storage
    : (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);

  if (!storage) {
    return { migrated: false, reason: 'no_legacy_save' };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(LEGACY_SAVE_KEY);
  } catch (err) {
    return {
      migrated: false,
      reason: 'error',
      error: classifyError(err, 'Failed to read legacy localStorage'),
    };
  }

  if (!raw) {
    return { migrated: false, reason: 'no_legacy_save' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return {
      migrated: false,
      reason: 'invalid_payload',
      error: {
        code: 'corruption',
        message: 'Legacy v3 save JSON could not be parsed',
        cause: err,
      },
    };
  }

  if (!validateSaveEnvelope(parsed)) {
    return {
      migrated: false,
      reason: 'invalid_payload',
      error: {
        code: 'corruption',
        message: 'Legacy v3 save failed schema validation (expected version 3 with airline.hubCode)',
      },
    };
  }

  const targetSlot: CareerSlotId = options?.targetSlot ?? 'slot_1';

  try {
    if (!options?.force) {
      const existing = await loadCareerSlot(targetSlot, options);
      if (existing) {
        return { migrated: false, slotId: targetSlot, reason: 'slot_occupied' };
      }
    }

    const summary = buildSummary(parsed.state);
    await saveCareerSlot(
      targetSlot,
      {
        state: parsed.state,
        lastId: typeof parsed.lastId === 'number' && Number.isFinite(parsed.lastId) ? parsed.lastId : 100,
      },
      {
        ...options,
        label: `${summary.airlineName} (v3 Migrated)`,
        migratedFromV3: true,
      }
    );

    if (options?.removeLegacyKey && storage.removeItem) {
      storage.removeItem(LEGACY_SAVE_KEY);
    }

    return { migrated: true, slotId: targetSlot };
  } catch (err) {
    return {
      migrated: false,
      slotId: targetSlot,
      reason: 'error',
      error: classifyError(err, 'Failed to migrate v3 save to IndexedDB'),
    };
  }
}

function hasCompressionStream(): boolean {
  return typeof globalThis.CompressionStream === 'function';
}

function hasDecompressionStream(): boolean {
  return typeof globalThis.DecompressionStream === 'function';
}

async function readStreamBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const ch of chunks) {
    out.set(ch, offset);
    offset += ch.byteLength;
  }
  return out;
}

/**
 * Exports a save envelope to `.skyline.gz` bytes using Web CompressionStream('gzip'),
 * with clean UTF-8 JSON fallback when CompressionStream is unavailable.
 */
export async function exportSaveGzip<TState = unknown>(
  envelope: SaveEnvelope<TState>,
  options?: { label?: string; disableCompression?: boolean }
): Promise<{ bytes: Uint8Array; compressed: boolean; filename: string; mimeType: string }> {
  const payload: ExportFilePayload<TState> = {
    format: 'skyline-save',
    schemaVersion: 3,
    exportedAt: Date.now(),
    label: options?.label,
    lastId: envelope.lastId,
    state: envelope.state,
  };

  let jsonBytes: Uint8Array;
  try {
    jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  } catch (err) {
    throw classifyError(err, 'Failed to encode save payload for export');
  }

  const summary = buildSummary(envelope.state);
  const safeName = summary.airlineName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'airline';

  if (!options?.disableCompression && hasCompressionStream()) {
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      const writePromise = writer.write(new Uint8Array(jsonBytes)).then(() => writer.close());
      const readPromise = readStreamBytes(cs.readable);
      const [, bytes] = await Promise.all([writePromise, readPromise]);
      return {
        bytes,
        compressed: true,
        filename: `${safeName}-day${summary.day}.skyline.gz`,
        mimeType: 'application/gzip',
      };
    } catch {
      // Fall through to plain JSON fallback if runtime CompressionStream throws.
    }
  }

  return {
    bytes: jsonBytes,
    compressed: false,
    filename: `${safeName}-day${summary.day}.skyline.json`,
    mimeType: 'application/json',
  };
}

/**
 * Imports a `.skyline.gz` (or JSON fallback) byte buffer back into a validated SaveEnvelope.
 */
export async function importSaveGzip<TState = Record<string, unknown>>(
  input: Uint8Array | ArrayBuffer
): Promise<{ envelope: SaveEnvelope<TState>; label?: string; exportedAt?: number; wasCompressed: boolean }> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteLength < 2) {
    throw makePersistenceError('corruption', 'Save file is empty or truncated');
  }

  const isGzip = bytes[0] === GZIP_MAGIC_0 && bytes[1] === GZIP_MAGIC_1;
  let jsonBytes: Uint8Array;

  if (isGzip) {
    if (!hasDecompressionStream()) {
      throw makePersistenceError(
        'unavailable',
        'Cannot decompress .skyline.gz: DecompressionStream is not supported in this runtime'
      );
    }
    try {
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const writePromise = writer.write(copy).then(() => writer.close());
      const readPromise = readStreamBytes(ds.readable);
      const [, decompressed] = await Promise.all([writePromise, readPromise]);
      jsonBytes = decompressed;
    } catch (err) {
      throw makePersistenceError('corruption', 'Failed to decompress .skyline.gz archive', err);
    }
  } else {
    jsonBytes = bytes;
  }

  let parsed: unknown;
  try {
    const text = new TextDecoder().decode(jsonBytes);
    parsed = JSON.parse(text);
  } catch (err) {
    throw makePersistenceError('corruption', 'Save file contains invalid JSON', err);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw makePersistenceError('corruption', 'Save file payload must be an object');
  }

  const obj = parsed as Record<string, unknown>;
  const candidate: SaveEnvelope<TState> = {
    state: obj.state as TState,
    lastId: typeof obj.lastId === 'number' && Number.isFinite(obj.lastId) ? obj.lastId : 100,
  };

  if (!validateSaveEnvelope(candidate)) {
    throw makePersistenceError('corruption', 'Imported save failed schema validation (expected version 3 game state)');
  }

  return {
    envelope: candidate,
    label: typeof obj.label === 'string' ? obj.label : undefined,
    exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : undefined,
    wasCompressed: isGzip,
  };
}

export interface AutosaveControllerOptions extends DBOperationOptions {
  slotId?: CareerSlotId;
  debounceMs?: number;
  onStatus?: (event: SaveStatusEvent) => void;
  getSnapshot?: () => SaveEnvelope | null;
  recordLedger?: boolean;
}

/**
 * Debounced/throttled async autosave controller:
 * - Writes at most once per `debounceMs` (default 3000ms) wall-clock window during continuous ticks.
 * - Supports immediate `flush()` for `visibilitychange` / `pagehide` / manual save.
 * - Emits explicit `SaveStatusEvent` updates (including errors) — never silently swallows failures.
 */
export class AutosaveController {
  private readonly slotId: CareerSlotId;
  private readonly debounceMs: number;
  private readonly onStatus?: (event: SaveStatusEvent) => void;
  private readonly dbOpts: DBOperationOptions;
  private readonly getSnapshot?: () => SaveEnvelope | null;
  private readonly recordLedger: boolean;

  private pendingEnvelope: SaveEnvelope | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  private lastWriteAt = 0;
  private unbindFns: Array<() => void> = [];
  private disposed = false;

  constructor(options: AutosaveControllerOptions = {}) {
    this.slotId = options.slotId ?? 'autosave';
    this.debounceMs = Math.max(0, options.debounceMs ?? DEFAULT_DEBOUNCE_MS);
    this.onStatus = options.onStatus;
    this.getSnapshot = options.getSnapshot;
    this.recordLedger = options.recordLedger ?? true;
    this.dbOpts = {
      db: options.db,
      factory: options.factory,
      dbName: options.dbName,
    };
  }

  schedule(envelope: SaveEnvelope): void {
    if (this.disposed) return;
    this.pendingEnvelope = envelope;

    if (this.timer !== null) {
      return;
    }

    const elapsed = Date.now() - this.lastWriteAt;
    const waitMs = elapsed >= this.debounceMs ? this.debounceMs : this.debounceMs - elapsed;

    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, waitMs);
  }

  async flush(): Promise<void> {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    if (this.inFlight) {
      await this.inFlight;
    }

    const envelope = this.pendingEnvelope ?? (this.getSnapshot ? this.getSnapshot() : null);
    if (!envelope) return;
    this.pendingEnvelope = null;

    this.emit({ phase: 'saving', slotId: this.slotId });
    this.lastWriteAt = Date.now();

    const run = async (): Promise<void> => {
      try {
        const { record, byteSize } = await saveCareerSlot(this.slotId, envelope, this.dbOpts);

        if (this.recordLedger) {
          const stateObj = (envelope.state && typeof envelope.state === 'object')
            ? (envelope.state as Record<string, unknown>)
            : null;
          const lastPL = stateObj?.lastPL;
          const clock = stateObj?.clock as { day?: number } | undefined;
          const day = typeof clock?.day === 'number' ? clock.day : record.summary.day;
          if (lastPL && typeof lastPL === 'object') {
            await appendFinancialLedgerEntry(this.slotId, day, lastPL, this.dbOpts);
          }
        }

        this.emit({
          phase: 'saved',
          slotId: this.slotId,
          savedAt: record.savedAt,
          byteSize,
        });
      } catch (err) {
        const pErr = classifyError(err, 'Autosave failed');
        this.emit({
          phase: 'error',
          slotId: this.slotId,
          error: pErr,
        });
      }
    };

    this.inFlight = run().finally(() => {
      this.inFlight = null;
    });
    await this.inFlight;

    // If another save was queued while in-flight, schedule it without exceeding the rate limit.
    if (this.pendingEnvelope && this.timer === null && !this.disposed) {
      this.timer = setTimeout(() => {
        this.timer = null;
        void this.flush();
      }, this.debounceMs);
    }
  }

  bindLifecycleEvents(targets?: LifecycleTargets): () => void {
    const doc = targets?.document !== undefined
      ? targets.document
      : (typeof globalThis.document !== 'undefined' ? globalThis.document : null);
    const win = targets?.window !== undefined
      ? targets.window
      : (typeof globalThis.window !== 'undefined' ? globalThis.window : null);

    const onVisChange = () => {
      if (doc && doc.visibilityState === 'hidden') {
        void this.flush();
      }
    };
    const onPageHide = () => {
      void this.flush();
    };

    const cleanups: Array<() => void> = [];
    if (doc) {
      doc.addEventListener('visibilitychange', onVisChange);
      cleanups.push(() => doc.removeEventListener('visibilitychange', onVisChange));
    }
    if (win) {
      win.addEventListener('pagehide', onPageHide);
      cleanups.push(() => win.removeEventListener('pagehide', onPageHide));
    }

    const unbind = () => {
      for (const fn of cleanups) fn();
    };
    this.unbindFns.push(unbind);
    return unbind;
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    for (const fn of this.unbindFns) fn();
    this.unbindFns = [];
  }

  private emit(event: SaveStatusEvent): void {
    if (this.onStatus) {
      this.onStatus(event);
    }
  }
}
