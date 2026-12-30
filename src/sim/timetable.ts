/**
 * Single source of truth for 24-hour circular aircraft timetable math.
 * Shared by SimEngine, Telemetry Schedule Compiler, and Route/Gantt UI.
 *
 * Pure TypeScript — ZERO react, react-dom, DOM, or window imports.
 */

export interface TimeBlock24h {
  routeId: string;
  label: string;
  startHour: number;
  durationH: number;
  endHour: number;
  freq?: number;
  routeDailyNet?: number;
  routeTotalFreq?: number;
}

export interface TimeSegment24h {
  start: number;
  end: number;
}

export interface FreeGap24h {
  startHour: number;
  durationH: number;
  wrapsMidnight: boolean;
}

export interface ScheduleConflict24h {
  index: number;
  startHour: number;
  conflictWith: string;
}

export interface ScheduleValidation24h {
  valid: boolean;
  conflicts: ScheduleConflict24h[];
  totalHours: number;
  maxAdditionalFlights: number;
}

const EPS_DEFAULT = 0.01;
const MIN_GAP_H = 1e-4;

/**
 * Wrap any hour into [0, 24) and snap to `stepH` (default 0.25h = 15 minutes).
 */
export function normalizeHour24(h: number, stepH = 0.25): number {
  if (!Number.isFinite(h)) return 0;
  const wrapped = ((h % 24) + 24) % 24;
  const snapped = stepH > 0 ? Math.round(wrapped / stepH) * stepH : wrapped;
  const clean = Math.round((((snapped % 24) + 24) % 24) * 1000) / 1000;
  return clean >= 24 ? 0 : clean;
}

/**
 * Split a 24-hour block starting at `startHour` with length `durationH` into
 * 1 linear segment `[s, s+d]` if it finishes by 24:00, or 2 wrapped segments
 * `[s, 24]` and `[0, s+d-24]` if it crosses midnight.
 */
export function splitBlock24h(startHour: number, durationH: number): TimeSegment24h[] {
  if (!Number.isFinite(startHour) || !Number.isFinite(durationH) || durationH <= 0) {
    return [];
  }
  if (durationH >= 24 - 1e-9) {
    return [{ start: 0, end: 24 }];
  }
  const s = ((startHour % 24) + 24) % 24;
  const end = s + durationH;
  if (end <= 24 + 1e-9) {
    return [{ start: s, end: Math.min(24, end) }];
  }
  const out: TimeSegment24h[] = [];
  if (24 - s > 1e-9) {
    out.push({ start: s, end: 24 });
  }
  const tail = Math.min(24, end - 24);
  if (tail > 1e-9) {
    out.push({ start: 0, end: tail });
  }
  return out;
}

/**
 * Exact circular 24-hour overlap check.
 * - Overnight wraps collide properly (`22.5 + 4h` -> `02:30` collides with `01:00 + 3h`).
 * - Exact back-to-back flights (`06:00 + 4h` and `10:00 + 4h`) do NOT collide.
 */
export function intervalsOverlap24h(
  s1: number,
  d1: number,
  s2: number,
  d2: number,
  eps = EPS_DEFAULT
): boolean {
  if (!Number.isFinite(s1) || !Number.isFinite(d1) || !Number.isFinite(s2) || !Number.isFinite(d2)) {
    return false;
  }
  if (d1 <= eps || d2 <= eps) return false;
  if (d1 >= 24 - eps || d2 >= 24 - eps) return true;

  const segs1 = splitBlock24h(s1, d1);
  const segs2 = splitBlock24h(s2, d2);
  for (let i = 0; i < segs1.length; i++) {
    const a = segs1[i];
    for (let j = 0; j < segs2.length; j++) {
      const b = segs2[j];
      const overlap = Math.min(a.end, b.end) - Math.max(a.start, b.start);
      if (overlap > eps) return true;
    }
  }
  return false;
}

/**
 * Compute all exact free gaps around the 24-hour clock.
 * Merges trailing `[t, 24]` + leading `[0, l]` into a single overnight gap
 * with `wrapsMidnight: true`.
 */
export function computeFreeGaps24h(
  occupied: Array<{ startHour: number; durationH: number }>
): FreeGap24h[] {
  const segs: TimeSegment24h[] = [];
  for (const item of occupied) {
    const parts = splitBlock24h(item.startHour, item.durationH);
    for (const p of parts) {
      if (p.end - p.start > MIN_GAP_H) segs.push(p);
    }
  }

  if (segs.length === 0) {
    return [{ startHour: 0, durationH: 24, wrapsMidnight: false }];
  }

  segs.sort((a, b) => a.start - b.start || a.end - b.end);

  const merged: TimeSegment24h[] = [{ start: segs[0].start, end: segs[0].end }];
  for (let i = 1; i < segs.length; i++) {
    const last = merged[merged.length - 1];
    if (segs[i].start <= last.end + MIN_GAP_H) {
      last.end = Math.max(last.end, segs[i].end);
    } else {
      merged.push({ start: segs[i].start, end: segs[i].end });
    }
  }

  const rawGaps: TimeSegment24h[] = [];
  if (merged[0].start > MIN_GAP_H) {
    rawGaps.push({ start: 0, end: merged[0].start });
  }
  for (let i = 0; i < merged.length - 1; i++) {
    const gStart = merged[i].end;
    const gEnd = merged[i + 1].start;
    if (gEnd - gStart > MIN_GAP_H) {
      rawGaps.push({ start: gStart, end: gEnd });
    }
  }
  const tailStart = merged[merged.length - 1].end;
  if (24 - tailStart > MIN_GAP_H) {
    rawGaps.push({ start: tailStart, end: 24 });
  }

  if (rawGaps.length === 0) return [];

  const firstGap = rawGaps[0];
  const lastGap = rawGaps[rawGaps.length - 1];
  const wraps =
    rawGaps.length >= 2 && firstGap.start <= MIN_GAP_H && 24 - lastGap.end <= MIN_GAP_H;

  const out: FreeGap24h[] = [];
  if (wraps) {
    const middle = rawGaps.slice(1, rawGaps.length - 1);
    for (const g of middle) {
      out.push({
        startHour: Math.round(g.start * 1000) / 1000,
        durationH: Math.round((g.end - g.start) * 1000) / 1000,
        wrapsMidnight: false,
      });
    }
    const wrapDur = (lastGap.end - lastGap.start) + (firstGap.end - firstGap.start);
    out.push({
      startHour: Math.round(lastGap.start * 1000) / 1000,
      durationH: Math.round(wrapDur * 1000) / 1000,
      wrapsMidnight: true,
    });
  } else {
    for (const g of rawGaps) {
      out.push({
        startHour: Math.round(g.start * 1000) / 1000,
        durationH: Math.round((g.end - g.start) * 1000) / 1000,
        wrapsMidnight: false,
      });
    }
  }

  out.sort((a, b) => a.startHour - b.startHour);
  return out;
}

