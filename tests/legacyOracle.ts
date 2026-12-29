import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const REPO_ROOT = path.resolve(__dirname, '..');

export interface LegacyFL {
  Geo: {
    LAT_MIN: number;
    LAT_MAX: number;
    project: (lat: number, lon: number) => { x: number; y: number };
    unproject: (x: number, y: number) => { lat: number; lon: number };
    haversineKm: (lat1: number, lon1: number, lat2: number, lon2: number) => number;
    greatCirclePoints: (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
      segments?: number
    ) => Array<Array<{ lat: number; lon: number }>>;
    interpolateGreatCircle: (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
      t: number
    ) => { lat: number; lon: number; bearingRad: number };
    rangeCirclePolygons: (
      lat: number,
      lon: number,
      radiusKm: number,
      steps?: number
    ) => Array<Array<{ lat: number; lon: number }>>;
    solarTerminatorPolygon: (
      dayOfYear: number,
      utcMinutes: number
    ) => Array<{ lat: number; lon: number }>;
  };
  AIRPORTS: Array<Record<string, any>>;
  AIRPORT_MAP: Record<string, Record<string, any>>;
  TOP_HUBS: Array<Record<string, any>>;
  METRO_GROUPS: string[][];
  AIRCRAFT_TYPES: Array<Record<string, any>>;
  AIRCRAFT_MAP: Record<string, Record<string, any>>;
  ENGINE_OPTIONS: Record<string, Array<Record<string, any>>>;
  ENGINE_MAP: Record<string, Record<string, any>>;
  RIVALS: Array<Record<string, any>>;
  CRISES: Array<Record<string, any>>;
  LOCAL_EVENTS: Array<Record<string, any>>;
  DIRECTORS: Array<Record<string, any>>;
  FFP_TIERS: Array<Record<string, any>>;
  CURRENCIES: Array<Record<string, any>>;
  MILESTONES: Array<Record<string, any>>;
  WAVES: Array<Record<string, any>>;
  Sim: new () => any;
  SimHelpers: Record<string, (...args: any[]) => any>;
}

let cachedOracle: LegacyFL | null = null;

export function loadLegacyOracle(): LegacyFL {
  if (cachedOracle) return cachedOracle;
  const sandbox: { window: { FL: Record<string, any> } } = {
    window: { FL: {} },
  };
  vm.createContext(sandbox);
  for (const rel of ['js/geo.js', 'js/airportsData.js', 'js/data.js', 'js/sim.js']) {
    const code = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }
  cachedOracle = sandbox.window.FL as LegacyFL;
  return cachedOracle;
}
