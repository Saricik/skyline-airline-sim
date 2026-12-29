/**
 * Phase 3.6: Zero-backend Open JSON Mod Pack & Scenario Loader.
 * Strict runtime validation (zero eval, zero external deps), catalog overlay applier,
 * shareable Cabin Preset JSON import/export, and IndexedDB persistence (`skyline_mods`).
 * ZERO react, react-dom, or window.FL dependencies.
 */
import type {
  AircraftType,
  Airport,
  CabinConfig,
  EngineOption,
  Lang,
  RivalTemplate,
} from '../data/types';

export const MODS_IDB_NAME = 'skyline_mods';
export const MODS_IDB_VERSION = 1;
export const MODS_STORE_NAME = 'mod_packs';
export const CABIN_PRESET_SCHEMA_VERSION = 1;

export interface ModWorldRules {
  fuelPriceMult?: number;
  demandMult?: number;
  openSkiesSandbox?: boolean;
  startYear?: number;
  startingCashMult?: number;
}

export interface ModManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description?: string;
  schemaVersion: 1;
  enabled?: boolean;
  /** Optional custom or overriding airlines */
  airlines?: Partial<RivalTemplate>[];
  /** Optional custom or overriding aircraft */
  aircraft?: Partial<AircraftType>[];
  /** Optional custom or overriding engines */
  engines?: Partial<EngineOption>[];
  /** Optional custom or overriding airports */
  airports?: Partial<Airport>[];
  /** Optional custom world ruleset overrides */
  worldRules?: ModWorldRules;
  /** Optional localization string overrides */
  i18nOverrides?: Partial<Record<Lang, Record<string, string>>>;
}

export interface ModValidationResult {
  ok: boolean;
  manifest?: ModManifest;
  errors: string[];
}

export interface StoredModRecord {
  id: string;
  manifest: ModManifest;
  enabled: boolean;
  installedAt: number;
  sizeBytes: number;
}

export interface ShareableCabinPreset {
  schemaVersion: 1;
  name: string;
  aircraftTypeId: string;
  cabin: CabinConfig;
  notes?: string;
  exportedAt: string;
}

