import React, { useMemo, useState } from 'react';
import { GitBranch, Plus, Trash2, Wrench } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, getAirportSlotLevel, WAVES } from '../../data';
import { computeAircraftCrewPlan } from '../../sim/crew';
import { SimIndexes } from '../../sim/indexes';
import { compileSchedule } from '../../sim/telemetry';
import { formatHour24, splitBlock24h } from '../../sim/timetable';
import { getRouteGateMode, getRouteGroundTier, roundTripHours } from '../../sim/turnaround';
import type { AircraftTypeRef, AirportRef, CompiledLeg, RotationPattern, WaveId } from '../../sim/types';
import { getWeekdays } from '../../i18n/i18n';
import { useClock, useSimStore, useT } from '../../store/useSimStore';
import { HubBankHistogram } from '../charts/HubBankHistogram';

type GanttMode = 'daily' | 'weekly';

const HOURS = ['00', '04', '08', '12', '16', '20', '24'];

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
  startHour: number,
  durationH: number,
  label: string,
  title: string,
  bg: string,
  kind: 'flight' | 'maint' | 'delay',
  leg?: CompiledLeg,
): Segment[] {
  const parts = splitBlock24h(startHour, durationH);
  const out: Segment[] = [];
  let labelPlaced = false;
  for (const part of parts) {
    const leftPct = (part.start / 24) * 100;
    const widthPct = ((part.end - part.start) / 24) * 100;
    if (widthPct <= 0.12) continue;
    const showLabel = !labelPlaced && widthPct > 7.5;
    if (showLabel) labelPlaced = true;
    out.push({
      leftPct,
      widthPct,
      label: showLabel ? label : '',
      title,
      bg,
      kind,
      leg,
    });
  }
  return out;
}

/**
 * Interactive Gantt Schedule driven by exact unified `compileSchedule` legs:
 * - Embeds `HubBankHistogram` above timeline
 * - Multi-Leg Rotation Builder (`Triangle` / `Tag-On` / `W-Pattern`)
 * - Live isolated UTC playhead
 * - Fixed daily (24h) vs weekly (168h) idle hours calculation
 * - Clicking an empty idle gap opens Route Studio preselecting the aircraft
 */
