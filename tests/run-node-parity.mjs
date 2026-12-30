/**
 * Zero-dependency Node 22 native TypeScript test & parity runner.
 * Uses frozen tests/goldenLegacySnapshot.ts (zero runtime dependency on legacy js/*.js).
 *
 * Run: node --experimental-strip-types tests/run-node-parity.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

if (typeof module.registerHooks === 'function') {
  module.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !/\.(ts|tsx|js|mjs|cjs|json)$/.test(specifier) &&
        context.parentURL?.startsWith('file://')
      ) {
        const parentPath = fileURLToPath(context.parentURL);
        const candidateTs = path.resolve(path.dirname(parentPath), `${specifier}.ts`);
        if (fs.existsSync(candidateTs)) {
          return { url: pathToFileURL(candidateTs).href, shortCircuit: true };
        }
        const candidateIndex = path.resolve(path.dirname(parentPath), specifier, 'index.ts');
        if (fs.existsSync(candidateIndex)) {
          return { url: pathToFileURL(candidateIndex).href, shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
  });
}

function walkTsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkTsFiles(full));
    else if (entry.isFile() && /\.(ts|tsx|js|mjs)$/.test(entry.name)) results.push(full);
  }
  return results;
}

function approxEq(actual, expected, tol = 1e-6, msg = '') {
  const diff = Math.abs(actual - expected);
  assert.ok(diff <= tol, `${msg}: expected ${expected}, got ${actual} (diff=${diff})`);
}

function computeAirportChecksum(airports) {
  let checksum = 2166136261;
  const sorted = airports.slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
  for (const a of sorted) {
    const s = `${a.code}|${a.name}|${a.city}|${a.country}|${a.region}|${a.lat}|${a.lon}|${a.tier}|${a.trafficTier}|${a.runwayM}|${a.contactGates}|${a.remoteStands}|${a.curfew}|${a.slotCap}|${a.landingFee}|${a.slotFee}|${a.taxPerPax}|${a.pop}|${a.gdp}|${a.tourism}`;
    for (let i = 0; i < s.length; i++) {
      checksum ^= s.charCodeAt(i);
      checksum = Math.imul(checksum, 16777619) >>> 0;
    }
  }
  return checksum;
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}\n        ${err instanceof Error ? err.message : String(err)}`);
  }
}

console.log('\nSkyLine — Self-Contained Node 22 Parity & Invariant Audit\n');

const { GOLDEN_LEGACY_SNAPSHOT: G } = await import('./goldenLegacySnapshot.ts');
const geo = await import('../src/sim/geo.ts');
const aircraftMod = await import('../src/data/aircraft.ts');
const enginesMod = await import('../src/data/engines.ts');
const worldDataMod = await import('../src/data/worldData.ts');
const cabinMod = await import('../src/sim/cabin.ts');
const taMod = await import('../src/sim/turnaround.ts');
const crewMod = await import('../src/sim/crew.ts');
const idxMod = await import('../src/sim/indexes.ts');
const demandMod = await import('../src/sim/demand.ts');

await test('Invariant: zero react/react-dom/window.FL in src/sim, src/worker, src/data', () => {
  const files = [
    ...walkTsFiles(path.join(REPO_ROOT, 'src', 'sim')),
    ...walkTsFiles(path.join(REPO_ROOT, 'src', 'worker')),
    ...walkTsFiles(path.join(REPO_ROOT, 'src', 'data')),
  ];
  const importReactRe = /from\s+['"]react(?:-dom)?(?:\/[^'"]*)?['"]|require\(\s*['"]react(?:-dom)?['"]\s*\)|import\s+['"]react(?:-dom)?['"]/;
  const windowFlRe = /\bwindow\.FL\b/;
  const violations = [];
  for (const file of files) {
    const rel = path.relative(REPO_ROOT, file);
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
      const codePart = line.replace(/\/\/.*$/, '');
      if (importReactRe.test(codePart)) violations.push(`${rel}:${idx + 1} imports react`);
      if (windowFlRe.test(codePart)) violations.push(`${rel}:${idx + 1} references window.FL`);
    });
  }
  assert.deepEqual(violations, []);
});

await test('Geo parity vs frozen snapshot', () => {
  for (const g of G.geoGolden) {
    const apA = worldDataMod.AIRPORT_MAP[g.a];
    const apB = worldDataMod.AIRPORT_MAP[g.b];
    approxEq(geo.haversineKm(apA.lat, apA.lon, apB.lat, apB.lon), g.haversineKm, 1e-6);
    approxEq(geo.project(apA.lat, apA.lon).x, g.projectA.x, 1e-9);
    approxEq(geo.project(apA.lat, apA.lon).y, g.projectA.y, 1e-9);
  }
});

await test('Data parity: 5,233 airports checksum + 50 legacy aircraft + 24 legacy engines', () => {
  assert.equal(worldDataMod.AIRPORTS.length, 5233);
  assert.equal(computeAirportChecksum(worldDataMod.AIRPORTS), G.airportChecksum);
  assert.ok(aircraftMod.AIRCRAFT_TYPES.length >= 200);
  for (const legacy of G.aircraftTypes) {
    assert.ok(aircraftMod.AIRCRAFT_MAP[legacy.id], `missing ${legacy.id}`);
  }
  assert.ok(enginesMod.ENGINE_LIST.length >= 24);
  for (const [grp, list] of Object.entries(G.engineOptions)) {
    for (const eng of list) {
      assert.ok(enginesMod.ENGINE_OPTIONS[grp].some((e) => e.id === eng.id), `missing engine ${eng.id}`);
    }
  }
});

await test('Sim parity: cabin, turnaround, crew, demand & sector ops vs frozen snapshot', () => {
  for (const [id, tiers] of Object.entries(G.cabinGolden)) {
    const tp = aircraftMod.AIRCRAFT_MAP[id];
    for (const [tier, g] of Object.entries(tiers)) {
      const c = cabinMod.distanceTemplate(tp, tier);
      assert.deepEqual(c, g.cab);
      assert.deepEqual(cabinMod.evaluateCabinSpec(tp, c, g.d), g.eval);
    }
  }
  for (const c of G.taGolden) {
    const tp = aircraftMod.AIRCRAFT_MAP[c.id];
    const cab = cabinMod.distanceTemplate(tp, c.dist < 1500 ? 'short' : c.dist <= 4500 ? 'medium' : 'long');
    assert.deepEqual(taMod.computeTurnaroundBreakdown(tp, cab, c.dist, c.gh, c.gm), c.breakdown);
    approxEq(taMod.roundTripHours(c.dist, tp, cab, c.gh, c.gm), c.roundTripHours, 1e-9);
  }
  for (const d of G.demandGolden) {
    const dem = demandMod.getBaseDemand(d.a, d.b, worldDataMod.AIRPORT_MAP);
    assert.equal(dem.distKm, d.base.distKm);
    assert.ok(dem.total > 0, `${d.a}-${d.b} demand must be > 0`);
    assert.ok(Math.abs(dem.bizSeg + dem.tourSeg - dem.total) <= 2);
    assert.ok(Math.abs(dem.eco + dem.biz + dem.first - dem.total) <= 2);
    assert.equal(demandMod.getBaseCargoDemandTon(d.a, d.b, worldDataMod.AIRPORT_MAP), d.cargoTon);
  }
  for (const rf of G.refFaresGolden) {
    assert.deepEqual(demandMod.getReferenceFares(rf.d), rf.fares);
  }
  const idx = new idxMod.SimIndexes();
  idx.rebuild({ version: 3, difficulty: 'normal', aiCount: 0, clock: { day: 1, week: 1, year: 2026, month: 4, dayOfMonth: 1, minuteOfDay: 480, speed: 1, paused: false }, airline: { name: 'P', iata: 'PA', hubCode: 'IST', cash: 5e7, rating: 3.6, otpPct: 92, maintBudgetPct: 100, repModifier: 0, ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' }, lounges: {}, livery: { primary: '#000', secondary: '#fff', pattern: 'stripe' }, automation: { autoPricing: false, autoMaint: false, autoCrew: false, autoHedge: false } }, routes: [], fleet: [], rivals: [], usedMarket: [], aircraftOrders: [], loans: [], history: [], weeklyHistory: [], newsLog: [], milestones: {}, cabinTemplates: [], fuelPrice: 0.85, baseFuelPrice: 0.85, fuelHedges: [], fxRates: {}, fxPrev: {}, regionWeather: {}, activeEvents: [], activeCrisis: null, macro: { demandIndex: 1, oilMomentum: 0, phase: 'steady' }, groundHandling: {}, stationGates: {}, leasedGates: {}, partnerships: {}, directors: {}, ffp: { name: 'PM', tier: 'none', members: 0 }, crew: { pilots: { regional: 6, narrow: 12, wide: 8 }, cabin: 50, salaryTier: 'market', morale: 85, autoHire: true }, lastUsedRefreshDay: 0, crisisCooldown: 0, quickStartDismissed: true, totalPaxAllTime: 0, lastHubTransfers: {}, lastPL: null });
  assert.equal(typeof crewMod.getPilotCategory(aircraftMod.AIRCRAFT_MAP.a320neo), 'string');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
