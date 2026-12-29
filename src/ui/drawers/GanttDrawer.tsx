import React, { useMemo, useState } from 'react';
import { Wrench } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP } from '../../data';
import { computeAircraftCrewPlan } from '../../sim/crew';
import { SimIndexes } from '../../sim/indexes';
import { compileSchedule } from '../../sim/telemetry';
import { getRouteGateMode, getRouteGroundTier, roundTripHours } from '../../sim/turnaround';
import type { AircraftTypeRef, AirportRef, CompiledLeg, WaveId } from '../../sim/types';
import { getWeekdays } from '../../i18n/i18n';
import { useClock, useSimStore, useT } from '../../store/useSimStore';
import { RouteAssignPopover } from './RouteAssignPopover';

type GanttMode = 'daily' | 'weekly';

const HOURS = ['00', '04', '08', '12', '16', '20', '24'];

function hourToWave(hour: number): WaveId {
  if (hour >= 4 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 16) return 'midday';
  if (hour >= 16 && hour < 21) return 'evening';
  return 'night';
}

function fmtUtcMin(minOfDay: number): string {
  const m = ((Math.round(minOfDay) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Isolated live UTC vertical playhead subscribing ONLY to `clock.minuteOfDay`.
 * Prevents the entire Gantt table from re-rendering on CLOCK_TICK.
 */
const UtcPlayhead: React.FC<{ isWeek: boolean }> = ({ isWeek }) => {
  const clock = useClock();
  const minute = ((clock.minuteOfDay % 1440) + 1440) % 1440;
  const dayOfWeek = (clock.day - 1) % 7;
  const pct = isWeek
    ? ((dayOfWeek + minute / 1440) / 7) * 100
    : (minute / 1440) * 100;

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: `${pct.toFixed(2)}%`,
        width: 2,
        background: 'var(--red)',
        zIndex: 5,
        pointerEvents: 'none',
        boxShadow: '0 0 4px rgba(184, 50, 50, 0.5)',
      }}
      title={`UTC ${fmtUtcMin(minute)}`}
    />
  );
};

interface Segment {
  leftPct: number;
  widthPct: number;
  label: string;
  title: string;
  bg: string;
  kind: 'flight' | 'maint' | 'delay';
  leg?: CompiledLeg;
}

function wrapSegment(
  startPct: number,
  widthPct: number,
  label: string,
  title: string,
  bg: string,
  kind: 'flight' | 'maint' | 'delay',
  leg?: CompiledLeg,
): Segment[] {
  if (widthPct <= 0.08) return [];
  const sP = ((startPct % 100) + 100) % 100;
  const rem = Math.min(100, widthPct);
  const out: Segment[] = [];
  const p1 = Math.min(100 - sP, rem);
  if (p1 > 0.15) {
    out.push({ leftPct: sP, widthPct: p1, label: p1 > 7.5 ? label : '', title, bg, kind, leg });
  }
  const p2 = rem - p1;
  if (p2 > 0.15) {
    out.push({ leftPct: 0, widthPct: p2, label: p1 <= 7.5 && p2 > 7.5 ? label : '', title, bg, kind, leg });
  }
  return out;
}

/**
 * Interactive Gantt Schedule driven by the EXACT unified `compileSchedule` legs
 * (matching `src/sim/telemetry.ts` and live map aircraft positions 1:1).
 * Clicking any empty idle gap opens `<RouteAssignPopover />` with wave pre-filled.
 */
