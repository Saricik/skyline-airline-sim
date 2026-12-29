/**
 * O(1) incremental entity & station indexes for SkyLine simulation core.
 * Eliminates legacy O((F * A)^2 * R) and O(5233 * R) linear scans.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type {
  Aircraft,
  AssignmentRef,
  GameState,
  PlayerStationStat,
  Rival,
  RivalAirportTraffic,
  RivalMatch,
  RivalOnPair,
  RivalRoute,
  Route,
  WaveId,
} from './types';

export const WAVE_DEP_HOUR_MAP: Record<WaveId, number> = {
  morning: 7,
  midday: 13,
  evening: 18,
  night: 23,
};

/** Canonical undirected airport-pair key, matching legacy `js/sim.js:pairKey`. */
export function pairKey(a: string, b: string): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

function getWaveHour(wave: WaveId | string | undefined): number {
  if (wave === 'midday') return 13;
  if (wave === 'evening') return 18;
  if (wave === 'night') return 23;
  return 7;
}

function addHourlyFreq(hourly: Uint16Array, wave: WaveId | string | undefined, freqPerDay: number): void {
  if (freqPerDay <= 0) return;
  const h = getWaveHour(wave);
  const count = Math.max(1, Math.round(freqPerDay));
  // Spread multi-frequency turns cleanly around the wave anchor hour
  const step = count > 1 ? Math.max(1, Math.floor(12 / count)) : 0;
  for (let i = 0; i < count; i++) {
    const bucket = (h + i * step) % 24;
    hourly[bucket] = Math.min(65535, hourly[bucket] + 1);
  }
}

function removeHourlyFreq(hourly: Uint16Array, wave: WaveId | string | undefined, freqPerDay: number): void {
  if (freqPerDay <= 0) return;
  const h = getWaveHour(wave);
  const count = Math.max(1, Math.round(freqPerDay));
  const step = count > 1 ? Math.max(1, Math.floor(12 / count)) : 0;
  for (let i = 0; i < count; i++) {
    const bucket = (h + i * step) % 24;
    hourly[bucket] = hourly[bucket] > 0 ? hourly[bucket] - 1 : 0;
  }
}

function ensurePlayerStat(map: Map<string, PlayerStationStat>, code: string): PlayerStationStat {
  let st = map.get(code);
  if (!st) {
    st = { routeCount: 0, dailyDeps: 0, hourlyDeps: new Uint16Array(24) };
    map.set(code, st);
  }
  return st;
}

function ensureRivalTraffic(map: Map<string, RivalAirportTraffic>, code: string): RivalAirportTraffic {
  let tr = map.get(code);
  if (!tr) {
    tr = { rivalDeps: 0, carriers: new Set<string>(), rivalCarriers: 0 };
    map.set(code, tr);
  }
  return tr;
}

export class SimIndexes {
  public readonly routeById = new Map<string, Route>();
  public readonly routeByPair = new Map<string, Route>();
  public readonly aircraftById = new Map<string, Aircraft>();
  public readonly assignmentsByRoute = new Map<string, AssignmentRef[]>();
  public readonly playerStationStats = new Map<string, PlayerStationStat>();
  public readonly rivalRouteSet = new Map<string, Set<string>>();
  public readonly rivalPairIndex = new Map<string, RivalMatch[]>();
  public readonly airportTrafficMap = new Map<string, RivalAirportTraffic>();

  /** Complete O(R + F*A + sum(rivals)) rebuild — used on load / new game. */
  public rebuild(state: GameState): void {
    this.routeById.clear();
    this.routeByPair.clear();
    this.aircraftById.clear();
    this.assignmentsByRoute.clear();
    this.playerStationStats.clear();

    const routes = state.routes || [];
    for (let i = 0; i < routes.length; i++) {
      this.addRoute(routes[i]);
    }

    const fleet = state.fleet || [];
    for (let i = 0; i < fleet.length; i++) {
      this.addAircraft(fleet[i]);
    }

    this.rebuildRivalIndexes(state.rivals || []);
  }

