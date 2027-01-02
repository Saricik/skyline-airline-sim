import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AIRLINE_LOGOS, renderAirlineLogoSvgString } from '../src/art/airlineLogos';
import { AIRCRAFT_MAP, AIRCRAFT_TYPES } from '../src/data/aircraft';
import { AIRPORT_MAP, CRISES } from '../src/data/worldData';
import {
  createDefaultCrisisPolicies,
  formatCrisisPolicySummary,
  getCrisisPolicyChoice,
} from '../src/sim/crisisPolicy';
import {
  CURFEW_AIRPORTS,
  evaluateNightCurfew,
  getAircraftNoiseClass,
  getSeasonalProfileMultiplier,
} from '../src/sim/curfew';
import { SimEngine } from '../src/sim/simEngine';
import {
  createSlotPortfolio,
  getHourlySlotAvailability,
  reclaimUnusedSlots8020,
} from '../src/sim/slots';
import {
  computeStationInvestmentBenefits,
  createDefaultStationInvestment,
  getStationInvestmentQuote,
} from '../src/sim/stationInvestments';
import {
  SUBSIDIARY_ARCHETYPE_SPECS,
  type SubsidiaryArchetype,
  addSubsidiaryRoute,
  tickSubsidiaryAI,
} from '../src/sim/subsidiaries';
import { computeGateAssignmentOutcome } from '../src/sim/turnaround';
import { BUSINESS_MODEL_SPECS, type AirlineBusinessModel } from '../src/sim/types';

const REPO_ROOT = path.resolve(__dirname, '..');

function walkSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkSourceFiles(full));
    else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('Phase 5 Living World Expansion', () => {
  describe('1. Airline Business Models & Neutral Default Airline', () => {
    it('defines distinct economics, cabins, and starter aircraft across all 4 models', () => {
      const models: AirlineBusinessModel[] = ['full_service', 'ulcc', 'regional', 'cargo'];
      const shortRunwayHub = Object.values(AIRPORT_MAP).find(
        (ap) => ap.runwayM >= 1200 && ap.runwayM < 1600
      );
      expect(shortRunwayHub, 'Need a <1600m runway airport in worldData').toBeDefined();

      // Default airline name is neutral (NO "Anadolu Air")
      const defEngine = new SimEngine();
      const defState = defEngine.createNewGame({ hubCode: 'LHR', difficulty: 'normal' });
      expect(defState.airline.name).not.toMatch(/Anadolu Air/i);
      expect(defState.airline.name).toBe('SkyLine Airways');
      expect(defState.airline.iata).toBe('SL');

      // Check distinct modifiers
      expect(BUSINESS_MODEL_SPECS.ulcc.caskMult).toBeLessThan(BUSINESS_MODEL_SPECS.full_service.caskMult);
      expect(BUSINESS_MODEL_SPECS.ulcc.turnaroundMult).toBeLessThan(BUSINESS_MODEL_SPECS.full_service.turnaroundMult);
      expect(BUSINESS_MODEL_SPECS.full_service.premDemandMult).toBeGreaterThan(BUSINESS_MODEL_SPECS.ulcc.premDemandMult);
      expect(BUSINESS_MODEL_SPECS.full_service.brandCeiling).toBeGreaterThan(BUSINESS_MODEL_SPECS.ulcc.brandCeiling);
      expect(BUSINESS_MODEL_SPECS.regional.psoBonusMult).toBeGreaterThan(1.0);
      expect(BUSINESS_MODEL_SPECS.regional.regionalFeeMult).toBeLessThan(1.0);
      expect(BUSINESS_MODEL_SPECS.cargo.cargoYieldMult).toBeGreaterThan(1.1);

      const seenModels = new Set<AirlineBusinessModel>();
      for (const bm of models) {
        seenModels.add(bm);
        const engine = new SimEngine();
        const st = engine.createNewGame({
          name: `Test ${bm}`,
          iata: 'TS',
          hubCode: 'IST',
          difficulty: 'normal',
          businessModel: bm,
          logoId: 'falcon',
        });
        expect(st.airline.businessModel).toBe(bm);
        expect(st.airline.logoId).toBe('falcon');
        expect(st.fleet.length).toBeGreaterThan(0);

        const starter = st.fleet[0];
        if (bm === 'full_service') {
          expect(starter.typeId).toBe('a320neo');
          expect(starter.cabin.biz).toBeGreaterThan(0);
        } else if (bm === 'ulcc') {
          expect(starter.typeId).toBe('a320neo');
          expect(starter.cabin.eco).toBeGreaterThanOrEqual(180);
          expect(st.stationGates?.IST).toBe('remote');
        } else if (bm === 'regional') {
          expect(['a220_100', 'atr72']).toContain(starter.typeId);
        } else if (bm === 'cargo') {
          const tp = AIRCRAFT_MAP[starter.typeId];
          expect(tp?.isFreighter).toBe(true);
        }
      }
      expect(seenModels.size).toBe(4);

      // Short runway starter fallback for regional & cargo
      const regShort = new SimEngine().createNewGame({
        hubCode: shortRunwayHub!.code,
        difficulty: 'normal',
        businessModel: 'regional',
      });
      const cargoShort = new SimEngine().createNewGame({
        hubCode: shortRunwayHub!.code,
        difficulty: 'normal',
        businessModel: 'cargo',
      });
      expect(regShort.fleet[0].typeId).toBe('atr72');
      expect(cargoShort.fleet[0].typeId).toBe('atr72f');
    });
  });

  describe('2. Player-Directed, AI-Operated Subsidiary AOCs', () => {
    it('creates all 5 archetypes, lets player add routes, and autonomously leases fleet, assigns freqs, profits & feeds hub', () => {
      const archetypes: SubsidiaryArchetype[] = [
        'ulcc',
        'premium',
        'regional_feeder',
        'leisure_charter',
        'cargo_express',
      ];
      const engine = new SimEngine();
      const state = engine.createNewGame({
        name: 'Parent Global',
        iata: 'PG',
        hubCode: 'IST',
        difficulty: 'easy',
      });
      state.airline.cash = 250_000_000;

      for (let i = 0; i < archetypes.length; i++) {
        const arch = archetypes[i];
        expect(SUBSIDIARY_ARCHETYPE_SPECS[arch]).toBeDefined();
        const created = engine.createSubsidiary({
          name: `Sub ${arch}`,
          iata: ['SU', 'SP', 'SR', 'SL', 'SC'][i],
          hubCode: 'IST',
          archetype: arch,
          logoId: AIRLINE_LOGOS[i].id,
          capitalUsd: 25_000_000,
        });
        expect(created.ok, `createSubsidiary(${arch}) should succeed`).toBe(true);
        const sub = created.subsidiary!;
        expect(sub.archetype).toBe(arch);
        expect(sub.logoId).toBe(AIRLINE_LOGOS[i].id);
        expect(sub.capitalUsd).toBeGreaterThanOrEqual(25_000_000);
        expect(sub.autonomy.autoFleet).toBe(true);

        const targetDest = arch === 'regional_feeder' ? 'ESB' : arch === 'cargo_express' ? 'FRA' : 'LHR';
        const added = addSubsidiaryRoute(sub, 'IST', targetDest, AIRPORT_MAP as any);
        expect(added.ok, `addSubsidiaryRoute(${arch}) should succeed`).toBe(true);
        expect(sub.routes.length).toBe(1);

        // Simulate 14 days so AI autonomously acquires aircraft, optimizes frequency, runs revenue/cost, and pays dividends
        let totalFeeder = 0;
        let totalRev = 0;
        for (let day = 1; day <= 14; day++) {
          const res = tickSubsidiaryAI(sub, AIRPORT_MAP as any, AIRCRAFT_TYPES as any, day, 1.08, 2026);
          totalRev += res.dailyRev;
          totalFeeder += res.dailyHubFeederPax;
        }
        expect(sub.fleet.length, `${arch} AI must acquire/lease at least 1 aircraft`).toBeGreaterThan(0);
        expect(sub.routes[0].dailyFreq).toBeGreaterThanOrEqual(1);
        expect(totalRev).toBeGreaterThan(0);
        if (arch === 'cargo_express') {
          const firstTp = AIRCRAFT_MAP[sub.fleet[0].typeId];
          expect(firstTp?.isFreighter).toBe(true);
        } else {
          expect(totalFeeder, `${arch} should generate parent hub feeder pax`).toBeGreaterThan(0);
        }
      }
    });
  });

  describe('3. Realistic Slot Scarcity, 80/20 Reclamation, Contact/Remote Gates & Station Investments', () => {
    it('enforces Level-3 peak scarcity & secondary market premium vs. off-peak/Level-1', () => {
      const lhr = AIRPORT_MAP.LHR;
      const stn = AIRPORT_MAP.STN;
      expect(lhr).toBeDefined();
      expect(stn).toBeDefined();

      const lhrPeak = getHourlySlotAvailability(lhr as any, 8, 0, 0);
      const lhrNight = getHourlySlotAvailability(lhr as any, 2, 0, 0);
      const stnPeak = getHourlySlotAvailability(stn as any, 8, 0, 0);

      expect(lhrPeak.isPeakHour).toBe(true);
      expect(lhrPeak.freePoolRemaining).toBeLessThanOrEqual(2);
      expect(lhrPeak.secondaryPriceUsd).toBeGreaterThanOrEqual(350_000);
      expect(lhrPeak.secondaryPriceUsd).toBeLessThanOrEqual(2_400_000);
      expect(lhrPeak.secondaryPriceUsd).toBeGreaterThan(lhrNight.secondaryPriceUsd);
      expect(lhrPeak.secondaryPriceUsd).toBeGreaterThan(stnPeak.secondaryPriceUsd);
      expect(lhrNight.isPeakHour).toBe(false);
      expect(stnPeak.freePoolRemaining).toBeGreaterThan(lhrPeak.freePoolRemaining);

      // Engine leaseSlots respects exhausted pool & supports secondary market purchase
      const engine = new SimEngine();
      const state = engine.createNewGame({ hubCode: 'LHR', difficulty: 'easy' });
      state.airline.cash = 100_000_000;
      const incHourly = engine.ecosystem?.airportIndex.get('LHR')?.hourlyDepartures[8] ?? 0;
      const ownedAt8 = state.slotPortfolios?.LHR?.ownedHourly[8] ?? 0;
      const avail = getHourlySlotAvailability(lhr as any, 8, incHourly, ownedAt8);
      expect(avail.freePoolRemaining).toBeLessThanOrEqual(2);
      if (avail.freePoolRemaining > 0) {
        const drain = engine.leaseSlots('LHR', 8, avail.freePoolRemaining, false);
        expect(drain.ok).toBe(true);
      }
      const blocked = engine.leaseSlots('LHR', 8, 1, false);
      expect(blocked.ok).toBe(false);
      expect(blocked.reason).toBe('slotPoolExhausted');
      expect((blocked.secondaryPriceUsd || 0)).toBeGreaterThanOrEqual(350_000);

      const secBuy = engine.leaseSlots('LHR', 8, 1, true);
      expect(secBuy.ok).toBe(true);
      expect(secBuy.usedSecondaryMarket).toBe(true);
    });

    it('reclaims unused Level-3 slots after 4 consecutive weeks below 80% utilization', () => {
      const lhr = AIRPORT_MAP.LHR as any;
      let portfolio = createSlotPortfolio(lhr);
      portfolio.slotLevel = 3;
      portfolio.ownedHourly[8] = 4;
      portfolio.usedHourly[8] = 0;

      for (let wk = 1; wk <= 3; wk++) {
        const r = reclaimUnusedSlots8020(portfolio, wk);
        portfolio = r.portfolio;
        expect(r.reclaimedTotal).toBe(0);
        expect(r.warningHours).toContain(8);
      }
      const wk4 = reclaimUnusedSlots8020(portfolio, 4);
      expect(wk4.reclaimedTotal).toBeGreaterThan(0);
      expect(wk4.portfolio.ownedHourly[8]).toBeLessThan(4);
    });

    it('bumps flights to Remote Stand when contact gate occupancy exceeds 90%', () => {
      const lhr = AIRPORT_MAP.LHR as any;
      const lowTraffic = computeGateAssignmentOutcome(lhr, 13, 2, 0, false, 'clear');
      expect(lowTraffic.gateType).toBe('contact');
      expect(lowTraffic.turnDeltaMin).toBe(0);

      const highTraffic = computeGateAssignmentOutcome(lhr, 8, lhr.contactGates * 2, 0, false, 'rain');
      expect(highTraffic.contactOccupancyPct).toBeGreaterThan(90);
      expect(highTraffic.gateType).toBe('remote');
      expect(highTraffic.turnDeltaMin).toBeGreaterThan(0);
      expect(highTraffic.satisfactionDelta).toBeLessThan(0);
      expect(highTraffic.feeDeltaUsd).toBeLessThan(0);
      expect(highTraffic.weatherDelayAdd).toBeGreaterThan(0);

      // Dedicated gate protects contact stand assignment
      const protectedGate = computeGateAssignmentOutcome(lhr, 8, lhr.contactGates * 2, 2, false, 'clear');
      expect(protectedGate.gateType).toBe('contact');

      // ULCC preferRemoteStand intentionally saves gate fees
      const ulccRemote = computeGateAssignmentOutcome(lhr, 13, 2, 0, true, 'clear');
      expect(ulccRemote.gateType).toBe('remote');
      expect(ulccRemote.feeDeltaUsd).toBeLessThan(0);
    });

    it('applies real handling, turnaround, weather, cargo & gate benefits from Station Investments', () => {
      const ist = AIRPORT_MAP.IST as any;
      const base = createDefaultStationInvestment('IST');
      const baseBenefits = computeStationInvestmentBenefits(base);
      expect(baseBenefits.handlingCostMult).toBe(1);
      expect(baseBenefits.turnaroundDeltaMin).toBe(0);

      const engine = new SimEngine();
      const state = engine.createNewGame({ hubCode: 'IST', difficulty: 'easy' });
      state.airline.cash = 100_000_000;

      for (const kind of ['checkIn', 'gse', 'cargoFacility', 'dedicatedGate'] as const) {
        const quote = getStationInvestmentQuote(ist, base, kind);
        expect(quote.ok).toBe(true);
        const upg = engine.upgradeStationInvestment('IST', kind);
        expect(upg.ok, `upgradeStationInvestment(${kind}) failed`).toBe(true);
      }

      const upgraded = computeStationInvestmentBenefits(state.stationInvestments!.IST);
      expect(upgraded.handlingCostMult).toBeLessThan(1);
      expect(upgraded.turnaroundDeltaMin).toBeLessThan(0);
      expect(upgraded.weatherDelayMult).toBeLessThan(1);
      expect(upgraded.cargoCaptureMult).toBeGreaterThan(1);
      expect(upgraded.cargoFeeMult).toBeLessThan(1);
      expect(upgraded.dedicatedGates).toBe(1);
      expect(upgraded.dailyUpkeepUsd).toBeGreaterThan(0);
    });
  });

  describe('4. Background Crisis Management Playbook', () => {
    it('defaults every crisis to Balanced (1), supports custom overrides, and never pauses clock or skipWeeks', () => {
      const defaults = createDefaultCrisisPolicies(CRISES);
      expect(CRISES.length).toBeGreaterThan(0);
      for (const cr of CRISES) {
        expect(defaults[cr.id]).toBe(1);
        const resolved = getCrisisPolicyChoice(cr, defaults);
        expect(resolved.choiceIndex).toBe(1);
        const summary = formatCrisisPolicySummary(cr, 1);
        expect(summary.mode).toBe('balanced');
      }

      const engine = new SimEngine();
      const state = engine.createNewGame({ hubCode: 'IST', difficulty: 'normal' });
      expect(state.crisisPolicies?.[CRISES[0].id]).toBe(1);

      const setRes = engine.setCrisisPolicy(CRISES[0].id, 2);
      expect(setRes.ok).toBe(true);
      expect(state.crisisPolicies?.[CRISES[0].id]).toBe(2);

      // Ensure simulateDay crisis auto-resolution never pauses the simulation clock
      const simEngineSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'sim', 'simEngine.ts'), 'utf8');
      const crisisBlock = simEngineSrc.match(/applyCrisisPolicyChoice\(picked[\s\S]{0,160}/);
      expect(crisisBlock).not.toBeNull();
      expect(crisisBlock![0]).not.toMatch(/clock\.paused\s*=\s*true/);

      // Inject an active crisis and ensure skipWeeks(4) auto-resolves it cleanly without pausing mid-skip
      state.activeCrisis = CRISES[0] as any;
      state.clock.paused = false;
      const startDay = state.clock.day;
      const weeks = engine.skipWeeks(4, true);

      expect(weeks).toHaveLength(4);
      expect(state.clock.day - startDay).toBe(28);
      expect(state.activeCrisis).toBeNull();
      expect(state.crisisHistory?.length).toBeGreaterThanOrEqual(1);
      const entry = state.crisisHistory!.find((e) => e.crisisId === CRISES[0].id);
      expect(entry, 'Expected CRISES[0] entry in crisisHistory').toBeDefined();
      expect(entry!.choiceIndex).toBe(2);
      expect(entry!.autoApplied).toBe(true);
    });
  });

  describe('5. Night Noise Curfews & Seasonal Route Profiles', () => {
    it('charges higher curfew surcharge for noisy classic (b732) vs quiet next-gen (a320neo) at FRA 01:00', () => {
      expect(CURFEW_AIRPORTS.FRA).toBeDefined();
      const a320neo = AIRCRAFT_MAP.a320neo;
      const b732 = AIRCRAFT_MAP.b732 ?? {
        id: 'b732',
        name: 'Boeing 737-200',
        category: 'narrow',
        inProductionFrom: 1968,
        inProductionTo: 1988,
        engineCount: 2,
      };

      expect(getAircraftNoiseClass(a320neo)).toBe('quiet_nextgen');
      expect(getAircraftNoiseClass(b732 as any)).toBe('noisy_classic');

      const quietEval = evaluateNightCurfew('FRA', 1, a320neo);
      const noisyEval = evaluateNightCurfew('FRA', 1, b732 as any);
      const dayEval = evaluateNightCurfew('FRA', 12, b732 as any);

      expect(quietEval.inCurfewWindow).toBe(true);
      expect(noisyEval.inCurfewWindow).toBe(true);
      expect(quietEval.restricted).toBe(false);
      expect(noisyEval.restricted).toBe(true);
      expect(noisyEval.surchargeUsd).toBeGreaterThan(quietEval.surchargeUsd);
      expect(dayEval.inCurfewWindow).toBe(false);
      expect(dayEval.surchargeUsd).toBe(0);
    });

    it('scales demand cleanly for summer_peak and winter_peak seasonal profiles', () => {
      expect(getSeasonalProfileMultiplier('flat', 7)).toBe(1.0);
      expect(getSeasonalProfileMultiplier('summer_peak', 7)).toBeGreaterThan(
        getSeasonalProfileMultiplier('summer_peak', 1)
      );
      expect(getSeasonalProfileMultiplier('winter_peak', 1)).toBeGreaterThan(
        getSeasonalProfileMultiplier('winter_peak', 7)
      );
      // Southern hemisphere flips peak months
      expect(getSeasonalProfileMultiplier('summer_peak', 1, 'south')).toBeGreaterThan(
        getSeasonalProfileMultiplier('summer_peak', 7, 'south')
      );
    });
  });

  describe('6. 20 Airline Logos & Airline Dossier', () => {
    it('renders valid SVG for all 20 geometric airline emblems', () => {
      expect(AIRLINE_LOGOS.length).toBe(20);
      const ids = new Set<string>();
      for (const logo of AIRLINE_LOGOS) {
        expect(ids.has(logo.id), `Duplicate logo id ${logo.id}`).toBe(false);
        ids.add(logo.id);
        const svg = renderAirlineLogoSvgString(logo.id, '#0ea5e9', '#f59e0b', 32);
        expect(svg).toMatch(/^<svg[\s\S]*<\/svg>$/);
        expect(svg).toContain('#0ea5e9');
        expect(svg).toContain('#f59e0b');
      }
    });

    it('returns complete intelligence dossier for any of the 454 ecosystem carriers', () => {
      const engine = new SimEngine();
      const state = engine.createNewGame({ hubCode: 'IST', difficulty: 'normal' });
      expect(state.rivals.length).toBe(454);

      const sampleIds = [state.rivals[0].id, state.rivals[100].id, state.rivals[453].id];
      for (const rid of sampleIds) {
        const dossier = engine.getAirlineDossier(rid);
        expect(dossier, `Dossier missing for ${rid}`).not.toBeNull();
        expect(dossier!.id).toBe(rid);
        expect(dossier!.fleetBreakdown.length).toBeGreaterThan(0);
        expect(dossier!.topRoutes.length).toBeGreaterThan(0);
        expect(typeof dossier!.overlapRoutesCount).toBe('number');
        expect(typeof dossier!.weeklyRev).toBe('number');
        expect(typeof dossier!.weeklyProfit).toBe('number');
        expect(typeof dossier!.estimatedCash).toBe('number');
        expect(typeof dossier!.hubMarketSharePct).toBe('number');
      }
    });
  });

  describe('7. Dead Code, Neutral Branding & Wave Cleanup Audit', () => {
    it('confirms deleted dead directories/files and zero Anadolu Air / wave-picker remnants', () => {
      expect(fs.existsSync(path.join(REPO_ROOT, 'src', 'map', 'layers'))).toBe(false);
      expect(fs.existsSync(path.join(REPO_ROOT, 'src', 'ui', 'inbox', 'CrisisInbox.tsx'))).toBe(false);
      expect(fs.existsSync(path.join(REPO_ROOT, 'src', 'ui', 'drawers', 'RouteAssignPopover.tsx'))).toBe(false);

      const srcFiles = walkSourceFiles(path.join(REPO_ROOT, 'src'));
      const anadoluHits: string[] = [];
      for (const file of srcFiles) {
        const content = fs.readFileSync(file, 'utf8');
        if (/Anadolu Air/i.test(content)) {
          anadoluHits.push(path.relative(REPO_ROOT, file));
        }
      }
      expect(anadoluHits).toEqual([]);

      const fleetDrawer = fs.readFileSync(
        path.join(REPO_ROOT, 'src', 'ui', 'drawers', 'FleetDrawer.tsx'),
        'utf8'
      );
      expect(fleetDrawer).not.toMatch(/setAssignmentWave|RouteAssignPopover/);

      const modalHost = fs.readFileSync(
        path.join(REPO_ROOT, 'src', 'ui', 'modals', 'ModalHost.tsx'),
        'utf8'
      );
      expect(modalHost).toMatch(/airlineDossier/);
    });
  });

  describe('8. Playtest Bugfix Regressions (BUG #1–#9)', () => {
    it('BUG #1: EuroJet ULCC subsidiary autonomously operates on skipWeeks(3) and worker emits WORLD_INTEL_RESULT', () => {
      const engine = new SimEngine();
      const state = engine.createNewGame({ hubCode: 'LGW', difficulty: 'easy' });
      state.airline.cash = 100_000_000;

      const created = engine.createSubsidiary({
        name: 'EuroJet',
        iata: 'EJ',
        hubCode: 'LGW',
        archetype: 'ulcc',
        capitalUsd: 8_500_000,
      });
      expect(created.ok).toBe(true);
      const sub = created.subsidiary!;
      expect(engine.addSubsidiaryRoute(sub.id, 'LGW', 'BCN').ok).toBe(true);
      expect(engine.addSubsidiaryRoute(sub.id, 'LGW', 'PMI').ok).toBe(true);

      engine.skipWeeks(3, false);

      expect(sub.fleet.length).toBeGreaterThanOrEqual(1);
      expect(sub.routes.some((r) => r.dailyFreq >= 1 && r.loadFactorPct > 0)).toBe(true);
      expect(sub.dailyHubFeederPax).toBeGreaterThan(0);

      const workerSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'worker', 'sim.worker.ts'), 'utf8');
      expect(workerSrc).toMatch(/subsidiaries\.length\s*>\s*0/);
      expect(workerSrc).toMatch(/WORLD_INTEL_RESULT/);
    });

    it('BUG #2, #3, #4, #5, #6, #7, #8: i18n, worker instant refresh, CSS stacking, and milestone localization', () => {
      const i18nSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'i18n', 'i18n.ts'), 'utf8');
      expect(i18nSrc).toMatch(/['"]?crisisMgmtTitle['"]?:\s*['"]Kriz Yönetimi Protokolleri['"]/);
      expect(i18nSrc).toMatch(/['"]?crisisMgmtTitle['"]?:\s*['"]Crisis Management Playbook['"]/);

      const workerSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'worker', 'sim.worker.ts'), 'utf8');
      expect(workerSrc).toMatch(/emitAirportInspection\s*\(\s*cmd\.airportCode\s*\)/);

      const marketSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'ui', 'drawers', 'MarketDrawer.tsx'), 'utf8');
      expect(marketSrc).toMatch(/tableLayout:\s*['"]fixed['"]/);
      expect(marketSrc).toMatch(/overflowX:\s*['"]auto['"]/);

      const cssSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'styles', 'app.css'), 'utf8');
      expect(cssSrc).toMatch(/\.hud-menu-pop/);
      expect(cssSrc).toMatch(/z-index:\s*65/);
      expect(cssSrc).toMatch(/z-index:\s*38/);
      expect(cssSrc).toMatch(/top:\s*76px\s*!important/);

      const tickerSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'ui', 'hud', 'NewsTicker.tsx'), 'utf8');
      expect(tickerSrc).toMatch(/milestoneKey/);

      const topBarSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'ui', 'hud', 'TopCommandBar.tsx'), 'utf8');
      expect(topBarSrc).toMatch(/hud-menu-pop/);
    });

    it('BUG #9: 0x/g Route Studio preview returns zeros and Cargo player gets isCargoOnly badge at FRA', () => {
      const engine = new SimEngine();
      const state = engine.createNewGame({
        name: 'Cargo Test',
        iata: 'CT',
        hubCode: 'FRA',
        difficulty: 'normal',
        businessModel: 'cargo',
      });

      const zeroPreview = engine.previewRouteTimetable({
        fromCode: 'FRA',
        toCode: 'IST',
        allocations: [],
      });
      expect(zeroPreview).not.toBeNull();
      expect(zeroPreview!.routeExpectedRev).toBe(0);
      expect(zeroPreview!.routeExpectedCost).toBe(0);
      expect(zeroPreview!.routeExpectedNet).toBe(0);
      expect(zeroPreview!.expectedPax).toBe(0);
      expect(zeroPreview!.totalSeats).toBe(0);
      expect(zeroPreview!.expectedLfPct).toBe(0);

      // Schedule a real flight from FRA so player appears in FRA residentCarriers
      const ac = state.fleet[0];
      expect(
        engine.openRouteWithTimetable({
          fromCode: 'FRA',
          toCode: 'IST',
          allocations: [{ aircraftId: ac.id, freq: 1, departureHours: [10] }],
        }).ok
      ).toBe(true);

      const insp = engine.getAirportInspection('FRA');
      expect(insp).not.toBeNull();
      const playerShare = insp!.residentCarriers.find((c) => c.isPlayer);
      expect(playerShare).toBeDefined();
      expect(playerShare!.isCargoOnly).toBe(true);

      const inspectorSrc = fs.readFileSync(
        path.join(REPO_ROOT, 'src', 'ui', 'inspectors', 'AirportInspector.tsx'),
        'utf8'
      );
      expect(inspectorSrc).toMatch(/isCargoOnly/);

      const routeModalSrc = fs.readFileSync(
        path.join(REPO_ROOT, 'src', 'ui', 'modals', 'RouteCreationModal.tsx'),
        'utf8'
      );
      expect(routeModalSrc).toMatch(/curfewSurchargeUsd/);
    });
  });
});
