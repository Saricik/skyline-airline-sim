import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Clock, Plane, Search, X } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, WAVES } from '../../data';
import { computeTurnaroundBreakdown, getRouteGateMode, getRouteGroundTier, MAX_DAILY_H, MAX_DAILY_H_ULH, roundTripHours } from '../../sim/turnaround';
import { SimIndexes } from '../../sim/indexes';
import type { Aircraft, AircraftTypeRef, AirportRef, Route, WaveId } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';

export interface RouteAssignPopoverProps {
  aircraftId: string;
  initialWave?: WaveId;
  /** Optional anchored mode for inline popover vs Gantt modal-style picker */
  anchorLabel?: string;
  /** Replace an existing route on this aircraft (Move Route mode) */
  replaceRouteId?: string | null;
  onClose: () => void;
  onAssigned?: (routeId: string, wave: WaveId) => void;
}

const WAVE_HOURS: Record<WaveId, string> = {
  morning: '07:00',
  midday: '13:00',
  evening: '18:00',
  night: '23:00',
};

/**
 * Single on-demand, searchable Route Assignment Popover.
 * Replaces the legacy F x R <select> dropdown explosion across Fleet cards.
 * Mounted ONLY for the currently clicked aircraft (or idle Gantt gap).
 */
export const RouteAssignPopover: React.FC<RouteAssignPopoverProps> = ({
  aircraftId,
  initialWave = 'morning',
  anchorLabel,
  replaceRouteId = null,
  onClose,
  onAssigned,
}) => {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const isTr = lang === 'tr';
  const gameState = useSimStore((s) => s.gameState);
  const routesById = useSimStore((s) => s.routesById);
  const aircraft = useSimStore((s) => s.aircraftById[aircraftId]);
  const assignAircraft = useSimStore((s) => s.assignAircraft);
  const moveAircraftRoute = useSimStore((s) => s.moveAircraftRoute);
  const toast = useSimStore((s) => s.toast);

  const [query, setQuery] = useState('');
  const [selectedWave, setSelectedWave] = useState<WaveId>(initialWave);
  const [onlyCompatible, setOnlyCompatible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const indexes = useMemo(() => {
    const idx = new SimIndexes();
    if (gameState) idx.rebuild(gameState);
    return idx;
  }, [gameState]);

  const tp = aircraft ? AIRCRAFT_MAP[aircraft.typeId] : undefined;

  const usedHours = useMemo(() => {
    if (!aircraft || !tp || !gameState) return 0;
    let total = 0;
    for (const asg of aircraft.assignments || []) {
      if (replaceRouteId && asg.routeId === replaceRouteId) continue;
      const r = routesById[asg.routeId];
      if (!r) continue;
      const gh = getRouteGroundTier(gameState, r);
      const gm = getRouteGateMode(
        gameState,
        indexes,
        AIRPORT_MAP as unknown as Record<string, AirportRef>,
        r,
      );
      total +=
        roundTripHours(r.distKm, tp as unknown as AircraftTypeRef, aircraft.cabin, gh, gm) *
        asg.freqPerDay;
    }
    return total;
  }, [aircraft, tp, gameState, routesById, indexes, replaceRouteId]);

  const connectedStations = useMemo(() => {
    const set = new Set<string>();
    if (!aircraft) return set;
    for (const asg of aircraft.assignments || []) {
      if (replaceRouteId && asg.routeId === replaceRouteId) continue;
      const r = routesById[asg.routeId];
      if (r) {
        set.add(r.from);
        set.add(r.to);
      }
    }
    return set;
  }, [aircraft, routesById, replaceRouteId]);

  const candidates = useMemo(() => {
    if (!gameState || !aircraft || !tp) return [];
    const q = query.trim().toLowerCase();
    const maxH = tp.rangeKm >= 10000 ? MAX_DAILY_H_ULH : MAX_DAILY_H;

    return (gameState.routes || [])
      .filter((r) => {
        if (replaceRouteId && r.id === replaceRouteId) return false;
        if (!q) return true;
        const fromAp = AIRPORT_MAP[r.from];
        const toAp = AIRPORT_MAP[r.to];
        const hay = `${r.from} ${r.to} ${fromAp?.city ?? ''} ${toAp?.city ?? ''} ${fromAp?.name ?? ''} ${toAp?.name ?? ''}`.toLowerCase();
        return hay.includes(q);
      })
      .map((r: Route) => {
        const fromAp = AIRPORT_MAP[r.from];
        const toAp = AIRPORT_MAP[r.to];
        const fitsRange = r.distKm <= tp.rangeKm;
        const minRwy = Math.min(fromAp?.runwayM ?? 9999, toAp?.runwayM ?? 9999);
        const fitsRunway = minRwy >= tp.minRunwayM;
        const connected = connectedStations.size === 0 || connectedStations.has(r.from) || connectedStations.has(r.to);
        const gh = getRouteGroundTier(gameState, r);
        const gm = getRouteGateMode(
          gameState,
          indexes,
          AIRPORT_MAP as unknown as Record<string, AirportRef>,
          r,
        );
        const ta = computeTurnaroundBreakdown(
          tp as unknown as AircraftTypeRef,
          aircraft.cabin,
          r.distKm,
          gh,
          gm,
        );
        const rtH = roundTripHours(
          r.distKm,
          tp as unknown as AircraftTypeRef,
          aircraft.cabin,
          gh,
          gm,
        );
        const fitsHours = usedHours + rtH <= maxH;
        const curfewWarn = selectedWave === 'night' && Boolean(fromAp?.curfew || toAp?.curfew);
        const grounded = (aircraft.groundedDays || 0) > 0;
        const ok = fitsRange && fitsRunway && connected && fitsHours && !grounded;
        const reason = grounded
          ? 'grounded'
          : !fitsRange
            ? 'rangeExceeded'
            : !fitsRunway
              ? 'runwayTooShort'
              : !connected
                ? 'disconnectedRotation'
                : !fitsHours
                  ? 'hoursExceeded'
                  : null;
        return {
          route: r,
          fromCity: fromAp?.city ?? r.from,
          toCity: toAp?.city ?? r.to,
          rtH,
          taMin: ta.totalMin,
          fitsRange,
          fitsRunway,
          connected,
          fitsHours,
          curfewWarn,
          ok,
          reason,
        };
      })
      .filter((item) => (!onlyCompatible ? true : item.ok))
      .sort((a, b) => Number(b.ok) - Number(a.ok) || a.route.distKm - b.route.distKm);
  }, [gameState, aircraft, tp, query, selectedWave, onlyCompatible, connectedStations, indexes, usedHours, replaceRouteId]);

  if (!aircraft || !tp) return null;

  const maxH = tp.rangeKm >= 10000 ? MAX_DAILY_H_ULH : MAX_DAILY_H;
  const freeH = Math.max(0, maxH - usedHours);

  const handleSelect = (item: (typeof candidates)[number]) => {
    if (!item.ok) {
      toast(item.reason ? t(item.reason) : isTr ? 'Rota atanamaz' : 'Cannot assign route', 'warn');
      return;
    }
    if (replaceRouteId) {
      moveAircraftRoute(aircraft.id, replaceRouteId, item.route.id);
    } else {
      assignAircraft(aircraft.id, item.route.id, 1, selectedWave);
    }
    onAssigned?.(item.route.id, selectedWave);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      style={{ zIndex: 90 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${aircraft.reg} — ${t('addAssignment')}`}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: 460,
          maxHeight: '82dvh',
          padding: 12,
          gap: 8,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="modal-head" style={{ paddingBottom: 6 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <Plane size={14} />
              <span className="mono">{aircraft.reg}</span>
              <span className="muted" style={{ fontWeight: 500 }}>
                {tp.name.replace(/^(Airbus|Boeing)\s+/i, '')}
              </span>
            </h3>
            <div className="small muted mono" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span>{Math.round(tp.rangeKm).toLocaleString()} km max</span>
              <span>·</span>
              <span>{tp.minRunwayM}m {isTr ? 'pist' : 'rwy'}</span>
              <span>·</span>
              <span className={freeH >= 2 ? 'pos' : 'amber-txt'}>
                {freeH.toFixed(1)}{isTr ? 'sa boş' : 'h free'} / {maxH.toFixed(1)}{isTr ? 's' : 'h'}
              </span>
              {anchorLabel ? <span className="tag blue">{anchorLabel}</span> : null}
            </div>
          </div>
          <button type="button" className="icon-btn xs" onClick={onClose} aria-label={t('close')}>
            <X size={14} />
          </button>
        </div>

        {(aircraft.groundedDays || 0) > 0 && (
          <div className="warn-strip small">
            <AlertTriangle size={13} />
            <span>
              {isTr
                ? `${aircraft.groundedDays} gün yerde (hangar yenileme / bakım)`
                : `Grounded for ${aircraft.groundedDays}d (hangar refit / maintenance)`}
            </span>
          </div>
        )}

        {!replaceRouteId && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
            <span className="small muted" style={{ fontWeight: 600 }}>{isTr ? 'Dalga' : 'Wave'}</span>
            <div className="wave-bar">
              {WAVES.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={`wave-pill${selectedWave === w.id ? ' active' : ''}${selectedWave === w.id && !w.curfewSafe ? ' warn' : ''}`}
                  onClick={() => setSelectedWave(w.id)}
                  title={`${WAVE_HOURS[w.id]} UTC`}
                >
                  {t(w.key)} ({WAVE_HOURS[w.id]})
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isTr ? 'Ara: IST, İzmir, LHR...' : 'Search IST, London, LHR...'}
              style={{ paddingLeft: 28 }}
            />
          </div>
          <button
            type="button"
            className={`chip-btn${onlyCompatible ? ' active' : ''}`}
            onClick={() => setOnlyCompatible((v) => !v)}
          >
            {isTr ? 'Uyumlu' : 'Compatible'}
          </button>
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 160,
            maxHeight: 340,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            paddingRight: 2,
          }}
        >
          {candidates.length === 0 ? (
            <div className="empty-state small">
              {gameState?.routes.length
                ? isTr
                  ? 'Eşleşen rota yok.'
                  : 'No matching routes.'
                : t('noRoutes')}
            </div>
          ) : (
            candidates.map((item) => (
              <button
                key={item.route.id}
                type="button"
                onClick={() => handleSelect(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  textAlign: 'left',
                  width: '100%',
                  padding: '7px 9px',
                  borderRadius: 4,
                  border: `1px solid ${item.ok ? 'var(--border)' : 'var(--border)'}`,
                  background: item.ok ? 'var(--bg-card)' : 'var(--bg-subtle)',
                  opacity: item.ok ? 1 : 0.62,
                  cursor: item.ok ? 'pointer' : 'not-allowed',
                  color: 'var(--text)',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    {item.ok ? (
                      <Check size={12} style={{ color: 'var(--green)', flexShrink: 0 }} />
                    ) : (
                      <X size={12} style={{ color: 'var(--red)', flexShrink: 0 }} />
                    )}
                    <span className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
                      {item.route.from} ↔ {item.route.to}
                    </span>
                    <span className="small muted mono">
                      {Math.round(item.route.distKm).toLocaleString()} km
                    </span>
                    {item.curfewWarn && (
                      <span className="tag amber" title={t('waveCurfewWarn')}>
                        {isTr ? 'Gece Yasağı' : 'Curfew'}
                      </span>
                    )}
                  </div>
                  <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.fromCity} – {item.toCity}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="small mono" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
                    <Clock size={11} className="muted" />
                    <b>{item.rtH.toFixed(1)}{isTr ? 'sa' : 'h'}</b>
                    <span className="muted">({item.taMin}{isTr ? 'dk TA' : 'm TA'})</span>
                  </div>
                  {item.ok ? (
                    <span className="tag green">{isTr ? 'Uygun' : 'OK'}</span>
                  ) : (
                    <span className="tag low">
                      {item.reason === 'rangeExceeded'
                        ? isTr ? 'Menzil' : 'Range'
                        : item.reason === 'runwayTooShort'
                          ? isTr ? 'Pist' : 'Runway'
                          : item.reason === 'disconnectedRotation'
                            ? isTr ? 'İstasyon' : 'Station'
                            : item.reason === 'hoursExceeded'
                              ? isTr ? '24s Sınır' : '24h Cap'
                              : isTr ? 'Yerde' : 'Grounded'}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