/**
 * Scan in `stepH` (default 15-min = 0.25h) steps across ALL 24 hours starting
 * from `preferredStart` (including overnight 00:00–05:45 and 22:00–23:45).
 * Returns the first non-overlapping start hour, or `null` if no slot fits.
 */
export function findNextNonOverlappingStart(
  occupied: Array<{ startHour: number; durationH: number }>,
  durationH: number,
  preferredStart = 6,
  stepH = 0.25
): number | null {
  if (!Number.isFinite(durationH) || durationH <= 0) {
    return normalizeHour24(preferredStart, stepH);
  }
  if (durationH > 24 + 1e-6) return null;

  const effStep = stepH > 0 ? stepH : 0.25;
  const totalSteps = Math.max(1, Math.round(24 / effStep));
  const origin = normalizeHour24(preferredStart, effStep);

  for (let i = 0; i < totalSteps; i++) {
    const candidate = normalizeHour24(origin + i * effStep, effStep);
    let collides = false;
    for (let j = 0; j < occupied.length; j++) {
      const b = occupied[j];
      if (intervalsOverlap24h(candidate, durationH, b.startHour, b.durationH)) {
        collides = true;
        break;
      }
    }
    if (!collides) return candidate;
  }

  return null;
}

/**
 * Validate a set of candidate departure hours for a new/edited route against
 * existing blocks on an aircraft AND against every other sibling flight.
 * Enforces zero overlaps and total daily utilization <= 24.0h.
 */
export function validateSchedule24h(
  existingBlocks: Array<{ startHour: number; durationH: number; routeId?: string; label?: string }>,
  newStarts: number[],
  newDurationH: number
): ScheduleValidation24h {
  let existingHours = 0;
  for (let i = 0; i < existingBlocks.length; i++) {
    existingHours += Math.max(0, existingBlocks[i].durationH || 0);
  }

  const dur = Math.max(0, Number.isFinite(newDurationH) ? newDurationH : 0);
  const totalHours = Math.round((existingHours + newStarts.length * dur) * 100) / 100;

  let maxAdditionalFlights = 0;
  if (dur > 0 && dur <= 24 + 1e-6) {
    const gaps = computeFreeGaps24h(existingBlocks);
    let gapPack = 0;
    for (const g of gaps) {
      gapPack += Math.floor((g.durationH + EPS_DEFAULT) / dur);
    }
    const hourCap = Math.floor((24 + EPS_DEFAULT - existingHours) / dur);
    maxAdditionalFlights = Math.max(0, Math.min(gapPack, hourCap));
  }

  const conflicts: ScheduleConflict24h[] = [];
  for (let i = 0; i < newStarts.length; i++) {
    const s = normalizeHour24(newStarts[i], 0);
    for (let j = 0; j < existingBlocks.length; j++) {
      const b = existingBlocks[j];
      if (intervalsOverlap24h(s, dur, b.startHour, b.durationH)) {
        conflicts.push({
          index: i,
          startHour: s,
          conflictWith: b.label || b.routeId || 'existing',
        });
        break;
      }
    }
    for (let k = 0; k < newStarts.length; k++) {
      if (k === i) continue;
      const otherS = normalizeHour24(newStarts[k], 0);
      if (intervalsOverlap24h(s, dur, otherS, dur)) {
        const label = `#${k + 1}`;
        if (!conflicts.some((c) => c.index === i && c.conflictWith === label)) {
          conflicts.push({
            index: i,
            startHour: s,
            conflictWith: label,
          });
        }
        break;
      }
    }
  }

  const valid = conflicts.length === 0 && totalHours <= 24.0 + 1e-6;
  return {
    valid,
    conflicts,
    totalHours,
    maxAdditionalFlights,
  };
}

/**
 * Format fractional hour into 24-hour clock string:
 * `22.5` -> `"22:30"`, `0.25` -> `"00:15"`, `25.5` -> `"01:30 (+1g)"`.
 */
export function formatHour24(h: number): string {
  if (!Number.isFinite(h)) return '00:00';
  const totalMin = Math.round(h * 60);
  const dayOffset = Math.floor(totalMin / 1440);
  const modMin = ((totalMin % 1440) + 1440) % 1440;
  const hh = String(Math.floor(modMin / 60)).padStart(2, '0');
  const mm = String(modMin % 60).padStart(2, '0');
  if (dayOffset > 0) return `${hh}:${mm} (+${dayOffset}g)`;
  if (dayOffset < 0) return `${hh}:${mm} (${dayOffset}g)`;
  return `${hh}:${mm}`;
}