  /** Rebuild only rival-side indexes (after weekly rival AI churn). */
  public rebuildRivalIndexes(rivals: Rival[]): void {
    this.rivalRouteSet.clear();
    this.rivalPairIndex.clear();
    this.airportTrafficMap.clear();

    for (let i = 0; i < rivals.length; i++) {
      const rv = rivals[i];
      if (!rv || rv.bankrupt) continue;
      const routeSet = new Set<string>();
      this.rivalRouteSet.set(rv.id, routeSet);
      const rts = rv.routes || [];
      for (let j = 0; j < rts.length; j++) {
        const rt = rts[j];
        const pk = pairKey(rt.from, rt.to);
        routeSet.add(pk);
        let list = this.rivalPairIndex.get(pk);
        if (!list) {
          list = [];
          this.rivalPairIndex.set(pk, list);
        }
        list.push({ rv, rt });
        const f = rt.freq || 1;
        this.bumpRivalTraffic(rt.from, rv.id, f);
        this.bumpRivalTraffic(rt.to, rv.id, f);
      }
    }
  }

  private bumpRivalTraffic(code: string, rivalId: string, freqDelta: number): void {
    const tr = ensureRivalTraffic(this.airportTrafficMap, code);
    tr.rivalDeps += freqDelta;
    if (!tr.carriers.has(rivalId)) {
      tr.carriers.add(rivalId);
      tr.rivalCarriers = tr.carriers.size;
    }
  }

  // ===================== INCREMENTAL MUTATION HELPERS =====================

  public addRoute(route: Route): void {
    if (this.routeById.has(route.id)) return;
    this.routeById.set(route.id, route);
    this.routeByPair.set(pairKey(route.from, route.to), route);
    if (!this.assignmentsByRoute.has(route.id)) {
      this.assignmentsByRoute.set(route.id, []);
    }
    ensurePlayerStat(this.playerStationStats, route.from).routeCount += 1;
    ensurePlayerStat(this.playerStationStats, route.to).routeCount += 1;
  }

  public removeRoute(routeId: string): Route | null {
    const route = this.routeById.get(routeId);
    if (!route) return null;

    const refs = this.assignmentsByRoute.get(routeId);
    if (refs && refs.length > 0) {
      for (let i = 0; i < refs.length; i++) {
        const ref = refs[i];
        this.adjustPlayerDeps(route.from, -ref.freqPerDay, ref.wave);
        this.adjustPlayerDeps(route.to, -ref.freqPerDay, ref.wave);
      }
    }

    this.assignmentsByRoute.delete(routeId);
    this.routeById.delete(routeId);
    const pk = pairKey(route.from, route.to);
    if (this.routeByPair.get(pk)?.id === routeId) {
      this.routeByPair.delete(pk);
    }

    const stA = this.playerStationStats.get(route.from);
    if (stA) stA.routeCount = Math.max(0, stA.routeCount - 1);
    const stB = this.playerStationStats.get(route.to);
    if (stB) stB.routeCount = Math.max(0, stB.routeCount - 1);

    return route;
  }

  public addAircraft(ac: Aircraft): void {
    if (this.aircraftById.has(ac.id)) return;
    this.aircraftById.set(ac.id, ac);
    const asgs = ac.assignments || [];
    for (let i = 0; i < asgs.length; i++) {
      const asg = asgs[i];
      if (!asg || asg.freqPerDay <= 0) continue;
      this.indexAssignmentEntry(ac.id, asg.routeId, asg.freqPerDay, asg.wave);
    }
  }

  public removeAircraft(acId: string): Aircraft | null {
    const ac = this.aircraftById.get(acId);
    if (!ac) return null;
    const asgs = ac.assignments || [];
    for (let i = 0; i < asgs.length; i++) {
      const asg = asgs[i];
      this.unindexAssignmentEntry(acId, asg.routeId, asg.freqPerDay, asg.wave);
    }
    this.aircraftById.delete(acId);
    return ac;
  }

