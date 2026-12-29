import React, { useMemo, useState } from 'react';
import { GitBranch, Plus, Trash2, Wrench } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, getAirportSlotLevel, WAVES } from '../../data';
import { computeAircraftCrewPlan } from '../../sim/crew';
import { SimIndexes } from '../../sim/indexes';
import { compileSchedule } from '../../sim/telemetry';
import { getRouteGateMode, getRouteGroundTier, roundTripHours } from '../../sim/turnaround';
import type { AircraftTypeRef, AirportRef, CompiledLeg, RotationPattern, WaveId } from '../../sim/types';
import { getWeekdays } from '../../i18n/i18n';
import { useClock, useSimStore, useT } from '../../store/useSimStore';
import { HubBankHistogram } from '../charts/HubBankHistogram';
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
  const pct = isWeek ? ((dayOfWeek + minute / 1440) / 7) * 100 : (minute / 1440) * 100;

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
 * Interactive Gantt Schedule driven by exact unified `compileSchedule` legs:
 * - Embeds `HubBankHistogram` above timeline
 * - Multi-Leg Rotation Builder (`Triangle` / `Tag-On` / `W-Pattern`)
 * - Live isolated UTC playhead
 * - Clicking an empty idle gap opens `<RouteAssignPopover />`
 */
export const GanttDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const theme = useSimStore((s) => s.theme);
  const lang = useSimStore((s) => s.lang);
  const assignRotation = useSimStore((s) => s.assignRotation);
  const removeRotation = useSimStore((s) => s.removeRotation);
  const toast = useSimStore((s) => s.toast);

  const [mode, setMode] = useState<GanttMode>('daily');
  const [showRotBuilder, setShowRotBuilder] = useState(false);
  const [rotAcId, setRotAcId] = useState('');
  const [rotPattern, setRotPattern] = useState<RotationPattern>('triangle');
  const [rotWave, setRotWave] = useState<WaveId>('morning');
  const [rotRoute1, setRotRoute1] = useState('');
  const [rotRoute2, setRotRoute2] = useState('');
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

  const { indexes, schedule, hubArr, hubDep, hubSlotCap, hubSlotLvl } = useMemo(() => {
    const idx = new SimIndexes();
    const arr = new Array<number>(24).fill(0);
    const dep = new Array<number>(24).fill(0);
    if (!gameState) {
      return { indexes: idx, schedule: null, hubArr: arr, hubDep: dep, hubSlotCap: 20, hubSlotLvl: 1 as const };
    }
    idx.rebuild(gameState);
    const compiled = compileSchedule(
      gameState,
      idx,
      AIRPORT_MAP as unknown as Record<string, AirportRef>,
      AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
    );
    const hub = gameState.airline.hubCode;
    for (const leg of compiled.legs) {
      const depH = Math.floor((((leg.startMin % 1440) + 1440) % 1440) / 60) % 24;
      const arrH = Math.floor((((leg.startMin + leg.legMin) % 1440) + 1440) % 1440 / 60) % 24;
      if (leg.from === hub) dep[depH] += 1;
      if (leg.to === hub) arr[arrH] += 1;
    }
    const hubAp = AIRPORT_MAP[hub];
    const cap = hubAp ? Math.max(4, Math.round((hubAp.slotCap || 16) / 2)) : 20;
    const lvl = hubAp ? getAirportSlotLevel(hubAp) : (1 as const);
    return { indexes: idx, schedule: compiled, hubArr: arr, hubDep: dep, hubSlotCap: cap, hubSlotLvl: lvl };
  }, [gameState]);

  if (!gameState) return null;

  const fleet = gameState.fleet || [];
  const routes = gameState.routes || [];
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

  const handleAddRotation = (e: React.FormEvent) => {
    e.preventDefault();
    const acId = rotAcId || fleet[0]?.id;
    const rIds = [rotRoute1, rotRoute2].filter(Boolean);
    if (!acId || rIds.length < 2) {
      toast('Select an aircraft and 2 routes to build a rotation.', 'warn');
      return;
    }
    assignRotation(acId, {
      pattern: rotPattern === 'custom' ? 'triangle' : rotPattern,
      routeIds: rIds,
      wave: rotWave,
      freqPerDay: 1,
    });
    setShowRotBuilder(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="gantt-toolbar">
        <div className="seg-switch">
          <button type="button" className={!isWeek ? 'active' : ''} onClick={() => setMode('daily')}>
            {t('ganttDaily')}
          </button>
          <button type="button" className={isWeek ? 'active' : ''} onClick={() => setMode('weekly')}>
            {t('ganttWeekly')}
          </button>
        </div>
        <button
          type="button"
          className={`btn xs ${showRotBuilder ? 'primary' : 'ghost'}`}
          onClick={() => setShowRotBuilder((v) => !v)}
        >
          <GitBranch size={12} />
          <span>Rotations</span>
        </button>
        <div className="gantt-legend">
          <span><i className="sw" style={{ background: palette[0] }} />{t('ganttFlight')}</span>
          <span><i className="sw" style={{ background: 'var(--amber)' }} />{t('ganttMaint')}</span>
          <span><i className="sw" style={{ background: 'var(--red)' }} />{t('ganttDelay')}</span>
        </div>
      </div>

      {/* Embedded 24-Hour Hub Bank Histogram */}
      <HubBankHistogram
        airportCode={gameState.airline.hubCode}
        hourlyArrivals={hubArr}
        hourlyDepartures={hubDep}
        hourlySlotCap={hubSlotCap}
        slotLevel={hubSlotLvl}
        height={110}
      />

      {/* Multi-Leg Rotation Builder (Triangle / Tag-On / W-Pattern) */}
      {showRotBuilder && (
        <form className="card" onSubmit={handleAddRotation} style={{ gap: 6 }}>
          <div className="card-title">Multi-Leg Rotation Builder (Triangle / Tag-On / W-Pattern)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <select
              value={rotAcId || fleet[0]?.id || ''}
              onChange={(e) => setRotAcId(e.target.value)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              {fleet.map((ac) => (
                <option key={ac.id} value={ac.id}>
                  {ac.reg} ({AIRCRAFT_MAP[ac.typeId]?.name.replace('Airbus ', '').replace('Boeing ', '')})
                </option>
              ))}
            </select>
            <select
              value={rotPattern}
              onChange={(e) => setRotPattern(e.target.value as RotationPattern)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              <option value="triangle">Triangle (A→B→C→A)</option>
              <option value="tag_on">Tag-On (A→B→C→B→A)</option>
              <option value="w_pattern">ULCC W-Pattern</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6 }}>
            <select
              value={rotRoute1}
              onChange={(e) => setRotRoute1(e.target.value)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              <option value="">Leg 1 route...</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.from} ↔ {r.to}
                </option>
              ))}
            </select>
            <select
              value={rotRoute2}
              onChange={(e) => setRotRoute2(e.target.value)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              <option value="">Leg 2 route...</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.from} ↔ {r.to}
                </option>
              ))}
            </select>
            <button type="submit" className="btn xs ok">
              <Plus size={11} /> Add
            </button>
          </div>
          <div className="wave-bar">
            {WAVES.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`wave-pill${rotWave === w.id ? ' active' : ''}`}
                onClick={() => setRotWave(w.id)}
              >
                {t(w.key)}
              </button>
            ))}
          </div>
        </form>
      )}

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
            const rotations = ac.rotations ?? [];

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
                label: ac.p2fPending
                  ? `P2F CONVERSION (${ac.p2fPending.daysLeft}d)`
                  : `HANGAR REFIT / AOG (${ac.groundedDays}d)`,
                title: `Grounded for ${ac.groundedDays} day(s)`,
                bg: 'var(--amber)',
                kind: 'maint',
              });
            } else if (!isWeek) {
              for (const leg of acLegs) {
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
                  ...wrapSegment(dStart, dWidth, '', `${t('ganttDelay')}: ${ac.lastDelayMin}m`, 'var(--red)', 'delay'),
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
              <div key={ac.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div className="gantt-row">
                  <div className="g-label">
                    <b className="mono">{ac.reg}</b>
                    <small className="muted">
                      {tp.name.replace('Airbus ', '').replace('Boeing ', '')}
                    </small>
                    {rotations.length > 0 && (
                      <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginTop: 1 }}>
                        {rotations.map((rot) => (
                          <span key={rot.id} className="tag blue" style={{ fontSize: 8.5, padding: '0 3px', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                            {rot.pattern === 'triangle' ? '△' : rot.pattern === 'w_pattern' ? 'W' : '→'}
                            <button
                              type="button"
                              onClick={() => removeRotation(ac.id, rot.id)}
                              style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                              title="Remove rotation"
                            >
                              <Trash2 size={8} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className="g-track"
                    onClick={(e) => handleTrackClick(e, ac.id, ac.groundedDays || 0)}
                    style={{ cursor: (ac.groundedDays || 0) > 0 ? 'not-allowed' : 'cell' }}
                    title={(ac.groundedDays || 0) > 0 ? 'Aircraft grounded' : 'Click idle gap to assign a route/wave'}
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
                          if (seg.kind === 'flight') e.stopPropagation();
                        }}
                      >
                        {seg.kind === 'maint' && isWeek ? <Wrench size={10} /> : seg.label}
                      </div>
                    ))}

                    {!isWeek && cp.reliefNeeded && usedH > 9.5 && (ac.groundedDays || 0) === 0 && (
                      <div className="g-crew-swap mono" style={{ left: `${swapLeft.toFixed(1)}%` }} title={t('crewSwapLbl')}>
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