export const GanttDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const theme = useSimStore((s) => s.theme);
  const lang = useSimStore((s) => s.lang);
  const assignRotation = useSimStore((s) => s.assignRotation);
  const removeRotation = useSimStore((s) => s.removeRotation);
  const openModal = useSimStore((s) => s.openModal);
  const toast = useSimStore((s) => s.toast);

  const [mode, setMode] = useState<GanttMode>('daily');
  const [showRotBuilder, setShowRotBuilder] = useState(false);
  const [rotAcId, setRotAcId] = useState('');
  const [rotPattern, setRotPattern] = useState<RotationPattern>('triangle');
  const [rotWave, setRotWave] = useState<WaveId>('morning');
  const [rotRoute1, setRotRoute1] = useState('');
  const [rotRoute2, setRotRoute2] = useState('');

  const isTr = lang === 'tr';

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
      const arrH = Math.floor(((((leg.startMin + leg.legMin) % 1440) + 1440) % 1440) / 60) % 24;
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

  const handleTrackClick = (aircraftId: string, groundedDays: number) => {
    if (groundedDays > 0) return;
    openModal('routeStudio', { preselectAircraftId: aircraftId });
  };

  const handleAddRotation = (e: React.FormEvent) => {
    e.preventDefault();
    const acId = rotAcId || fleet[0]?.id;
    const rIds = [rotRoute1, rotRoute2].filter(Boolean);
    if (!acId || rIds.length < 2) {
      toast(
        isTr
          ? 'Rotasyon oluşturmak için 1 uçak ve 2 rota seçin.'
          : 'Select an aircraft and 2 routes to build a rotation.',
        'warn',
      );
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
          <span>{isTr ? 'Rotasyonlar' : 'Rotations'}</span>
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
          <div className="card-title">
            {isTr
              ? 'Çok Bacaklı Rotasyon Oluşturucu (Üçgen / Tag-On / W-Desen)'
              : 'Multi-Leg Rotation Builder (Triangle / Tag-On / W-Pattern)'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <select
              value={rotAcId || fleet[0]?.id || ''}
              onChange={(e) => setRotAcId(e.target.value)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              {fleet.map((ac) => (
                <option key={ac.id} value={ac.id}>
                  {ac.reg} ({AIRCRAFT_MAP[ac.typeId]?.name.replace(/^(Airbus|Boeing)\s+/i, '')})
                </option>
              ))}
            </select>
            <select
              value={rotPattern}
              onChange={(e) => setRotPattern(e.target.value as RotationPattern)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              <option value="triangle">{isTr ? 'Üçgen (A→B→C→A)' : 'Triangle (A→B→C→A)'}</option>
              <option value="tag_on">{isTr ? 'Bağlantılı Tag-On (A→B→C→B→A)' : 'Tag-On (A→B→C→B→A)'}</option>
              <option value="w_pattern">{isTr ? 'ULCC W-Deseni' : 'ULCC W-Pattern'}</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6 }}>
            <select
              value={rotRoute1}
              onChange={(e) => setRotRoute1(e.target.value)}
              style={{ fontSize: 11, padding: '4px 6px' }}
            >
              <option value="">{isTr ? '1. bacak rota...' : 'Leg 1 route...'}</option>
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
              <option value="">{isTr ? '2. bacak rota...' : 'Leg 2 route...'}</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.from} ↔ {r.to}
                </option>
              ))}
            </select>
            <button type="submit" className="btn xs ok">
              <Plus size={11} /> {isTr ? 'Ekle' : 'Add'}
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

            let dailyUsedH = 0;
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
              dailyUsedH +=
                roundTripHours(r.distKm, tp as unknown as AircraftTypeRef, ac.cabin, gh, gm) *
                asg.freqPerDay;
            }
            const dailyIdleH = Math.max(0, 24 - dailyUsedH);
            const weeklyUsedH = dailyUsedH * 7;
            const weeklyIdleH = Math.max(0, 168 - weeklyUsedH);
            const idleText = isWeek
              ? isTr
                ? `${Math.round(weeklyIdleH)}sa boşta / 168s`
                : `${Math.round(weeklyIdleH)}h free / 168h`
              : isTr
                ? `${dailyIdleH.toFixed(1)}sa boşta / 24s`
                : `${dailyIdleH.toFixed(1)}h free / 24h`;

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
                  ? isTr
                    ? `P2F DÖNÜŞÜM (${ac.p2fPending.daysLeft}g)`
                    : `P2F CONVERSION (${ac.p2fPending.daysLeft}d)`
                  : isTr
                    ? `HANGAR / AOG (${ac.groundedDays}g)`
                    : `HANGAR REFIT / AOG (${ac.groundedDays}d)`,
                title: isTr
                  ? `${ac.groundedDays} gün yerde`
                  : `Grounded for ${ac.groundedDays} day(s)`,
                bg: 'var(--amber)',
                kind: 'maint',
              });
            } else if (!isWeek) {
              for (const leg of acLegs) {
                const startH = (((leg.startMin % 1440) + 1440) % 1440) / 60;
                const durH = Math.min(24, Math.max(0.05, leg.legMin / 60));
                const endLabel = formatHour24(startH + durH);
                const endStr = isTr ? endLabel : endLabel.replace('(+1g)', '(+1d)');
                const lbl = `${leg.from}-${leg.to}`;
                const ttl = `${leg.callsign}: ${leg.from} → ${leg.to} (${formatHour24(startH)}–${endStr} UTC)`;
                segments.push(
                  ...wrapSegment(startH, durH, lbl, ttl, getRouteColor(leg.routeId), 'flight', leg),
                );
              }

              if ((ac.lastDelayMin || 0) > 0 && acLegs.length > 0) {
                const lastLeg = acLegs[acLegs.length - 1];
                const dStartH = ((((lastLeg.startMin + lastLeg.legMin) % 1440) + 1440) % 1440) / 60;
                const dDurH = Math.max(0.28, ac.lastDelayMin / 60);
                segments.push(
                  ...wrapSegment(
                    dStartH,
                    dDurH,
                    '',
                    `${t('ganttDelay')}: ${ac.lastDelayMin}${isTr ? 'dk' : 'm'}`,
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
                    title: isTr ? 'Haftalık hat bakımı' : 'Weekly line maintenance',
                    bg: 'var(--amber)',
                    kind: 'maint',
                  });
                }
                const fp = Math.min(0.95, dailyUsedH / 24);
                if (fp > 0) {
                  const lo = isM ? dw * 0.34 : 0.4;
                  const av = Math.max(0.5, dw - lo - 0.5);
                  const bw = Math.max(av * 0.36, av * fp);
                  segments.push({
                    leftPct: bl + lo,
                    widthPct: bw,
                    label: bw > 4.6 ? `${Math.round(fp * 100)}%` : '',
                    title: isTr
                      ? `%${Math.round(fp * 100)} kullanım (${dailyUsedH.toFixed(1)}sa/g)`
                      : `${Math.round(fp * 100)}% utilized (${dailyUsedH.toFixed(1)}h/d)`,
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
                      {tp.name.replace(/^(Airbus|Boeing)\s+/i, '')}
                    </small>
                    {rotations.length > 0 && (
                      <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginTop: 1 }}>
                        {rotations.map((rot) => (
                          <span
                            key={rot.id}
                            className="tag blue"
                            style={{ fontSize: 8.5, padding: '0 3px', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                          >
                            {rot.pattern === 'triangle' ? '△' : rot.pattern === 'w_pattern' ? 'W' : '→'}
                            <button
                              type="button"
                              onClick={() => removeRotation(ac.id, rot.id)}
                              style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                              title={isTr ? 'Rotasyonu kaldır' : 'Remove rotation'}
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
                    onClick={() => handleTrackClick(ac.id, ac.groundedDays || 0)}
                    style={{ cursor: (ac.groundedDays || 0) > 0 ? 'not-allowed' : 'cell' }}
                    title={
                      (ac.groundedDays || 0) > 0
                        ? isTr
                          ? 'Uçak yerde'
                          : 'Aircraft grounded'
                        : isTr
                          ? 'Rota & çizelge eklemek için boş alana tıklayın'
                          : 'Click idle gap to open Route Studio for this aircraft'
                    }
                  >
                    {!isWeek && (
                      <>
                        <div className="g-night-band" style={{ left: '0%', width: '25%' }} />
                        <div className="g-night-band" style={{ left: `${(22 / 24) * 100}%`, width: `${(2 / 24) * 100}%` }} />
                      </>
                    )}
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
                            if (seg.leg?.routeId) {
                              openModal('routeStudio', { editRouteId: seg.leg.routeId });
                            }
                          }
                        }}
                      >
                        {seg.kind === 'maint' && isWeek ? <Wrench size={10} /> : seg.label}
                      </div>
                    ))}

                    {!isWeek && cp.reliefNeeded && dailyUsedH > 9.5 && (ac.groundedDays || 0) === 0 && (
                      <div className="g-crew-swap mono" style={{ left: `${swapLeft.toFixed(1)}%` }} title={t('crewSwapLbl')}>
                        {cp.setsNeeded >= 3 ? 'E1→E2→E3' : 'E1→E2'}
                      </div>
                    )}

                    <UtcPlayhead isWeek={isWeek} />
                  </div>

                  <div className="g-util mono">
                    <b>{Math.min(100, Math.round((dailyUsedH / 24) * 100))}%</b>
                    <small className="muted" style={{ fontSize: 8.6, lineHeight: 1.15, whiteSpace: 'nowrap' }}>
                      {idleText}
                    </small>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