  public upsertAssignment(
    acId: string,
    routeId: string,
    freqPerDay: number,
    wave: WaveId,
    prevFreq = 0,
    prevWave?: WaveId
  ): void {
    const route = this.routeById.get(routeId);
    if (!route) return;

    let refs = this.assignmentsByRoute.get(routeId);
    if (!refs) {
      refs = [];
      this.assignmentsByRoute.set(routeId, refs);
    }

    const existingIdx = refs.findIndex((r) => r.acId === acId);
    if (existingIdx !== -1) {
      const existing = refs[existingIdx];
      this.adjustPlayerDeps(route.from, -existing.freqPerDay, existing.wave);
      this.adjustPlayerDeps(route.to, -existing.freqPerDay, existing.wave);
      if (freqPerDay <= 0) {
        refs.splice(existingIdx, 1);
      } else {
        existing.freqPerDay = freqPerDay;
        existing.wave = wave;
        this.adjustPlayerDeps(route.from, freqPerDay, wave);
        this.adjustPlayerDeps(route.to, freqPerDay, wave);
      }
      return;
    }

    // Defensive undo if caller supplied previous values
    if (prevFreq > 0) {
      this.adjustPlayerDeps(route.from, -prevFreq, prevWave ?? wave);
      this.adjustPlayerDeps(route.to, -prevFreq, prevWave ?? wave);
    }

    if (freqPerDay > 0) {
      refs.push({ acId, routeId, freqPerDay, wave });
      this.adjustPlayerDeps(route.from, freqPerDay, wave);
      this.adjustPlayerDeps(route.to, freqPerDay, wave);
    }
  }

  public removeAssignment(acId: string, routeId: string): void {
    const route = this.routeById.get(routeId);
    const refs = this.assignmentsByRoute.get(routeId);
    if (!refs) return;
    const idx = refs.findIndex((r) => r.acId === acId);
    if (idx === -1) return;
    const removed = refs[idx];
    refs.splice(idx, 1);
    if (route) {
      this.adjustPlayerDeps(route.from, -removed.freqPerDay, removed.wave);
      this.adjustPlayerDeps(route.to, -removed.freqPerDay, removed.wave);
    }
  }

  public updateAssignmentWave(acId: string, routeId: string, newWave: WaveId): void {
    const route = this.routeById.get(routeId);
    const refs = this.assignmentsByRoute.get(routeId);
    if (!refs) return;
    const ref = refs.find((r) => r.acId === acId);
    if (!ref || ref.wave === newWave) return;
    if (route) {
      const stA = ensurePlayerStat(this.playerStationStats, route.from);
      const stB = ensurePlayerStat(this.playerStationStats, route.to);
      removeHourlyFreq(stA.hourlyDeps, ref.wave, ref.freqPerDay);
      removeHourlyFreq(stB.hourlyDeps, ref.wave, ref.freqPerDay);
      addHourlyFreq(stA.hourlyDeps, newWave, ref.freqPerDay);
      addHourlyFreq(stB.hourlyDeps, newWave, ref.freqPerDay);
    }
    ref.wave = newWave;
  }

  public addRivalRoute(rival: Rival, route: RivalRoute): void {
    const pk = pairKey(route.from, route.to);
    let rSet = this.rivalRouteSet.get(rival.id);
    if (!rSet) {
      rSet = new Set<string>();
      this.rivalRouteSet.set(rival.id, rSet);
    }
    rSet.add(pk);
    let list = this.rivalPairIndex.get(pk);
    if (!list) {
      list = [];
      this.rivalPairIndex.set(pk, list);
    }
    list.push({ rv: rival, rt: route });
    const f = route.freq || 1;
    this.bumpRivalTraffic(route.from, rival.id, f);
    this.bumpRivalTraffic(route.to, rival.id, f);
  }

  public removeRivalRoute(rivalId: string, from: string, to: string, freq = 1): void {
    const pk = pairKey(from, to);
    const rSet = this.rivalRouteSet.get(rivalId);
    if (rSet) rSet.delete(pk);

    const list = this.rivalPairIndex.get(pk);
    if (list) {
      const idx = list.findIndex((m) => m.rv.id === rivalId && pairKey(m.rt.from, m.rt.to) === pk);
      if (idx !== -1) list.splice(idx, 1);
      if (list.length === 0) this.rivalPairIndex.delete(pk);
    }

    const dec = (code: string) => {
      const tr = this.airportTrafficMap.get(code);
      if (!tr) return;
      tr.rivalDeps = Math.max(0, tr.rivalDeps - freq);
    };
    dec(from);
    dec(to);
  }

  public markRivalBankrupt(rivalId: string): void {
    this.rivalRouteSet.delete(rivalId);
    for (const [pk, list] of this.rivalPairIndex.entries()) {
      const filtered = list.filter((m) => m.rv.id !== rivalId);
      if (filtered.length !== list.length) {
        if (filtered.length === 0) this.rivalPairIndex.delete(pk);
        else this.rivalPairIndex.set(pk, filtered);
      }
    }
    for (const tr of this.airportTrafficMap.values()) {
      if (tr.carriers.delete(rivalId)) {
        tr.rivalCarriers = tr.carriers.size;
      }
    }
  }