export const GanttDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const theme = useSimStore((s) => s.theme);
  const lang = useSimStore((s) => s.lang);
  const [mode, setMode] = useState<GanttMode>('daily');
  const [assignTarget, setAssignTarget] = useState<{
    aircraftId: string;
    wave: WaveId;
    anchorLabel: string;
  } | null>(null);

  const palette =
    theme === 'dark'
      ? ['#5b9bd5', '#3d9970', '#7c8da0', '#38998f', '#8d7cb8']
      : ['#1d4f91', '#1c7c54', '#4b5563', '#0f766e', '#6d28d9'];

  const weekdays = useMemo(() => getWeekdays(lang), [lang]);

  const { indexes, schedule } = useMemo(() => {
    const idx = new SimIndexes();
    if (!gameState) {
      return { indexes: idx, schedule: null };
    }
    idx.rebuild(gameState);
    const compiled = compileSchedule(
      gameState,
      idx,
      AIRPORT_MAP as unknown as Record<string, AirportRef>,
      AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
    );
    return { indexes: idx, schedule: compiled };
  }, [gameState]);

  if (!gameState) return null;

  const fleet = gameState.fleet || [];
  const isWeek = mode === 'weekly';

  const handleTrackClick = (
    e: React.MouseEvent<HTMLDivElement>,
    aircraftId: string,
    groundedDays: number,
  ) => {
    if (groundedDays > 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const clickedHour = isWeek ? Math.floor((relX * 7 - Math.floor(relX * 7)) * 24) : Math.floor(relX * 24);
    const wave = hourToWave(clickedHour);
    const hh = String(clickedHour).padStart(2, '0');
    setAssignTarget({
      aircraftId,
      wave,
      anchorLabel: `${hh}:00 UTC`,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="gantt-toolbar">
        <div className="seg-switch">
          <button
            type="button"
            className={!isWeek ? 'active' : ''}
            onClick={() => setMode('daily')}
          >
            {t('ganttDaily')}
          </button>
          <button
            type="button"
            className={isWeek ? 'active' : ''}
            onClick={() => setMode('weekly')}
          >
            {t('ganttWeekly')}
          </button>
        </div>
        <div className="gantt-legend">
          <span>
            <i className="sw" style={{ background: palette[0] }} />
            {t('ganttFlight')}
          </span>
          <span>
            <i className="sw" style={{ background: 'var(--amber)' }} />
            {t('ganttMaint')}
          </span>
          <span>
            <i className="sw" style={{ background: 'var(--red)' }} />
            {t('ganttDelay')}
          </span>
        </div>
      </div>

      <div className="small muted">
        Unified <code>CompiledSchedule</code> timeline with live UTC playhead. Click any empty idle gap to assign a route/wave.
      </div>

      {fleet.length === 0 ? (
        <div className="empty-state">{t('ganttNoFleet')}</div>
      ) : (
        <div className="gantt-table" style={{ overflowX: 'auto' }}>
          <div className="gantt-axis">
            <div className="g-label">{t('colAircraft')}</div>
            <div className="g-track axis" style={{ position: 'relative' }}>
              {isWeek
                ? weekdays.map((d) => <span key={d}>{d}</span>)
                : HOURS.map((h) => (
                    <span key={h} className="mono">
                      {h}:00
                    </span>
                  ))}
            </div>
            <div className="g-util">{t('colUtil')}</div>
          </div>

          {fleet.map((ac) => {
            const tp = AIRCRAFT_MAP[ac.typeId];
            if (!tp) return null;

            const acLegIndices = schedule?.legsByAircraft.get(ac.id) ?? [];
            const acLegs = acLegIndices.map((idx) => schedule!.legs[idx]).filter(Boolean);

            // Compute exact daily utilization hours
            let usedH = 0;
            for (const asg of ac.assignments || []) {
              const r = indexes.getRoute(asg.routeId);
              if (!r) continue;
              const gh = getRouteGroundTier(gameState, r);
              const gm = getRouteGateMode(
                gameState,
                indexes,
                AIRPORT_MAP as unknown as Record<string, AirportRef>,
                r,
              );
              usedH +=
                roundTripHours(r.distKm, tp as unknown as AircraftTypeRef, ac.cabin, gh, gm) *
                asg.freqPerDay;
            }
            const freeWeekH = Math.max(0, Math.round((24 - usedH) * 7));
            const routeColorMap = new Map<string, string>();
            let colorCursor = 0;
            const getRouteColor = (routeId: string) => {
              let c = routeColorMap.get(routeId);
              if (!c) {
                c = palette[colorCursor % palette.length];
                colorCursor += 1;
                routeColorMap.set(routeId, c);
              }
              return c;
            };

            const segments: Segment[] = [];

            if ((ac.groundedDays || 0) > 0) {
              segments.push({
                leftPct: 0,
                widthPct: 100,
                label: `HANGAR REFIT / AOG (${ac.groundedDays}d)`,
                title: `Grounded for ${ac.groundedDays} day(s)`,
                bg: 'var(--amber)',
                kind: 'maint',
              });
            } else if (!isWeek) {
              // Drive directly from CompiledSchedule legs (matching telemetry.ts 1:1!)
              for (const leg of acLegs) {
                // Project onto 24h day window [0..1440]
                const startPct = ((leg.startMin % 1440) / 1440) * 100;
                const widthPct = Math.min(100, (leg.legMin / 1440) * 100);
                const lbl = `${leg.from}-${leg.to}`;
                const ttl = `${leg.callsign}: ${leg.from} → ${leg.to} (${fmtUtcMin(leg.startMin)}–${fmtUtcMin(leg.startMin + leg.legMin)} UTC)`;
                segments.push(
                  ...wrapSegment(startPct, widthPct, lbl, ttl, getRouteColor(leg.routeId), 'flight', leg),
                );
              }

              if ((ac.lastDelayMin || 0) > 0 && acLegs.length > 0) {
                const lastLeg = acLegs[acLegs.length - 1];
                const dStart = (((lastLeg.startMin + lastLeg.legMin) % 1440) / 1440) * 100;
                const dWidth = Math.max(1.2, (ac.lastDelayMin / 1440) * 100);
                segments.push(
                  ...wrapSegment(
                    dStart,
                    dWidth,
                    '',
                    `${t('ganttDelay')}: ${ac.lastDelayMin}m`,
                    'var(--red)',
                    'delay',
                  ),
                );
              }
            } else {
              for (let d = 0; d < 7; d++) {
                const bl = (d / 7) * 100;
                const dw = 100 / 7;
                const isM = d === ac.weeklyMaintDay && ac.ownership !== 'wet';
                if (isM) {
                  segments.push({
                    leftPct: bl + 0.4,
                    widthPct: dw * 0.26,
                    label: '',
                    title: 'Weekly line maintenance',
                    bg: 'var(--amber)',
                    kind: 'maint',
                  });
                }
                const fp = Math.min(0.95, usedH / 24);
                if (fp > 0) {
                  const lo = isM ? dw * 0.34 : 0.4;
                  const av = Math.max(0.5, dw - lo - 0.5);
                  const bw = Math.max(av * 0.36, av * fp);
                  segments.push({
                    leftPct: bl + lo,
                    widthPct: bw,
                    label: bw > 4.6 ? `${Math.round(fp * 100)}%` : '',
                    title: `${Math.round(fp * 100)}% utilized (${usedH.toFixed(1)}h/d)`,
                    bg: palette[0],
                    kind: 'flight',
                  });
                }
              }
            }

            const cp = computeAircraftCrewPlan(
              ac,
              gameState,
              indexes,
              AIRPORT_MAP as unknown as Record<string, AirportRef>,
              AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
            );
            const firstLegStart = acLegs.length > 0 ? (acLegs[0].startMin % 1440) / 1440 : 0.3;
            const swapLeft = Math.max(4, Math.min(90, firstLegStart * 100 + 28));

            return (
              <div key={ac.id} className="gantt-row">
                <div className="g-label">
                  <b className="mono">{ac.reg}</b>
                  <small className="muted">
                    {tp.name.replace('Airbus ', '').replace('Boeing ', '')}
                  </small>
                </div>

                <div
                  className="g-track"
                  onClick={(e) => handleTrackClick(e, ac.id, ac.groundedDays || 0)}
                  style={{ cursor: (ac.groundedDays || 0) > 0 ? 'not-allowed' : 'cell' }}
                  title={
                    (ac.groundedDays || 0) > 0
                      ? 'Aircraft grounded'
                      : 'Click idle gap to assign a route/wave'
                  }
                >
                  {segments.map((seg, i) => (
                    <div
                      key={`${ac.id}_${i}`}
                      className={`g-block ${seg.kind === 'flight' ? 'mono' : seg.kind}`}
                      style={{
                        left: `${seg.leftPct.toFixed(2)}%`,
                        width: `${seg.widthPct.toFixed(2)}%`,
                        background: seg.bg,
                        zIndex: seg.kind === 'delay' ? 3 : 2,
                      }}
                      title={seg.title}
                      onClick={(e) => {
                        if (seg.kind === 'flight') {
                          e.stopPropagation();
                        }
                      }}
                    >
                      {seg.kind === 'maint' && isWeek ? <Wrench size={10} /> : seg.label}
                    </div>
                  ))}

                  {!isWeek && cp.reliefNeeded && usedH > 9.5 && (ac.groundedDays || 0) === 0 && (
                    <div
                      className="g-crew-swap mono"
                      style={{ left: `${swapLeft.toFixed(1)}%` }}
                      title={t('crewSwapLbl')}
                    >
                      {cp.setsNeeded >= 3 ? 'E1→E2→E3' : 'E1→E2'}
                    </div>
                  )}

                  <UtcPlayhead isWeek={isWeek} />
                </div>

                <div className="g-util mono">
                  <b>{Math.min(100, Math.round((usedH / 24) * 100))}%</b>
                  <small className="muted">
                    {freeWeekH}
                    {t('ganttHoursFree')}
                  </small>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {assignTarget && (
        <RouteAssignPopover
          aircraftId={assignTarget.aircraftId}
          initialWave={assignTarget.wave}
          anchorLabel={assignTarget.anchorLabel}
          onClose={() => setAssignTarget(null)}
        />
      )}
    </div>
  );
};