export interface AppliedModCatalog {
  aircraftTypes: AircraftType[];
  engines: EngineOption[];
  airports: Airport[];
  rivals: RivalTemplate[];
  worldRules: ModWorldRules;
  i18nOverrides: Record<Lang, Record<string, string>>;
  appliedModIds: string[];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isFinitePositive(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/**
 * Strictly validates an untrusted JSON mod pack manifest before allowing storage or application.
 */
export function validateModManifest(raw: unknown): ModValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: ['Mod manifest must be a JSON object.'] };
  }

  if (!isNonEmptyString(raw.id) || !/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(raw.id)) {
    errors.push('Field "id" must be 2–64 alphanumeric characters (dots, dashes, underscores allowed).');
  }
  if (!isNonEmptyString(raw.name) || raw.name.length > 100) {
    errors.push('Field "name" must be a non-empty string (max 100 chars).');
  }
  if (!isNonEmptyString(raw.version) || raw.version.length > 32) {
    errors.push('Field "version" must be a non-empty semver/label string.');
  }
  if (!isNonEmptyString(raw.author) || raw.author.length > 80) {
    errors.push('Field "author" must be a non-empty string.');
  }
  if (raw.schemaVersion !== 1) {
    errors.push('Field "schemaVersion" must equal 1.');
  }
  if (raw.description !== undefined && (typeof raw.description !== 'string' || raw.description.length > 1000)) {
    errors.push('Field "description" must be a string (max 1000 chars).');
  }

  if (raw.airlines !== undefined) {
    if (!Array.isArray(raw.airlines)) {
      errors.push('Field "airlines" must be an array.');
    } else {
      raw.airlines.forEach((a, idx) => {
        if (!isPlainObject(a) || !isNonEmptyString(a.id)) {
          errors.push(`airlines[${idx}] must be an object with a non-empty "id".`);
        } else if (a.priceIndex !== undefined && (typeof a.priceIndex !== 'number' || a.priceIndex < 0.4 || a.priceIndex > 2.5)) {
          errors.push(`airlines[${idx}].priceIndex must be between 0.4 and 2.5.`);
        }
      });
    }
  }

  if (raw.aircraft !== undefined) {
    if (!Array.isArray(raw.aircraft)) {
      errors.push('Field "aircraft" must be an array.');
    } else {
      raw.aircraft.forEach((a, idx) => {
        if (!isPlainObject(a) || !isNonEmptyString(a.id)) {
          errors.push(`aircraft[${idx}] must be an object with a non-empty "id".`);
        } else {
          if (a.rangeKm !== undefined && !isFinitePositive(a.rangeKm)) {
            errors.push(`aircraft[${idx}].rangeKm must be a positive finite number.`);
          }
          if (a.listPrice !== undefined && !isFinitePositive(a.listPrice)) {
            errors.push(`aircraft[${idx}].listPrice must be a positive finite number.`);
          }
          if (a.minRunwayM !== undefined && (typeof a.minRunwayM !== 'number' || a.minRunwayM < 200 || a.minRunwayM > 6000)) {
            errors.push(`aircraft[${idx}].minRunwayM must be between 200 and 6000.`);
          }
        }
      });
    }
  }

  if (raw.engines !== undefined) {
    if (!Array.isArray(raw.engines)) {
      errors.push('Field "engines" must be an array.');
    } else {
      raw.engines.forEach((e, idx) => {
        if (!isPlainObject(e) || !isNonEmptyString(e.id)) {
          errors.push(`engines[${idx}] must be an object with a non-empty "id".`);
        } else if (e.fuelMult !== undefined && (typeof e.fuelMult !== 'number' || e.fuelMult < 0.1 || e.fuelMult > 3.0)) {
          errors.push(`engines[${idx}].fuelMult must be between 0.1 and 3.0.`);
        }
      });
    }
  }

  if (raw.airports !== undefined) {
    if (!Array.isArray(raw.airports)) {
      errors.push('Field "airports" must be an array.');
    } else {
      raw.airports.forEach((ap, idx) => {
        if (!isPlainObject(ap) || !isNonEmptyString(ap.code) || !/^[A-Z0-9]{3,4}$/i.test(ap.code)) {
          errors.push(`airports[${idx}].code must be a 3–4 char IATA/ICAO code.`);
        } else {
          if (ap.lat !== undefined && (typeof ap.lat !== 'number' || ap.lat < -90 || ap.lat > 90)) {
            errors.push(`airports[${idx}].lat must be between -90 and 90.`);
          }
          if (ap.lon !== undefined && (typeof ap.lon !== 'number' || ap.lon < -180 || ap.lon > 180)) {
            errors.push(`airports[${idx}].lon must be between -180 and 180.`);
          }
        }
      });
    }
  }

  if (raw.worldRules !== undefined) {
    if (!isPlainObject(raw.worldRules)) {
      errors.push('Field "worldRules" must be an object.');
    } else {
      const wr = raw.worldRules;
      if (wr.fuelPriceMult !== undefined && (typeof wr.fuelPriceMult !== 'number' || wr.fuelPriceMult < 0.2 || wr.fuelPriceMult > 5)) {
        errors.push('worldRules.fuelPriceMult must be between 0.2 and 5.');
      }
      if (wr.demandMult !== undefined && (typeof wr.demandMult !== 'number' || wr.demandMult < 0.2 || wr.demandMult > 5)) {
        errors.push('worldRules.demandMult must be between 0.2 and 5.');
      }
      if (wr.startYear !== undefined && (typeof wr.startYear !== 'number' || wr.startYear < 1950 || wr.startYear > 2100)) {
        errors.push('worldRules.startYear must be between 1950 and 2100.');
      }
    }
  }

  if (raw.i18nOverrides !== undefined) {
    if (!isPlainObject(raw.i18nOverrides)) {
      errors.push('Field "i18nOverrides" must be an object.');
    } else {
      for (const langKey of Object.keys(raw.i18nOverrides)) {
        if (langKey !== 'en' && langKey !== 'tr') {
          errors.push(`Unsupported i18nOverrides language "${langKey}" (expected "en" or "tr").`);
        } else if (!isPlainObject(raw.i18nOverrides[langKey])) {
          errors.push(`i18nOverrides.${langKey} must be a string dictionary object.`);
        }
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, manifest: raw as unknown as ModManifest, errors: [] };
}

/**
 * Applies one or more validated ModManifest overlays immutably onto base catalogs.
 * Existing entries with matching IDs/codes are merged; new entries are appended when valid.
 */
export function applyModPackToCatalog(
  base: {
    aircraftTypes: readonly AircraftType[];
    engines: readonly EngineOption[];
    airports: readonly Airport[];
    rivals: readonly RivalTemplate[];
  },
  mods: readonly ModManifest[],
): AppliedModCatalog {
  const acMap = new Map<string, AircraftType>();
  for (const a of base.aircraftTypes) acMap.set(a.id, a);

  const engMap = new Map<string, EngineOption>();
  for (const e of base.engines) engMap.set(e.id, e);

  const apMap = new Map<string, Airport>();
  for (const ap of base.airports) apMap.set(ap.code, ap);

  const rvMap = new Map<string, RivalTemplate>();
  for (const r of base.rivals) rvMap.set(r.id, r);

  const worldRules: ModWorldRules = {};
  const i18nOverrides: Record<Lang, Record<string, string>> = { en: {}, tr: {} };
  const appliedModIds: string[] = [];

  for (const mod of mods) {
    if (mod.enabled === false) continue;
    appliedModIds.push(mod.id);

    if (mod.engines) {
      for (const patch of mod.engines) {
        if (!patch.id) continue;
        const existing = engMap.get(patch.id);
        if (existing) {
          engMap.set(patch.id, { ...existing, ...patch });
        } else if (patch.name && typeof patch.fuelMult === 'number') {
          engMap.set(patch.id, {
            id: patch.id,
            name: patch.name,
            fuelMult: patch.fuelMult,
            maintMult: patch.maintMult ?? 1,
            noisePenalty: patch.noisePenalty ?? 0,
            priceDelta: patch.priceDelta ?? 0,
            thrustMult: patch.thrustMult ?? 1,
            hotHighRating: patch.hotHighRating ?? 1,
          });
        }
      }
    }

    if (mod.aircraft) {
      for (const patch of mod.aircraft) {
        if (!patch.id) continue;
        const existing = acMap.get(patch.id);
        if (existing) {
          acMap.set(patch.id, { ...existing, ...patch });
        } else if (patch.name && patch.manufacturer && patch.category) {
          const fallback = base.aircraftTypes[0];
          acMap.set(patch.id, { ...fallback, ...patch, id: patch.id });
        }
      }
    }

    if (mod.airports) {
      for (const patch of mod.airports) {
        if (!patch.code) continue;
        const code = patch.code.toUpperCase();
        const existing = apMap.get(code);
        if (existing) {
          apMap.set(code, { ...existing, ...patch, code });
        } else if (patch.name && typeof patch.lat === 'number' && typeof apPatchLon(patch) === 'number') {
          const fallback = base.airports[0];
          apMap.set(code, { ...fallback, ...patch, code });
        }
      }
    }

    if (mod.airlines) {
      for (const patch of mod.airlines) {
        if (!patch.id) continue;
        const existing = rvMap.get(patch.id);
        if (existing) {
          rvMap.set(patch.id, { ...existing, ...patch });
        } else if (patch.name && patch.hub) {
          const fallback = base.rivals[0];
          rvMap.set(patch.id, {
            ...fallback,
            ...patch,
            id: patch.id,
            routes: patch.routes ? [...patch.routes] : [],
          });
        }
      }
    }

    if (mod.worldRules) {
      Object.assign(worldRules, mod.worldRules);
    }

    if (mod.i18nOverrides?.en) {
      Object.assign(i18nOverrides.en, mod.i18nOverrides.en);
    }
    if (mod.i18nOverrides?.tr) {
      Object.assign(i18nOverrides.tr, mod.i18nOverrides.tr);
    }
  }

  return {
    aircraftTypes: Array.from(acMap.values()),
    engines: Array.from(engMap.values()),
    airports: Array.from(apMap.values()),
    rivals: Array.from(rvMap.values()),
    worldRules,
    i18nOverrides,
    appliedModIds,
  };
}

function apPatchLon(patch: Partial<Airport>): number | undefined {
  return patch.lon;
}

/**
 * Exports a shareable Cabin Preset as a formatted JSON string.
 */
export function exportCabinPresetJson(
  name: string,
  aircraftTypeId: string,
  cabin: CabinConfig,
  notes?: string,
): string {
  const payload: ShareableCabinPreset = {
    schemaVersion: CABIN_PRESET_SCHEMA_VERSION,
    name: name.trim() || `${aircraftTypeId.toUpperCase()} Preset`,
    aircraftTypeId,
    cabin: {
      ...(cabin.first !== undefined ? { first: cabin.first } : {}),
      ...(cabin.biz !== undefined ? { biz: cabin.biz } : {}),
      ...(cabin.premEco !== undefined ? { premEco: cabin.premEco } : {}),
      ...(cabin.euroBiz !== undefined ? { euroBiz: cabin.euroBiz } : {}),
      ...(cabin.eco !== undefined ? { eco: cabin.eco } : {}),
      ...(cabin.lavatories !== undefined ? { lavatories: cabin.lavatories } : {}),
    },
    ...(notes ? { notes } : {}),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Parses and validates an imported Cabin Preset JSON string.
 */
export function importCabinPresetJson(rawJson: string): {
  ok: boolean;
  preset?: ShareableCabinPreset;
  errors: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return { ok: false, errors: [`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`] };
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, errors: ['Cabin preset must be a JSON object.'] };
  }
  const errors: string[] = [];
  if (parsed.schemaVersion !== CABIN_PRESET_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion (expected ${CABIN_PRESET_SCHEMA_VERSION}).`);
  }
  if (!isNonEmptyString(parsed.name)) errors.push('Field "name" is required.');
  if (!isNonEmptyString(parsed.aircraftTypeId)) errors.push('Field "aircraftTypeId" is required.');
  if (!isPlainObject(parsed.cabin)) {
    errors.push('Field "cabin" must be an object.');
  } else {
    for (const k of ['first', 'biz', 'premEco', 'eco', 'lavatories']) {
      const v = parsed.cabin[k];
      if (v !== undefined && (typeof v !== 'number' || !Number.isFinite(v) || v < 0)) {
        errors.push(`cabin.${k} must be a non-negative number.`);
      }
    }
    if (
      parsed.cabin.euroBiz !== undefined &&
      typeof parsed.cabin.euroBiz !== 'boolean' &&
      (typeof parsed.cabin.euroBiz !== 'number' || !Number.isFinite(parsed.cabin.euroBiz) || parsed.cabin.euroBiz < 0)
    ) {
      errors.push('cabin.euroBiz must be a boolean or non-negative number.');
    }
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, preset: parsed as unknown as ShareableCabinPreset, errors: [] };
}

// ==================== INDEXEDDB PERSISTENCE (`skyline_mods`) ====================

function ensureIndexedDB(): IDBFactory {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is unavailable in this environment.');
  }
  return indexedDB;
}

export function openModsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let factory: IDBFactory;
    try {
      factory = ensureIndexedDB();
    } catch (err) {
      reject(err);
      return;
    }
    const req = factory.open(MODS_IDB_NAME, MODS_IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MODS_STORE_NAME)) {
        db.createObjectStore(MODS_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open skyline_mods IndexedDB.'));
  });
}

export async function saveModPack(rawManifest: unknown, enabled = true): Promise<StoredModRecord> {
  const checked = validateModManifest(rawManifest);
  if (!checked.ok || !checked.manifest) {
    throw new Error(`Invalid mod pack: ${checked.errors.join(' ')}`);
  }
  const jsonText = JSON.stringify(checked.manifest);
  const record: StoredModRecord = {
    id: checked.manifest.id,
    manifest: { ...checked.manifest, enabled },
    enabled,
    installedAt: Date.now(),
    sizeBytes: new TextEncoder().encode(jsonText).byteLength,
  };
  const db = await openModsDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MODS_STORE_NAME, 'readwrite');
      tx.objectStore(MODS_STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save mod pack.'));
    });
  } finally {
    db.close();
  }
  return record;
}

export async function listModPacks(): Promise<StoredModRecord[]> {
  const db = await openModsDB();
  try {
    return await new Promise<StoredModRecord[]>((resolve, reject) => {
      const tx = db.transaction(MODS_STORE_NAME, 'readonly');
      const req = tx.objectStore(MODS_STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredModRecord[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('Failed to list mod packs.'));
    });
  } finally {
    db.close();
  }
}

export async function setModPackEnabled(id: string, enabled: boolean): Promise<void> {
  const db = await openModsDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MODS_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MODS_STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredModRecord | undefined;
        if (!rec) {
          reject(new Error(`Mod pack "${id}" not found.`));
          return;
        }
        rec.enabled = enabled;
        rec.manifest = { ...rec.manifest, enabled };
        store.put(rec);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to update mod pack.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteModPack(id: string): Promise<void> {
  const db = await openModsDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MODS_STORE_NAME, 'readwrite');
      tx.objectStore(MODS_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete mod pack.'));
    });
  } finally {
    db.close();
  }
}