  private indexAssignmentEntry(acId: string, routeId: string, freqPerDay: number, wave: WaveId): void {
    const route = this.routeById.get(routeId);
    if (!route) return;
    let refs = this.assignmentsByRoute.get(routeId);
    if (!refs) {
      refs = [];
      this.assignmentsByRoute.set(routeId, refs);
    }
    refs.push({ acId, routeId, freqPerDay, wave });
    this.adjustPlayerDeps(route.from, freqPerDay, wave);
    this.adjustPlayerDeps(route.to, freqPerDay, wave);
  }

  private unindexAssignmentEntry(acId: string, routeId: string, freqPerDay: number, wave: WaveId): void {
    const route = this.routeById.get(routeId);
    const refs = this.assignmentsByRoute.get(routeId);
    if (refs) {
      const idx = refs.findIndex((r) => r.acId === acId);
      if (idx !== -1) refs.splice(idx, 1);
    }
    if (route) {
      this.adjustPlayerDeps(route.from, -freqPerDay, wave);
      this.adjustPlayerDeps(route.to, -freqPerDay, wave);
    }
  }

  private adjustPlayerDeps(code: string, freqDelta: number, wave: WaveId): void {
    const st = ensurePlayerStat(this.playerStationStats, code);
    if (freqDelta > 0) {
      st.dailyDeps = Math.round((st.dailyDeps + freqDelta) * 100) / 100;
      addHourlyFreq(st.hourlyDeps, wave, freqDelta);
    } else if (freqDelta < 0) {
      st.dailyDeps = Math.max(0, Math.round((st.dailyDeps + freqDelta) * 100) / 100);
      removeHourlyFreq(st.hourlyDeps, wave, Math.abs(freqDelta));
    }
  }

  // ===================== O(1) LOOKUP HELPERS =====================

  public getRoute(id: string): Route | null {
    return this.routeById.get(id) ?? null;
  }

  public findRouteByPair(a: string, b: string): Route | null {
    return this.routeByPair.get(pairKey(a, b)) ?? null;
  }

  public getAircraft(id: string): Aircraft | null {
    return this.aircraftById.get(id) ?? null;
  }

  public getAssignmentsForRoute(routeId: string): AssignmentRef[] {
    return this.assignmentsByRoute.get(routeId) ?? [];
  }

  public getAirportRouteCount(code: string): number {
    return this.playerStationStats.get(code)?.routeCount ?? 0;
  }

  public getAirportDepartures(code: string): number {
    return this.playerStationStats.get(code)?.dailyDeps ?? 0;
  }

  public getPlayerStationStats(code: string): PlayerStationStat | null {
    return this.playerStationStats.get(code) ?? null;
  }

  public getRivalAirportTraffic(code: string): { rivalDeps: number; rivalCarriers: number } {
    const tr = this.airportTrafficMap.get(code);
    return tr ? { rivalDeps: tr.rivalDeps, rivalCarriers: tr.rivalCarriers } : { rivalDeps: 0, rivalCarriers: 0 };
  }

  public rivalHasRoute(rivalId: string, a: string, b: string): boolean {
    const set = this.rivalRouteSet.get(rivalId);
    return set ? set.has(pairKey(a, b)) : false;
  }

  public getRivalsOnPair(a: string, b: string): RivalOnPair[] {
    const pk = pairKey(a, b);
    const list = this.rivalPairIndex.get(pk);
    if (!list || list.length === 0) return [];
    const res: RivalOnPair[] = new Array(list.length);
    for (let i = 0; i < list.length; i++) {
      const { rv, rt } = list[i];
      const pw = rv.priceWars?.[pk] ?? null;
      res[i] = {
        id: rv.id,
        name: rv.name,
        iata: rv.iata,
        color: rv.color,
        strategy: rv.strategy,
        freq: rt.freq || 1,
        priceIndex: pw ? rv.priceIndex * (1 - pw.discount) : rv.priceIndex,
        priceWar: pw,
        quality: rv.quality,
      };
    }
    return res;
  }
}
