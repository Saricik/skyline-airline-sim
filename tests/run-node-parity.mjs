/**
 * Zero-dependency Node 22 native TypeScript test & parity runner.
 * Verifies real runtime parity between src/data/* + src/sim/* and legacy js/*.js
 * plus Section 5.2 hard architectural invariants without needing node_modules.
 *
 * Run: node --experimental-strip-types tests/run-node-parity.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

// Register lightweight ESM hook to resolve extensionless relative .ts imports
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

function loadLegacyOracle() {
  const sandbox = { window: { FL: {} } };
  vm.createContext(sandbox);
  for (const rel of ['js/geo.js', 'js/airportsData.js', 'js/data.js', 'js/sim.js']) {
    const code = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }
  return sandbox.window.FL;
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

function norm(val) {
  return JSON.parse(JSON.stringify(val));
}

let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    failures.push({ name, error: err instanceof Error ? err.message : String(err) });
    console.error(`  FAIL  ${name}\n        ${err instanceof Error ? err.message : String(err)}`);
  }
}

console.log('\nSkyLine Phase 1 — Node 22 Runtime Parity & Invariant Audit\n');

const oracle = loadLegacyOracle();
const H = oracle.SimHelpers;

// 1. Static Architectural Invariants
await test('Invariant: zero react/react-dom/window.FL in src/sim, src/worker, src/data', () => {
  const files = [
    ...walkTsFiles(path.join(REPO_ROOT, 'src', 'sim')),
    ...walkTsFiles(path.join(REPO_ROOT, 'src', 'worker')),
    ...walkTsFiles(path.join(REPO_ROOT, 'src', 'data')),
  ];
  assert.ok(files.length > 0, 'expected source files in src/sim, src/worker, src/data');
  const importReactRe =
    /from\s+['"]react(?:-dom)?(?:\/[^'"]*)?['"]|require\(\s*['"]react(?:-dom)?['"]\s*\)|import\s+['"]react(?:-dom)?['"]/;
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
  assert.deepEqual(violations, [], `Invariant violations:\n${violations.join('\n')}`);
});

await test('Invariant: vite.config.ts subpath safety + worker ES format + index.html viewport-fit', () => {
  const vite = fs.readFileSync(path.join(REPO_ROOT, 'vite.config.ts'), 'utf8');
  assert.ok(
    /base\s*:\s*['"]\.\/['"]/.test(vite) || (/GITHUB_ACTIONS/.test(vite) && /\/skyline-airline-sim\//.test(vite)),
    'vite.config.ts missing subpath-safe base'
  );
  assert.match(vite, /worker\s*:\s*\{[^}]*format\s*:\s*['"]es['"]/s);

  const html = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('viewport-fit=cover'), 'index.html missing viewport-fit=cover');
  assert.ok(html.includes('/src/main.tsx'), 'index.html missing /src/main.tsx');
  assert.ok(!/src=['"]js\/sim\.js['"]/.test(html), 'index.html still loads legacy js/sim.js');
});

await test('Invariant: simEngine.ts removes TOP_HUBS.slice(0, 80) AI expansion lock (if present)', () => {
  const p = path.join(REPO_ROOT, 'src', 'sim', 'simEngine.ts');
  if (!fs.existsSync(p)) {
    throw new Error('src/sim/simEngine.ts not created yet by @sim-worker');
  }
  const codeLines = fs
    .readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .filter((l) => {
      const t = l.trim();
      return !(t.startsWith('//') || t.startsWith('*') || t.startsWith('/*'));
    })
    .map((l) => l.replace(/\/\/.*$/, ''))
    .join('\n');
  assert.ok(!/TOP_HUBS\.slice\(\s*0\s*,\s*80\s*\)/.test(codeLines), 'Found legacy TOP_HUBS.slice(0, 80) AI lock in executable code!');
});

await test('Invariant: workerClient.ts uses URL-based module worker (if present)', () => {
  const p = path.join(REPO_ROOT, 'src', 'worker', 'workerClient.ts');
  if (!fs.existsSync(p)) {
    throw new Error('src/worker/workerClient.ts not created yet by @sim-worker');
  }
  const src = fs.readFileSync(p, 'utf8');
  assert.match(src, /new\s+Worker\(\s*new\s+URL\([^)]+import\.meta\.url\)\s*,\s*\{[^}]*type\s*:\s*['"]module['"]/s);
});

// 2. Geo parity
const geo = await import('../src/sim/geo.ts');

await test('Geo parity: haversineKm, project, unproject, interpolateGreatCircle', () => {
  const pairs = [['IST', 'JFK'], ['IST', 'LHR'], ['NRT', 'LAX'], ['SYD', 'SIN'], ['FRA', 'GRU']];
  for (const [a, b] of pairs) {
    const apA = oracle.AIRPORT_MAP[a];
    const apB = oracle.AIRPORT_MAP[b];
    approxEq(
      geo.haversineKm(apA.lat, apA.lon, apB.lat, apB.lon),
      oracle.Geo.haversineKm(apA.lat, apA.lon, apB.lat, apB.lon),
      1e-6,
      `haversineKm ${a}-${b}`
    );
    const p = geo.project(apA.lat, apA.lon);
    const pl = oracle.Geo.project(apA.lat, apA.lon);
    approxEq(p.x, pl.x, 1e-9, `project.x ${a}`);
    approxEq(p.y, pl.y, 1e-9, `project.y ${a}`);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const ig = geo.interpolateGreatCircle(apA.lat, apA.lon, apB.lat, apB.lon, t);
      const igL = oracle.Geo.interpolateGreatCircle(apA.lat, apA.lon, apB.lat, apB.lon, t);
      approxEq(ig.lat, igL.lat, 1e-6, `ig.lat ${a}-${b} t=${t}`);
      approxEq(ig.lon, igL.lon, 1e-6, `ig.lon ${a}-${b} t=${t}`);
      approxEq(ig.bearingRad, igL.bearingRad, 1e-6, `ig.brg ${a}-${b} t=${t}`);
    }
  }
});

// 3. Data parity
const aircraftMod = await import('../src/data/aircraft.ts');
const enginesMod = await import('../src/data/engines.ts');

await test('Data parity: 50 aircraft verbatim + EIS + familyId + valid compatibleEngines[]', () => {
  assert.equal(aircraftMod.AIRCRAFT_TYPES.length, 50);
  for (const legacy of oracle.AIRCRAFT_TYPES) {
    const ported = aircraftMod.AIRCRAFT_MAP[legacy.id];
    assert.ok(ported, `missing aircraft ${legacy.id}`);
    for (const k of [
      'name', 'manufacturer', 'category', 'maxSeats', 'cabinUnits', 'defaultLavs',
      'rangeKm', 'speedKmh', 'cruiseAltFt', 'fuelBurnPerKm', 'climbFuelL', 'cargoTon',
      'minRunwayM', 'turnaroundMin', 'listPrice', 'monthlyLease', 'wetLeaseWeekly',
      'maintPerFh', 'crewPerFh', 'crewCount',
    ]) {
      assert.equal(ported[k], legacy[k], `aircraft ${legacy.id}.${k} mismatch`);
    }
    assert.ok(typeof ported.familyId === 'string' && ported.familyId.length > 0);
    assert.ok(typeof ported.inProductionFrom === 'number' && ported.inProductionFrom > 1950);
    assert.ok(Array.isArray(ported.compatibleEngines) && ported.compatibleEngines.length > 0);
    for (const engId of ported.compatibleEngines) {
      assert.ok(enginesMod.ENGINE_MAP[engId], `${legacy.id} references unknown engine ${engId}`);
    }
  }
  assert.ok(aircraftMod.AIRCRAFT_MAP.b752.inProductionTo < 2026);
  assert.ok(aircraftMod.AIRCRAFT_MAP.a380.inProductionTo < 2026);
  assert.equal(aircraftMod.AIRCRAFT_MAP.a320neo.inProductionTo, null);
});

await test('Data parity: 24 engines verbatim + cross-gen engine mismatch prevention', () => {
  assert.equal(enginesMod.ENGINE_LIST.length, 24);
  assert.equal(Object.keys(enginesMod.ENGINE_OPTIONS).length, 8);
  for (const [grp, list] of Object.entries(oracle.ENGINE_OPTIONS)) {
    assert.deepEqual(norm(enginesMod.ENGINE_OPTIONS[grp]), norm(list), `engine group ${grp} mismatch`);
  }
  assert.equal(enginesMod.isEngineCompatible('a320', 'cfm_leap1a'), false);
  assert.equal(enginesMod.isEngineCompatible('a320', 'pw1100g'), false);
  assert.equal(enginesMod.isEngineCompatible('a320', 'std_airbus'), true);
  assert.equal(enginesMod.isEngineCompatible('a320neo', 'cfm_leap1a'), true);
  assert.equal(enginesMod.isEngineCompatible('b763', 'ge_ge9x'), false);
  assert.equal(enginesMod.isEngineCompatible('b788', 'ge_ge9x'), false);
  assert.equal(enginesMod.isEngineCompatible('b779', 'ge_ge9x'), true);
  assert.deepEqual(
    enginesMod.getCompatibleEngines('atr72').map((e) => e.id),
    ['pw127m', 'pw127xt', 'pw127_quiet']
  );
});

let worldDataMod = null;
await test('Data parity: 5,233 airports verbatim from js/airportsData.js', async () => {
  worldDataMod = await import('../src/data/worldData.ts');
  assert.equal(worldDataMod.AIRPORTS.length, 5233);
  assert.equal(worldDataMod.TOP_HUBS.length, 220);
  for (const legacy of oracle.AIRPORTS) {
    const p = worldDataMod.AIRPORT_MAP[legacy.code];
    assert.ok(p, `missing airport ${legacy.code}`);
    assert.equal(p.runwayM, legacy.runwayM, `${legacy.code}.runwayM`);
    assert.equal(p.slotCap, legacy.slotCap, `${legacy.code}.slotCap`);
    assert.equal(p.landingFee, legacy.landingFee, `${legacy.code}.landingFee`);
    approxEq(p.lat, legacy.lat, 1e-6, `${legacy.code}.lat`);
    approxEq(p.lon, legacy.lon, 1e-6, `${legacy.code}.lon`);
  }
});

await test('Data parity: carriers.seed.ts lazy seeding (no eager routes on import)', async () => {
  const cs = await import('../src/data/carriers.seed.ts');
  assert.equal(cs.RIVALS.length, 100);
  const unseeded = cs.RIVALS.filter((r) => r.routes.length === 0).length;
  assert.ok(unseeded > 50, `expected >50 unseeded procedural rivals, got ${unseeded}`);
  if (worldDataMod) {
    const seeded = cs.seedRivalNetworks(worldDataMod.AIRPORTS, 30);
    assert.equal(seeded.length, 30);
    assert.ok(seeded.reduce((a, r) => a + r.routes.length, 0) > 400);
    assert.equal(cs.RIVALS.filter((r) => r.routes.length === 0).length, unseeded);
  }
});

// 4. Simulation Math Parity
const cabinMod = await import('../src/sim/cabin.ts');
const taMod = await import('../src/sim/turnaround.ts');
const crewMod = await import('../src/sim/crew.ts');
const idxMod = await import('../src/sim/indexes.ts');
const demandMod = await import('../src/sim/demand.ts');
const telMod = await import('../src/sim/telemetry.ts');

await test('Sim parity: evaluateCabinSpec, distanceTemplate, computeRefitCost & 2-5d refit downtime', () => {
  for (const id of ['atr72', 'a320neo', 'b789', 'a380', 'b777f']) {
    const tp = aircraftMod.AIRCRAFT_MAP[id];
    const ltp = oracle.AIRCRAFT_MAP[id];
    for (const tier of ['short', 'medium', 'long']) {
      const c = cabinMod.distanceTemplate(tp, tier);
      const cl = H.distanceTemplate(ltp, tier);
      assert.deepEqual(norm(c), norm(cl), `distanceTemplate ${id} ${tier}`);
      const d = tier === 'short' ? 900 : tier === 'medium' ? 2500 : 8000;
      assert.deepEqual(norm(cabinMod.evaluateCabinSpec(tp, c, d)), norm(H.evaluateCabinSpec(ltp, cl, d)), `evalCab ${id} ${tier}`);
    }
  }
  const oldCab = cabinMod.normalizeCabin({ eco: 162, biz: 8, first: 0, lavatories: 3, pitch: 'standard', wifi: 'none', ife: 'none', power: 'none', catering: 'bob', baggage: 'basic' }, aircraftMod.AIRCRAFT_MAP.a320neo);
  const newCab = cabinMod.normalizeCabin({ eco: 140, biz: 16, first: 0, lavatories: 4, pitch: 'spacious', wifi: 'highspeed', ife: 'hd', power: 'ac_usb', catering: 'hotmeal', baggage: 'flex' }, aircraftMod.AIRCRAFT_MAP.a320neo);
  assert.equal(cabinMod.computeRefitCost(aircraftMod.AIRCRAFT_MAP.a320neo, oldCab, newCab), H.computeRefitCost(oracle.AIRCRAFT_MAP.a320neo, oldCab, newCab));
  assert.equal(cabinMod.computeRefitGroundedDays(aircraftMod.AIRCRAFT_MAP.a320neo, oldCab, oldCab), 0);
  const dMinor = cabinMod.computeRefitGroundedDays(aircraftMod.AIRCRAFT_MAP.a320neo, oldCab, { ...oldCab, wifi: 'messaging' });
  const dMajor = cabinMod.computeRefitGroundedDays(aircraftMod.AIRCRAFT_MAP.a380, oldCab, newCab);
  assert.ok(dMinor >= 2 && dMinor <= 5, `minor refit days=${dMinor}`);
  assert.ok(dMajor >= 2 && dMajor <= 5, `major refit days=${dMajor}`);
});

await test('Sim parity: computeTurnaroundBreakdown, roundTripHours, areWavesSynced', () => {
  for (const [id, d, gh, gm] of [
    ['atr72', 600, 'standard', 'contact'],
    ['a320neo', 2500, 'standard', 'contact'],
    ['a320neo', 2500, 'self', 'remote'],
    ['b789', 9000, 'economy', 'contact'],
    ['b777f', 5000, 'standard', 'contact'],
  ]) {
    const tp = aircraftMod.AIRCRAFT_MAP[id];
    const ltp = oracle.AIRCRAFT_MAP[id];
    const cab = cabinMod.distanceTemplate(tp, d < 1500 ? 'short' : d <= 4500 ? 'medium' : 'long');
    assert.deepEqual(norm(taMod.computeTurnaroundBreakdown(tp, cab, d, gh, gm)), norm(H.computeTurnaroundBreakdown(ltp, cab, d, gh, gm)));
    approxEq(taMod.roundTripHours(d, tp, cab, gh, gm), H.roundTripHours(d, ltp, cab, gh, gm), 1e-9);
  }
  assert.equal(taMod.areWavesSynced({ morning: true }, { midday: true }), true);
  assert.equal(taMod.areWavesSynced({ morning: true }, { night: true }), false);
});

await test('Sim parity: computeAircraftCrewPlan (EASA FTL) + computeSectorOpsCharges + SimIndexes', () => {
  const airports = oracle.AIRPORT_MAP;
  const state = {
    version: 3, difficulty: 'normal', aiCount: 0,
    clock: { day: 1, week: 1, year: 2026, month: 4, dayOfMonth: 1, minuteOfDay: 480, speed: 1, paused: false },
    airline: { name: 'P', iata: 'PA', hubCode: 'IST', cash: 5e7, rating: 3.6, otpPct: 92, maintBudgetPct: 100, repModifier: 0, ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' }, lounges: {}, livery: { primary: '#000', secondary: '#fff', pattern: 'stripe' }, automation: { autoPricing: false, autoMaint: false, autoCrew: false, autoHedge: false } },
    fuelPrice: 0.85, fuelHedges: [], fxRates: {}, fxPrev: {}, regionWeather: {}, activeEvents: [], activeCrisis: null,
    macro: { demandIndex: 1, oilMomentum: 0, phase: 'steady' },
    groundHandling: {}, stationGates: {}, leasedGates: {}, partnerships: {}, directors: {},
    ffp: { name: 'PM', tier: 'none', members: 0 },
    crew: { pilots: { regional: 6, narrow: 12, wide: 8 }, cabin: 50, salaryTier: 'market', morale: 85, autoHire: true },
    routes: [
      { id: 'r1', from: 'IST', to: 'LHR', distKm: 2487, fares: { eco: 360, biz: 920, first: 1600 } },
      { id: 'r2', from: 'IST', to: 'JFK', distKm: 8026, fares: { eco: 780, biz: 1990, first: 3400 } },
    ],
    fleet: [
      { id: 'ac1', reg: 'TC-1', typeId: 'a320neo', engineId: 'cfm_leap1a', ownership: 'owned', condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true, cabin: cabinMod.distanceTemplate(aircraftMod.AIRCRAFT_MAP.a320neo, 'medium'), assignments: [{ routeId: 'r1', freqPerDay: 2, wave: 'morning' }] },
      { id: 'ac2', reg: 'TC-2', typeId: 'b789', engineId: 'ge_genx', ownership: 'owned', condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true, cabin: cabinMod.distanceTemplate(aircraftMod.AIRCRAFT_MAP.b789, 'long'), assignments: [{ routeId: 'r2', freqPerDay: 1, wave: 'evening' }] },
    ],
    rivals: [], usedMarket: [], aircraftOrders: [], loans: [], history: [], weeklyHistory: [], newsLog: [], milestones: {}, cabinTemplates: [], totalPaxAllTime: 0, lastHubTransfers: {}, lastPL: null,
  };
  const idx = new idxMod.SimIndexes();
  idx.rebuild(state);
  const legacySim = new oracle.Sim();
  legacySim.state = JSON.parse(JSON.stringify(state));
  legacySim.rebuildRivalIndex();

  for (const ac of state.fleet) {
    assert.deepEqual(
      norm(crewMod.computeAircraftCrewPlan(ac, state, idx, airports, aircraftMod.AIRCRAFT_MAP)),
      norm(H.computeAircraftCrewPlan(ac, legacySim))
    );
  }
  assert.deepEqual(norm(crewMod.getCrewRequirements(state, idx, airports, aircraftMod.AIRCRAFT_MAP)), norm(legacySim.getCrewRequirements()));

  assert.deepEqual(
    norm(taMod.computeSectorOpsCharges(airports.IST, airports.LHR, 2487, aircraftMod.AIRCRAFT_MAP.a320neo, 2, state, idx, airports, 'contact', 'contact')),
    norm(H.computeSectorOpsCharges(airports.IST, airports.LHR, 2487, oracle.AIRCRAFT_MAP.a320neo, 2, legacySim, 'contact', 'contact'))
  );

  // O(1) index equivalence
  assert.equal(idx.getAirportRouteCount('IST'), 2);
  assert.equal(idx.getAirportDepartures('IST'), 3);
  assert.equal(idx.getAirportRouteCount('LHR'), 1);
  assert.equal(idx.getAirportDepartures('LHR'), 2);
});

await test('Sim parity: demand, cargo, refFares, unified logit, multi-hub contention fix', () => {
  const airports = oracle.AIRPORT_MAP;
  for (const [a, b] of [['IST', 'LHR'], ['IST', 'JFK'], ['FRA', 'SIN'], ['IST', 'ESB'], ['LAX', 'SFO']]) {
    assert.deepEqual(norm(demandMod.getBaseDemand(a, b, airports)), norm(H.getBaseDemand(a, b)));
    assert.equal(demandMod.getBaseCargoDemandTon(a, b, airports), H.getBaseCargoDemandTon(a, b));
  }
  for (const d of [350, 1200, 2500, 6000, 12000]) {
    assert.deepEqual(norm(demandMod.getReferenceFares(d)), norm(H.getReferenceFares(d)));
  }

  // Unified logit reacts to rival priceIndex
  const baseIn = {
    fromAp: airports.IST, toAp: airports.LHR, distKm: 2487,
    aircraftType: aircraftMod.AIRCRAFT_MAP.a320neo, engine: enginesMod.ENGINE_MAP.cfm_leap1a,
    cabin: cabinMod.distanceTemplate(aircraftMod.AIRCRAFT_MAP.a320neo, 'medium'),
    freq: 2, fuelPrice: 0.85, macroDemandIndex: 1, rating: 4.0, otpPct: 92,
    eventDemandMult: 1, baseAncPerPax: 12, ancSatDelta: -0.01, gateA: 'contact', gateB: 'contact',
    opsCharges: { atcCost: 2200, feeModA: 1, feeModB: 1, deicingCost: 0, isDeicing: false, remoteComfortDelta: 0.04, badWeatherRemote: false },
    rivals: [{ id: 'r1', name: 'Exp', iata: 'EX', priceIndex: 1.25, quality: 0.85, freq: 2 }],
  };
  const hi = demandMod.evaluateCorridorEconomics(baseIn);
  const lo = demandMod.evaluateCorridorEconomics({ ...baseIn, rivals: [{ id: 'r2', name: 'ULCC', iata: 'UL', priceIndex: 0.72, quality: 0.7, freq: 4 }] });
  assert.ok(lo.breakdown.pax < hi.breakdown.pax, 'logit should yield fewer pax against cheaper higher-freq ULCC');
  assert.ok(hi.pessimistic <= hi.expected && hi.expected <= hi.optimistic);

  // Multi-hub transfer contention fix
  const state = {
    version: 3, difficulty: 'normal', aiCount: 0,
    clock: { day: 1, week: 1, year: 2026, month: 4, dayOfMonth: 1, minuteOfDay: 480, speed: 1, paused: false },
    airline: { name: 'H', iata: 'HA', hubCode: 'IST', cash: 5e7, rating: 4, otpPct: 94, maintBudgetPct: 100, repModifier: 0, ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' }, lounges: {}, livery: { primary: '#000', secondary: '#fff', pattern: 'stripe' }, automation: { autoPricing: false, autoMaint: false, autoCrew: false, autoHedge: false } },
    fuelPrice: 0.85, fuelHedges: [], fxRates: {}, fxPrev: {}, regionWeather: {}, activeEvents: [], activeCrisis: null,
    macro: { demandIndex: 1, oilMomentum: 0, phase: 'steady' },
    groundHandling: {}, stationGates: {}, leasedGates: {}, partnerships: {}, directors: {},
    ffp: { name: 'HM', tier: 'none', members: 0 },
    crew: { pilots: { regional: 0, narrow: 0, wide: 0 }, cabin: 0, salaryTier: 'market', morale: 85, autoHire: true },
    routes: [
      { id: 'r_li', from: 'LHR', to: 'IST', distKm: 2487, fares: { eco: 300, biz: 800, first: 1400 } },
      { id: 'r_is', from: 'IST', to: 'SIN', distKm: 8660, fares: { eco: 700, biz: 1800, first: 3100 } },
      { id: 'r_ld', from: 'LHR', to: 'DXB', distKm: 5470, fares: { eco: 500, biz: 1200, first: 2100 } },
      { id: 'r_ds', from: 'DXB', to: 'SIN', distKm: 5840, fares: { eco: 480, biz: 1150, first: 2000 } },
    ],
    fleet: [], rivals: [], usedMarket: [], aircraftOrders: [], loans: [], history: [], weeklyHistory: [], newsLog: [], milestones: {}, cabinTemplates: [], totalPaxAllTime: 0, lastHubTransfers: {}, lastPL: null,
  };
  const idx = new idxMod.SimIndexes();
  idx.rebuild(state);
  const mk = (r, rem) => ({
    route: r, capEco: 200, capBiz: 20, capFirst: 4, remEco: rem, remBiz: rem > 0 ? 15 : 0, remFirst: rem > 0 ? 2 : 0,
    freq: 2, cargoTonCap: 10, freighterTonCap: 0, cargoTonCarried: 5, cargoRevMax: 10000, isCargoOnly: false,
    waves: { morning: true, midday: true }, avgComfort: 1.05, avgComfortScore: 72, avgBizBonus: 0.1, avgTourBonus: 0.08,
    avgAncPerPax: 10, avgCaterCost: 5, avgCond: 95, directPax: 0, connectPax: 0, bizSegPax: 0, tourSegPax: 0,
    ecoPax: 0, bizPax: 0, firstPax: 0, ecoRev: 0, premRev: 0, cargoRev: 0, ticketRev: 0, ancillaryRev: 0,
    fuelCost: 0, airportCost: 0, atcCost: 0, deicingCost: 0, curfewCost: 0, crewCost: 0, maintCost: 0, amenityCost: 0,
    leaseAlloc: 0, delayCompCost: 0, marketDemTotal: 0, avgDelayMin: 5, otpPct: 94, gateComfortDelta: 0, gateWeight: 0,
  });
  const res = demandMod.solveMultiHubTransfers({
    state, indexes: idx, airports,
    adj: {
      IST: [{ to: 'LHR', routeId: 'r_li' }, { to: 'SIN', routeId: 'r_is' }],
      DXB: [{ to: 'LHR', routeId: 'r_ld' }, { to: 'SIN', routeId: 'r_ds' }],
    },
    legStats: { r_li: mk(state.routes[0], 0), r_is: mk(state.routes[1], 0), r_ld: mk(state.routes[2], 120), r_ds: mk(state.routes[3], 120) },
    rating: 4, baseAncPerPax: 10, ancDelta: 0, partnerTransferBoost: 1, dirPricingMult: 1, areWavesSyncedFn: taMod.areWavesSynced,
  });
  assert.ok(res.uniqueTransferPax > 0, 'DXB should carry transfer pax when IST is full');
  assert.ok((res.hubTransfers.DXB || 0) > 0);
  assert.equal(res.hubTransfers.IST || 0, 0);
});

await test('Telemetry: compileSchedule + Float32Array buffer bounds & zero NaN (incl. NRT-LAX)', () => {
  const airports = oracle.AIRPORT_MAP;
  const state = {
    version: 3, difficulty: 'normal', aiCount: 0,
    clock: { day: 1, week: 1, year: 2026, month: 4, dayOfMonth: 1, minuteOfDay: 500, speed: 1, paused: false },
    airline: { name: 'T', iata: 'TA', hubCode: 'IST', cash: 5e7, rating: 4, otpPct: 92, maintBudgetPct: 100, repModifier: 0, ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' }, lounges: {}, livery: { primary: '#000', secondary: '#fff', pattern: 'stripe' }, automation: { autoPricing: false, autoMaint: false, autoCrew: false, autoHedge: false } },
    fuelPrice: 0.85, fuelHedges: [], fxRates: {}, fxPrev: {}, regionWeather: {}, activeEvents: [], activeCrisis: null,
    macro: { demandIndex: 1, oilMomentum: 0, phase: 'steady' },
    groundHandling: {}, stationGates: {}, leasedGates: {}, partnerships: {}, directors: {},
    ffp: { name: 'TM', tier: 'none', members: 0 },
    crew: { pilots: { regional: 4, narrow: 8, wide: 8 }, cabin: 40, salaryTier: 'market', morale: 85, autoHire: true },
    routes: [
      { id: 'r1', from: 'IST', to: 'LHR', distKm: 2487, fares: { eco: 360, biz: 920, first: 1600 }, lastDayStats: { loadFactor: 78 } },
      { id: 'r2', from: 'NRT', to: 'LAX', distKm: 8750, fares: { eco: 820, biz: 2100, first: 3600 }, lastDayStats: { loadFactor: 82 } },
      { id: 'r3', from: 'IST', to: 'JFK', distKm: 8026, fares: { eco: 780, biz: 1990, first: 3400 }, lastDayStats: { loadFactor: 74 } },
    ],
    fleet: [
      { id: 'ac1', reg: 'TC-1', typeId: 'a320neo', engineId: 'cfm_leap1a', ownership: 'owned', condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true, cabin: cabinMod.distanceTemplate(aircraftMod.AIRCRAFT_MAP.a320neo, 'medium'), assignments: [{ routeId: 'r1', freqPerDay: 2, wave: 'morning' }] },
      { id: 'ac2', reg: 'TC-2', typeId: 'b789', engineId: 'ge_genx', ownership: 'owned', condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true, cabin: cabinMod.distanceTemplate(aircraftMod.AIRCRAFT_MAP.b789, 'long'), assignments: [{ routeId: 'r2', freqPerDay: 0.5, wave: 'evening' }] },
      { id: 'ac3', reg: 'TC-3', typeId: 'b777f', engineId: 'cw_hi', ownership: 'owned', condition: 95, ageYears: 1, flightHours: 0, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, configured: true, cabin: cabinMod.normalizeCabin({}, aircraftMod.AIRCRAFT_MAP.b777f), assignments: [{ routeId: 'r3', freqPerDay: 1, wave: 'midday' }] },
    ],
    rivals: [], usedMarket: [], aircraftOrders: [], loans: [], history: [], weeklyHistory: [], newsLog: [], milestones: {}, cabinTemplates: [], totalPaxAllTime: 0, lastHubTransfers: {}, lastPL: null,
  };
  const idx = new idxMod.SimIndexes();
  idx.rebuild(state);
  const compiled = telMod.compileSchedule(state, idx, airports, aircraftMod.AIRCRAFT_MAP);
  const buf = new Float32Array(compiled.bufferCapacity);
  let samples = 0;
  for (let day = 1; day <= 2; day++) {
    for (let min = 0; min < 1440; min += 15) {
      const count = telMod.sampleActiveFlightsBuffer(compiled, min, buf, day);
      for (let i = 0; i < count; i++) {
        const b = i * telMod.FLIGHT_BUFFER_STRIDE;
        const [lon, lat, brg, p, legIdx, isCargo] = [buf[b], buf[b + 1], buf[b + 2], buf[b + 3], buf[b + 4], buf[b + 5]];
        assert.ok(Number.isFinite(lon) && lon >= -180 && lon <= 180, `bad lon ${lon}`);
        assert.ok(Number.isFinite(lat) && lat >= -90 && lat <= 90, `bad lat ${lat}`);
        assert.ok(Number.isFinite(brg) && brg >= 0 && brg < 360, `bad brg ${brg}`);
        assert.ok(Number.isFinite(p) && p >= 0 && p <= 1, `bad progress ${p}`);
        assert.ok(compiled.legs[legIdx], `bad legIdx ${legIdx}`);
        assert.ok(isCargo === 0 || isCargo === 1, `bad isCargo ${isCargo}`);
        samples += 1;
      }
    }
  }
  assert.ok(samples > 40, `expected >40 sampled flight points, got ${samples}`);
});

await test('SimEngine integration: EIS gating, engine compat, 2-5d refit downtime, cash conservation, previewRoute', async () => {
  const { SimEngine } = await import('../src/sim/simEngine.ts');
  const engine = new SimEngine();
  const state = engine.createNewGame({
    airlineName: 'Audit Air',
    iata: 'AA',
    hubCode: 'IST',
    difficulty: 'normal',
    aiCount: 15,
  });
  state.airline.cash = 500_000_000;

  assert.equal(engine.orderNewAircraft('b752', 1).reason, 'outOfProduction');
  assert.equal(engine.orderNewAircraft('a380', 1).reason, 'outOfProduction');
  assert.equal(engine.orderNewAircraft('a320neo', 1, 'std_airbus').reason, 'incompatibleEngine');

  const validOrder = engine.orderNewAircraft('a320neo', 1, 'cfm_leap1a');
  assert.equal(validOrder.ok, true);
  assert.ok(validOrder.leadDays >= 60, `expected narrowbody leadDays >= 60, got ${validOrder.leadDays}`);
  const wideOrder = engine.orderNewAircraft('a359', 1, 'rr_trent_xwb');
  assert.equal(wideOrder.ok, true);
  assert.ok(wideOrder.leadDays >= 90, `expected widebody leadDays >= 90, got ${wideOrder.leadDays}`);

  const ac = state.fleet[0];
  ac.configured = true;
  const refitRes = engine.updateCabin(
    ac.id,
    { ...ac.cabin, eco: Math.max(10, ac.cabin.eco - 20), pitch: 'spacious', wifi: 'highspeed', ife: 'hd' },
    true
  );
  assert.equal(refitRes.ok, true);
  assert.ok(refitRes.groundedDays >= 2 && refitRes.groundedDays <= 5, `groundedDays=${refitRes.groundedDays}`);
  assert.ok(ac.groundedDays >= 2 && ac.groundedDays <= 5, `ac.groundedDays=${ac.groundedDays}`);

  const openRes = engine.openRoute('IST', 'LHR');
  assert.ok(openRes.ok && openRes.route, `expected route IST-LHR to open: ${JSON.stringify(openRes)}`);
  ac.groundedDays = 0;
  const assignRes = engine.assignAircraft(ac.id, openRes.route.id, 2, 'morning');
  assert.ok(assignRes.ok || assignRes === true, 'expected assignAircraft to succeed');
  for (let d = 0; d < 3; d++) {
    const prevCash = state.airline.cash;
    const dayRes = engine.simulateDay(true);
    assert.ok(dayRes && dayRes.pl, 'expected simulateDay P&L');
    const msReward = dayRes.milestonesUnlocked.reduce((sum, m) => sum + (m.reward || 0), 0);
    const expectedCash = prevCash + dayRes.pl.netProfit + msReward;
    assert.ok(Math.abs(state.airline.cash - expectedCash) <= 1, `day ${d} cash drift: cash=${state.airline.cash} expected=${expectedCash} msReward=${msReward}`);
  }

  const preview = engine.previewRoute('IST', 'FRA');
  assert.ok(preview && preview.estPax.total > 0 && preview.estRev > 0, 'expected valid previewRoute');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exitCode = 1;
}
