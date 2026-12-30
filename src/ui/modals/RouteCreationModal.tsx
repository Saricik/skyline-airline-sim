import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Minus,
  Plane,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AIRCRAFT_MAP,
  AIRPORTS,
  AIRPORT_MAP,
  getAirportSlotLevel,
  getHsrCorridor,
  type Airport,
} from '../../data';
import { formatFamilyName, searchAirportsSmart } from '../../data/search';
import { getBaseCargoDemandTon, getBaseDemand, getReferenceFares } from '../../sim/demand';
import { haversineKm } from '../../sim/geo';
import { roundTripHours } from '../../sim/turnaround';
import type { Aircraft, AircraftTypeRef } from '../../sim/types';
import { fmtCompactMoney, fmtDist, fmtMoney, fmtNum } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import type {
  AircraftTimetableBlock,
  AircraftTimetableInfo,
  RouteFaresPayload,
  RouteTimetableAllocation,
  RouteTimetableFrequencyPoint,
} from '../../worker/protocol';

export interface RouteCreationModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

interface DraftAllocation {
  freq: number;
  departureHours: number[];
  replaceRouteId?: string;
}

const DEFAULT_DEPARTURE_HOURS = [6, 10, 14, 18, 21, 1, 8, 12, 16, 20];
const QUICK_HOUR_CHIPS = [6, 9, 12, 15, 18, 21];

function defaultHoursForFreq(freq: number, occupied: Array<{ start: number; end: number }> = [], rtH = 3.5): number[] {
  const n = Math.max(0, Math.min(8, Math.round(freq)));
  if (n === 0) return [];
  const candidates = [6, 9, 12, 15, 18, 21, 7, 11, 14, 17, 20, 22, 4, 2];
  const chosen: number[] = [];
  const overlaps = (h: number) => {
    const end = h + rtH;
    for (const b of occupied) {
      if (Math.max(h, b.start) < Math.min(end, b.end)) return true;
      if (end > 24 && Math.max(0, b.start) < Math.min(end - 24, b.end)) return true;
    }
    for (const c of chosen) {
      const cEnd = c + rtH;
      if (Math.max(h, c) < Math.min(end, cEnd)) return true;
      if (Math.abs(h - c) < Math.min(rtH * 0.9, 2)) return true;
    }
    return false;
  };
  for (const h of candidates) {
    if (chosen.length >= n) break;
    if (!overlaps(h)) chosen.push(h);
  }
  for (let i = chosen.length; i < n; i++) {
    const h = DEFAULT_DEPARTURE_HOURS[i % DEFAULT_DEPARTURE_HOURS.length];
    chosen.push(h);
  }
  return chosen.sort((a, b) => a - b);
}

function fmtHour(h: number): string {
  const norm = ((Math.round(h) % 24) + 24) % 24;
  return `${String(norm).padStart(2, '0')}:00`;
}

function fmtDuration(hours: number): string {
  const totalMin = Math.max(1, Math.round(hours * 60));
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  return mm > 0 ? `${hh}s ${mm}dk` : `${hh}s`;
}

function fmtDurationEn(hours: number): string {
  const totalMin = Math.max(1, Math.round(hours * 60));
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  return mm > 0 ? `${hh}h ${mm}m` : `${hh}h`;
}

function localizeReason(reason: string | undefined, lang: 'tr' | 'en'): string {
  if (!reason) return lang === 'tr' ? 'Uyumsuz' : 'Incompatible';
  const low = reason.toLowerCase();
  if (low.includes('range') || low.includes('menzil')) return lang === 'tr' ? 'Menzil yetersiz' : 'Insufficient range';
  if (low.includes('runway') || low.includes('pist')) return lang === 'tr' ? 'Pist kısa' : 'Runway too short';
  if (low.includes('cargo') || low.includes('freight') || low.includes('kargo')) return lang === 'tr' ? 'Kargo uçağı' : 'Freighter only';
  if (low.includes('ground') || low.includes('maint') || low.includes('bakım') || low.includes('yerde')) {
    return lang === 'tr' ? 'Bakımda / Yerde' : 'Grounded / Maint';
  }
  return reason;
}

function AirportPicker({
  label,
  code,
  onSelect,
  excludeCode,
  lang,
}: {
  label: string;
  code: string;
  onSelect: (code: string) => void;
  excludeCode?: string;
  lang: 'tr' | 'en';
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const ap: Airport | undefined = code ? AIRPORT_MAP[code] : undefined;

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [open]);

  const results = useMemo(() => {
    const list = searchAirportsSmart(AIRPORTS, query, 12);
    return excludeCode ? list.filter((x) => x.code !== excludeCode).slice(0, 10) : list.slice(0, 10);
  }, [query, excludeCode]);

  const slotLv = ap ? getAirportSlotLevel(ap) : null;

  return (
    <div ref={wrapRef} style={{ position: 'relative', minWidth: 0, flex: 1 }}>
      <div className="muted" style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', marginBottom: 3 }}>
        {label}
      </div>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '7px 9px',
          borderRadius: 6,
          border: '1px solid var(--border-strong)',
          background: 'var(--bg-card)',
          color: 'var(--text)',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ minWidth: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <b className="mono" style={{ fontSize: 13 }}>
              {ap ? ap.code : '—'}
            </b>
            {slotLv && (
              <span
                className={`tag mono ${slotLv === 3 ? 'low' : slotLv === 2 ? 'amber' : 'green'}`}
                style={{ fontSize: 8.5, padding: '0 4px' }}
              >
                L{slotLv}
              </span>
            )}
          </div>
          <div className="muted" style={{ fontSize: 10.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {ap ? `${ap.city} · ${ap.name}` : lang === 'tr' ? 'Havalimanı seç...' : 'Select airport...'}
          </div>
        </div>
        <Search size={13} className="muted" style={{ flexShrink: 0 }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: 4,
            zIndex: 40,
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-strong)',
            borderRadius: 8,
            boxShadow: '0 12px 28px rgba(0,0,0,0.28)',
            padding: 6,
            minWidth: 230,
          }}
        >
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'tr' ? 'IATA, şehir veya meydan (ADB, IST)...' : 'IATA, city or airport (ADB, IST)...'}
            style={{ width: '100%', marginBottom: 5, fontSize: 11.5 }}
          />
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {results.length === 0 ? (
              <div className="muted small" style={{ padding: 8, textAlign: 'center' }}>
                {lang === 'tr' ? 'Sonuç bulunamadı.' : 'No airports found.'}
              </div>
            ) : (
              results.map((r) => {
                const lv = getAirportSlotLevel(r);
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => {
                      onSelect(r.code);
                      setOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '6px 7px',
                      borderRadius: 5,
                      border: 'none',
                      background: r.code === code ? 'var(--accent-soft)' : 'transparent',
                      color: 'var(--text)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: 11,
                    }}
                  >
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <b className="mono">{r.code}</b> — {r.city}
                      <div className="muted" style={{ fontSize: 9.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.name} · {r.country}
                      </div>
                    </div>
                    <span className={`tag mono ${lv === 3 ? 'low' : lv === 2 ? 'amber' : 'green'}`} style={{ fontSize: 8.5, flexShrink: 0 }}>
                      L{lv}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FrequencyProfitChart({
  curve,
  activeFreq,
  lang,
}: {
  curve: RouteTimetableFrequencyPoint[];
  activeFreq: number;
  lang: 'tr' | 'en';
}) {
  const w = 360;
  const h = 152;
  const padL = 44;
  const padR = 34;
  const padT = 22;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  if (!curve.length) {
    return (
      <div
        className="muted small"
        style={{
          height: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-subtle)',
          borderRadius: 6,
          border: '1px dashed var(--border)',
        }}
      >
        {lang === 'tr' ? 'Frekans eğrisi hesaplanıyor…' : 'Calculating frequency curve…'}
      </div>
    );
  }

  const nets = curve.map((p) => p.net);
  const minNet = Math.min(0, ...nets);
  const maxNet = Math.max(5000, ...nets);
  const span = Math.max(10000, maxNet - minNet);

  const xFor = (i: number) => (curve.length > 1 ? padL + (i / (curve.length - 1)) * plotW : padL + plotW / 2);
  const yNet = (v: number) => padT + plotH - ((v - minNet) / span) * plotH;
  const yLf = (lf: number) => padT + plotH - (Math.max(0, Math.min(100, lf)) / 100) * plotH;
  const zeroY = yNet(0);

  const profitPath = curve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yNet(p.net).toFixed(1)}`).join(' ');
  const lfPath = curve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yLf(p.lfPct).toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      style={{
        width: '100%',
        height: 'auto',
        display: 'block',
        background: 'var(--bg-subtle)',
        borderRadius: 6,
        border: '1px solid var(--border)',
      }}
      role="img"
      aria-label={lang === 'tr' ? 'Frekansa göre kâr ve doluluk eğrisi' : 'Profit and Load Factor vs Frequency'}
    >
      {/* Legend */}
      <circle cx={padL} cy={10} r={3} fill="var(--green)" />
      <text x={padL + 6} y={13} fill="var(--text-muted)" fontSize={8.5} fontWeight={700}>
        {lang === 'tr' ? 'Günlük Net Kâr' : 'Daily Net Profit'}
      </text>
      <circle cx={padL + 108} cy={10} r={3} fill="var(--accent)" />
      <text x={padL + 114} y={13} fill="var(--text-muted)" fontSize={8.5} fontWeight={700}>
        {lang === 'tr' ? 'Doluluk %' : 'Load Factor %'}
      </text>

      {/* Zero line */}
      <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3 3" />
      <text x={padL - 4} y={yNet(maxNet) + 3} textAnchor="end" fill="var(--text-muted)" fontSize={8} fontFamily="Consolas, monospace">
        {fmtCompactMoney(maxNet)}
      </text>
      <text x={padL - 4} y={zeroY + 3} textAnchor="end" fill="var(--text-muted)" fontSize={8} fontFamily="Consolas, monospace">
        $0
      </text>
      {minNet < 0 && (
        <text x={padL - 4} y={yNet(minNet) + 3} textAnchor="end" fill="var(--red)" fontSize={8} fontFamily="Consolas, monospace">
          {fmtCompactMoney(minNet)}
        </text>
      )}
      <text x={w - padR + 4} y={padT + 4} fill="var(--accent)" fontSize={7.8} fontFamily="Consolas, monospace">
        100%
      </text>
      <text x={w - padR + 4} y={padT + plotH + 2} fill="var(--accent)" fontSize={7.8} fontFamily="Consolas, monospace">
        0%
      </text>

      {/* Active frequency highlight column */}
      {curve.map((p, i) => {
        if (Math.round(p.freq) !== Math.round(activeFreq)) return null;
        const cx = xFor(i);
        return (
          <rect
            key={`hl-${p.freq}`}
            x={cx - 14}
            y={padT - 2}
            width={28}
            height={plotH + 4}
            fill="var(--accent-soft)"
            rx={4}
          />
        );
      })}

      {/* Curves */}
      <path d={lfPath} fill="none" stroke="var(--accent)" strokeWidth={1.6} strokeDasharray="4 3" opacity={0.85} />
      <path d={profitPath} fill="none" stroke="var(--green)" strokeWidth={2.2} strokeLinejoin="round" />

      {/* Data points */}
      {curve.map((p, i) => {
        const cx = xFor(i);
        const cyNet = yNet(p.net);
        const cyLf = yLf(p.lfPct);
        const isActive = Math.round(p.freq) === Math.round(activeFreq);
        return (
          <g key={p.freq}>
            <circle cx={cx} cy={cyLf} r={isActive ? 3.5 : 2} fill="var(--accent)" />
            <circle
              cx={cx}
              cy={cyNet}
              r={isActive ? 5.2 : 3}
              fill={p.net >= 0 ? 'var(--green)' : 'var(--red)'}
              stroke={isActive ? 'var(--bg-card)' : 'none'}
              strokeWidth={isActive ? 1.8 : 0}
            />
            {isActive && (
              <text
                x={cx}
                y={Math.max(padT + 8, cyNet - 9)}
                textAnchor="middle"
                fill={p.net >= 0 ? 'var(--green)' : 'var(--red)'}
                fontSize={8.5}
                fontWeight={800}
                fontFamily="Consolas, monospace"
              >
                {p.net >= 0 ? '+' : ''}
                {fmtCompactMoney(p.net)}
              </text>
            )}
            <text
              x={cx}
              y={h - 9}
              textAnchor="middle"
              fill={isActive ? 'var(--text)' : 'var(--text-muted)'}
              fontSize={9}
              fontWeight={isActive ? 800 : 600}
              fontFamily="Consolas, monospace"
            >
              {p.freq}x
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function RouteCreationModal({ payload, onClose }: RouteCreationModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const previewSlice = useSimStore((s) => s.routeTimetablePreview);
  const previewRouteTimetable = useSimStore((s) => s.previewRouteTimetable);
  const openRouteWithTimetable = useSimStore((s) => s.openRouteWithTimetable);
  const updateRouteTimetable = useSimStore((s) => s.updateRouteTimetable);
  const requestFifthFreedom = useSimStore((s) => s.requestFifthFreedom);
  const toast = useSimStore((s) => s.toast);

  const editRouteId = typeof payload?.editRouteId === 'string' ? payload.editRouteId : null;
  const editRoute = useMemo(
    () => (editRouteId ? gameState?.routes.find((r) => r.id === editRouteId) ?? null : null),
    [editRouteId, gameState?.routes],
  );
  const isEditMode = Boolean(editRoute);
  const preselectAircraftId = typeof payload?.preselectAircraftId === 'string' ? payload.preselectAircraftId : null;

  const hubCode = gameState?.airline.hubCode ?? 'IST';
  const [fromCode, setFromCode] = useState<string>(
    () => editRoute?.from || (typeof payload?.fromCode === 'string' ? payload.fromCode : hubCode),
  );
  const [toCode, setToCode] = useState<string>(() => {
    if (editRoute) return editRoute.to;
    if (typeof payload?.toCode === 'string') return payload.toCode;
    return hubCode === 'IST' ? 'ADB' : 'IST';
  });

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const fromAp = fromCode ? AIRPORT_MAP[fromCode] : undefined;
  const toAp = toCode ? AIRPORT_MAP[toCode] : undefined;
  const distKm = useMemo(() => {
    if (!fromAp || !toAp || fromAp.code === toAp.code) return 0;
    return Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));
  }, [fromAp, toAp]);

  const localRefFares = useMemo<RouteFaresPayload>(
    () => (distKm > 0 ? getReferenceFares(distKm) : { eco: 120, biz: 310, first: 530 }),
    [distKm],
  );

  const localDemand = useMemo(() => {
    if (!fromAp || !toAp || distKm <= 0) return null;
    try {
      return getBaseDemand(
        fromCode,
        toCode,
        AIRPORT_MAP as unknown as Parameters<typeof getBaseDemand>[2],
      );
    } catch {
      return null;
    }
  }, [fromAp, toAp, fromCode, toCode, distKm]);

  const localCargoTon = useMemo(() => {
    if (!fromAp || !toAp || distKm <= 0) return 0;
    try {
      return getBaseCargoDemandTon(
        fromCode,
        toCode,
        AIRPORT_MAP as unknown as Parameters<typeof getBaseCargoDemandTon>[2],
      );
    } catch {
      return 0;
    }
  }, [fromAp, toAp, fromCode, toCode, distKm]);

  const hsrLocal = useMemo(() => (fromCode && toCode ? getHsrCorridor(fromCode, toCode) : undefined), [fromCode, toCode]);

  const [fares, setFares] = useState<RouteFaresPayload>(() => editRoute?.fares ?? localRefFares);
  const [farePreset, setFarePreset] = useState<'ulcc' | 'std' | 'prem' | 'custom'>(() => (editRoute ? 'custom' : 'std'));
  const [showFineFares, setShowFineFares] = useState(false);

  // Sync default fares when corridor changes in create mode
  useEffect(() => {
    if (isEditMode) return;
    if (distKm <= 0) return;
    const mult = farePreset === 'ulcc' ? 0.82 : farePreset === 'prem' ? 1.15 : 1.0;
    if (farePreset !== 'custom') {
      setFares({
        eco: Math.max(25, Math.round(localRefFares.eco * mult)),
        biz: Math.max(60, Math.round(localRefFares.biz * mult)),
        first: Math.max(110, Math.round(localRefFares.first * mult)),
      });
    }
  }, [distKm, localRefFares, farePreset, isEditMode]);

  // Allocations map keyed by aircraftId
  const [draftAlloc, setDraftAlloc] = useState<Record<string, DraftAllocation>>(() => {
    const init: Record<string, DraftAllocation> = {};
    if (!gameState) return init;
    if (editRoute) {
      for (const ac of gameState.fleet) {
        const asg = ac.assignments.find((a) => a.routeId === editRoute.id);
        if (asg && asg.freqPerDay > 0) {
          init[ac.id] = {
            freq: asg.freqPerDay,
            departureHours:
              asg.departureHours && asg.departureHours.length
                ? [...asg.departureHours]
                : defaultHoursForFreq(asg.freqPerDay),
          };
        }
      }
    } else if (preselectAircraftId) {
      init[preselectAircraftId] = {
        freq: 1,
        departureHours: [7],
      };
    } else {
      // Auto-select first idle compatible aircraft at 1x on open so user immediately sees live preview!
      const idle = gameState.fleet.find((ac) => {
        if (ac.groundedDays > 0 || ac.assignments.length > 0) return false;
        const tp = AIRCRAFT_MAP[ac.typeId];
        if (!tp || tp.isFreighter) return false;
        if (distKm > 0 && tp.rangeKm < distKm) return false;
        if (fromAp && tp.minRunwayM > fromAp.runwayM) return false;
        if (toAp && tp.minRunwayM > toAp.runwayM) return false;
        return true;
      });
      if (idle) {
        init[idle.id] = { freq: 1, departureHours: [7] };
      }
    }
    return init;
  });

  // Track which aircraft slot index is selected for quick hour editing
  const [activeSlotEdit, setActiveSlotEdit] = useState<{ acId: string; slotIdx: number } | null>(null);

  const allocationPayload = useMemo<RouteTimetableAllocation[]>(() => {
    const out: RouteTimetableAllocation[] = [];
    for (const [aircraftId, val] of Object.entries(draftAlloc)) {
      if (val.freq <= 0) continue;
      out.push({
        aircraftId,
        freq: val.freq,
        departureHours: val.departureHours.slice(0, Math.max(1, Math.round(val.freq))),
        ...(val.replaceRouteId ? { replaceRouteId: val.replaceRouteId } : {}),
      });
    }
    return out;
  }, [draftAlloc]);

  // Debounced live worker preview call (150ms)
  const debounceRef = useRef<number | null>(null);
  useEffect(() => {
    if (!fromCode || !toCode || fromCode === toCode || distKm <= 0) return;
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      previewRouteTimetable({
        fromCode,
        toCode,
        fares,
        allocations: allocationPayload,
      });
    }, 150);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [fromCode, toCode, distKm, fares, allocationPayload, previewRouteTimetable]);

  const previewData =
    previewSlice && previewSlice.fromCode === fromCode && previewSlice.toCode === toCode
      ? previewSlice.data
      : null;

  const timetableByAcId = useMemo(() => {
    const map = new Map<string, AircraftTimetableInfo>();
    if (previewData?.aircraftTimetables) {
      for (const info of previewData.aircraftTimetables) {
        map.set(info.aircraftId, info);
      }
    }
    return map;
  }, [previewData]);

  // Build route profit lookup from live gameState for instant local rendering before worker returns
  const routeMap = useMemo(() => {
    const m = new Map<string, { label: string; profit: number }>();
    for (const r of gameState?.routes ?? []) {
      m.set(r.id, {
        label: `${r.from}↔${r.to}`,
        profit: r.lastDayStats?.profit ?? 0,
      });
    }
    return m;
  }, [gameState?.routes]);

  // Evaluate and sort ALL player aircraft: compatible idle -> compatible with free hours -> compatible busy -> incompatible
  const sortedFleet = useMemo(() => {
    const fleet = gameState?.fleet ?? [];
    const items = fleet.map((ac: Aircraft) => {
      const tp = AIRCRAFT_MAP[ac.typeId] as unknown as AircraftTypeRef | undefined;
      const workerInfo = timetableByAcId.get(ac.id);
      const localRtH =
        tp && distKm > 0
          ? roundTripHours(distKm, tp, ac.cabin, 'standard', 'contact')
          : 0;

      // Determine compatibility
      let compatible = true;
      let reason: string | undefined;
      if (workerInfo) {
        compatible = workerInfo.compatible;
        reason = workerInfo.reason;
      } else if (!tp) {
        compatible = false;
        reason = lang === 'tr' ? 'Bilinmeyen tip' : 'Unknown type';
      } else if (ac.groundedDays > 0) {
        compatible = false;
        reason = lang === 'tr' ? 'Bakımda / Yerde' : 'Grounded';
      } else if (distKm > 0 && tp.rangeKm < distKm) {
        compatible = false;
        reason = lang === 'tr' ? 'Menzil yetersiz' : 'Insufficient range';
      } else if (fromAp && tp.minRunwayM > fromAp.runwayM) {
        compatible = false;
        reason = lang === 'tr' ? `${fromAp.code} pist kısa` : `${fromAp.code} runway short`;
      } else if (toAp && tp.minRunwayM > toAp.runwayM) {
        compatible = false;
        reason = lang === 'tr' ? `${toAp.code} pist kısa` : `${toAp.code} runway short`;
      } else if (tp.isFreighter && !editRoute?.lastDayStats?.isCargoOnly) {
        compatible = false;
        reason = lang === 'tr' ? 'Kargo uçağı' : 'Freighter only';
      }

      const rtH = workerInfo?.blockRoundTripH && workerInfo.blockRoundTripH > 0 ? workerInfo.blockRoundTripH : localRtH;

      // Build existing blocks excluding editRoute itself (since editRoute is what we're editing)
      const existingBlocks: AircraftTimetableBlock[] = [];
      if (workerInfo?.existingBlocks?.length) {
        for (const b of workerInfo.existingBlocks) {
          if (editRoute && b.routeId === editRoute.id) continue;
          existingBlocks.push(b);
        }
      } else {
        for (const asg of ac.assignments) {
          if (editRoute && asg.routeId === editRoute.id) continue;
          const meta = routeMap.get(asg.routeId);
          if (!meta) continue;
          const rObj = gameState?.routes.find((r) => r.id === asg.routeId);
          const bDur = tp && rObj ? roundTripHours(rObj.distKm, tp, ac.cabin, 'standard', 'contact') : 3.5;
          const depHours =
            asg.departureHours && asg.departureHours.length
              ? asg.departureHours
              : defaultHoursForFreq(asg.freqPerDay);
          const firstStart = depHours[0] ?? 7;
          existingBlocks.push({
            routeId: asg.routeId,
            label: meta.label,
            startHour: firstStart,
            endHour: Math.min(24, firstStart + bDur * asg.freqPerDay),
            freq: asg.freqPerDay,
            routeDailyNet: meta.profit,
          });
        }
      }

      const alloc = draftAlloc[ac.id];
      const replaceId = alloc?.replaceRouteId;
      const activeExistingBlocks = existingBlocks.filter((b) => b.routeId !== replaceId);
      const existingUsedH =
        workerInfo && !replaceId && !editRoute
          ? workerInfo.existingUsedH
          : existingBlocks.reduce((acc, b) => acc + Math.max(0.5, b.endHour - b.startHour), 0);
      const keptUsedH = activeExistingBlocks.reduce((acc, b) => acc + Math.max(0.5, b.endHour - b.startHour), 0);
      const freeH = Math.max(0, 23.6 - keptUsedH);
      const maxFeasibleFreq = rtH > 0 ? Math.min(6, Math.max(0, Math.floor(freeH / rtH))) : 0;

      const sortBucket = !compatible
        ? 3
        : existingBlocks.length === 0
          ? 0 // idle
          : maxFeasibleFreq >= 1
            ? 1 // has free hours
            : 2; // busy (needs reallocate)

      return {
        ac,
        tp,
        compatible,
        reason,
        rtH,
        existingBlocks,
        activeExistingBlocks,
        existingUsedH,
        keptUsedH,
        freeH,
        maxFeasibleFreq,
        sortBucket,
        alloc: alloc ?? { freq: 0, departureHours: [] },
      };
    });

    items.sort(
      (a, b) =>
        a.sortBucket - b.sortBucket ||
        Number(b.ac.id === preselectAircraftId) - Number(a.ac.id === preselectAircraftId) ||
        a.existingUsedH - b.existingUsedH ||
        a.ac.reg.localeCompare(b.ac.reg),
    );
    return items;
  }, [gameState?.fleet, gameState?.routes, timetableByAcId, distKm, fromAp, toAp, editRoute, routeMap, draftAlloc, lang, preselectAircraftId]);

  const totalSelectedFreq = useMemo(
    () => allocationPayload.reduce((acc, a) => acc + a.freq, 0),
    [allocationPayload],
  );

  const handleApplyPreset = (preset: 'ulcc' | 'std' | 'prem') => {
    setFarePreset(preset);
    const ref = previewData?.refFares ?? localRefFares;
    const mult = preset === 'ulcc' ? 0.82 : preset === 'prem' ? 1.15 : 1.0;
    setFares({
      eco: Math.max(25, Math.round(ref.eco * mult)),
      biz: Math.max(60, Math.round(ref.biz * mult)),
      first: Math.max(110, Math.round(ref.first * mult)),
    });
  };

  const setAircraftFreq = (
    acId: string,
    nextFreq: number,
    existingBlocks: AircraftTimetableBlock[],
    rtH: number,
    replaceRouteId?: string,
  ) => {
    const clean = Math.max(0, Math.min(6, Math.round(nextFreq)));
    setDraftAlloc((prev) => {
      if (clean <= 0) {
        const next = { ...prev };
        delete next[acId];
        return next;
      }
      const cur = prev[acId];
      const useReplace = replaceRouteId !== undefined ? replaceRouteId : cur?.replaceRouteId;
      const kept = existingBlocks
        .filter((b) => b.routeId !== useReplace)
        .map((b) => ({ start: b.startHour, end: b.endHour }));
      let hours = cur?.departureHours ? [...cur.departureHours] : [];
      if (hours.length < clean) {
        const dur = rtH || 3.5;
        const occupied = [
          ...kept,
          ...hours.map((h) => ({ start: h, end: h + dur })),
        ];
        const extra = defaultHoursForFreq(clean - hours.length, occupied, dur);
        for (const h of extra) {
          if (hours.length >= clean) break;
          if (!hours.includes(h)) hours.push(h);
        }
        while (hours.length < clean) hours.push(DEFAULT_DEPARTURE_HOURS[hours.length % DEFAULT_DEPARTURE_HOURS.length]);
      } else if (hours.length > clean) {
        hours = hours.slice(0, clean);
      }
      hours.sort((a, b) => a - b);
      return {
        ...prev,
        [acId]: {
          freq: clean,
          departureHours: hours,
          ...(useReplace ? { replaceRouteId: useReplace } : {}),
        },
      };
    });
  };

  const setAircraftReplace = (
    acId: string,
    replaceRouteId: string | undefined,
    existingBlocks: AircraftTimetableBlock[],
    rtH: number,
  ) => {
    setDraftAlloc((prev) => {
      const cur = prev[acId];
      const kept = existingBlocks
        .filter((b) => b.routeId !== replaceRouteId)
        .map((b) => ({ start: b.startHour, end: b.endHour }));
      const freq = cur && cur.freq > 0 ? cur.freq : replaceRouteId ? 1 : 0;
      if (freq <= 0) {
        const next = { ...prev };
        delete next[acId];
        return next;
      }
      const departureHours = cur?.departureHours?.length
        ? cur.departureHours.slice(0, freq)
        : defaultHoursForFreq(freq, kept, rtH || 3.5);
      return {
        ...prev,
        [acId]: {
          freq,
          departureHours,
          ...(replaceRouteId ? { replaceRouteId } : {}),
        },
      };
    });
  };

  const setDepartureHourSlot = (acId: string, slotIdx: number, hour: number) => {
    setDraftAlloc((prev) => {
      const cur = prev[acId];
      if (!cur) return prev;
      const nextHours = [...cur.departureHours];
      nextHours[slotIdx] = ((Math.round(hour) % 24) + 24) % 24;
      nextHours.sort((a, b) => a - b);
      return { ...prev, [acId]: { ...cur, departureHours: nextHours } };
    });
  };

  const handleCommit = () => {
    if (!fromCode || !toCode || fromCode === toCode) {
      toast(lang === 'tr' ? 'Geçerli kalkış ve varış meydanı seçin.' : 'Select valid origin and destination.', 'warn');
      return;
    }
    if (previewData?.airFreedom?.requiresPermit && !previewData.airFreedom.allowed) {
      toast(
        lang === 'tr' ? 'Önce 5. Trafik Hakkı izni almalısınız.' : 'Please obtain 5th-Freedom air rights permit first.',
        'warn',
      );
      return;
    }
    if (isEditMode && editRoute) {
      updateRouteTimetable({
        routeId: editRoute.id,
        fares,
        allocations: allocationPayload,
      });
      toast(
        lang === 'tr'
          ? `${fromCode} ↔ ${toCode} zaman çizelgesi güncellendi.`
          : `${fromCode} ↔ ${toCode} timetable updated.`,
        'ok',
      );
    } else {
      openRouteWithTimetable({
        fromCode,
        toCode,
        fares,
        allocations: allocationPayload,
      });
      toast(
        lang === 'tr'
          ? `${fromCode} ↔ ${toCode} hattı açıldı (${totalSelectedFreq}x/gün).`
          : `${fromCode} ↔ ${toCode} route opened (${totalSelectedFreq}x/day).`,
        'ok',
      );
    }
    onClose();
  };

  const effectiveRef = previewData?.refFares ?? localRefFares;
  const effectiveDemand = previewData?.demand ?? localDemand;
  const effectiveHsr = previewData?.hsr ?? hsrLocal;
  const fromSlot = previewData?.fromSlotLevel ?? (fromAp ? getAirportSlotLevel(fromAp) : 1);
  const toSlot = previewData?.toSlotLevel ?? (toAp ? getAirportSlotLevel(toAp) : 1);
  const estFlightH = distKm > 0 ? distKm / 780 + 0.35 : 0;

  const routeNet = previewData?.routeExpectedNet ?? 0;
  const displacedDelta = previewData?.totalDisplacedDelta ?? 0;
  const trueNetDelta = previewData?.totalAirlineNetDelta ?? routeNet + displacedDelta;

  return (
    <div
      className="modal-card wide-modal"
      style={{
        maxWidth: 1120,
        width: isMobile ? '100vw' : 'min(96vw, 1120px)',
        maxHeight: isMobile ? '94dvh' : '90vh',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: isMobile ? 10 : 14,
        borderRadius: isMobile ? '14px 14px 0 0' : undefined,
      }}
    >
      {/* Header */}
      <div className="modal-head" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <CalendarClock size={17} style={{ color: 'var(--accent)' }} />
          <h3 style={{ margin: 0 }}>
            {isEditMode
              ? lang === 'tr'
                ? `Filo & Zaman Çizelgesi: ${fromCode} ↔ ${toCode}`
                : `Fleet & Timetable: ${fromCode} ↔ ${toCode}`
              : lang === 'tr'
                ? 'Yeni Rota & 24s Filo Stüdyosu'
                : 'Route Creation & 24h Fleet Studio'}
          </h3>
          {previewSlice?.loading && (
            <span className="tag blue mono" style={{ fontSize: 9 }}>
              {lang === 'tr' ? 'HESAPLANIYOR…' : 'CALCULATING…'}
            </span>
          )}
        </div>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={16} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 2 }}>
        {/* Corridor Picker & Feasibility Strip */}
        <div
          style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
            {isEditMode ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                <span className="tag blue mono" style={{ fontSize: 13, padding: '4px 10px' }}>
                  {fromCode} ↔ {toCode}
                </span>
                <span className="muted small">
                  {fromAp?.city} – {toAp?.city}
                </span>
              </div>
            ) : (
              <>
                <AirportPicker
                  label={lang === 'tr' ? 'Kalkış (Origin)' : 'Origin'}
                  code={fromCode}
                  onSelect={(c) => {
                    setFromCode(c);
                    if (c === toCode) setToCode(c === 'IST' ? 'ADB' : 'IST');
                  }}
                  excludeCode={toCode}
                  lang={lang}
                />
                <button
                  type="button"
                  className="icon-btn"
                  title={lang === 'tr' ? 'Yönü Değiştir' : 'Swap'}
                  onClick={() => {
                    const prevFrom = fromCode;
                    setFromCode(toCode);
                    setToCode(prevFrom);
                  }}
                  style={{ height: 38, width: 34, flexShrink: 0, marginBottom: 1 }}
                >
                  <ArrowLeftRight size={14} />
                </button>
                <AirportPicker
                  label={lang === 'tr' ? 'Varış (Destination)' : 'Destination'}
                  code={toCode}
                  onSelect={(c) => {
                    setToCode(c);
                    if (c === fromCode) setFromCode(c === 'IST' ? 'ADB' : 'IST');
                  }}
                  excludeCode={fromCode}
                  lang={lang}
                />
              </>
            )}
          </div>

          {/* Instant Feasibility Strip */}
          {distKm > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', fontSize: 10.5 }}>
              <span className="tag mono">
                {fmtDist(distKm, lang)} · {lang === 'tr' ? fmtDuration(estFlightH) : fmtDurationEn(estFlightH)}
              </span>
              {effectiveDemand && (
                <span className="tag blue mono">
                  {lang === 'tr' ? 'Günlük Talep' : 'Daily O&D'}: <b>{fmtNum(effectiveDemand.total)}</b> (E:{fmtNum(effectiveDemand.eco)} / B:{fmtNum(effectiveDemand.biz)} / F:{fmtNum(effectiveDemand.first)})
                </span>
              )}
              {localCargoTon > 0 && (
                <span className="tag cargo mono">
                  {lang === 'tr' ? 'Kargo' : 'Cargo'}: <b>{localCargoTon.toFixed(1)}t/{lang === 'tr' ? 'g' : 'd'}</b>
                </span>
              )}
              <span className={`tag mono ${fromSlot === 3 ? 'low' : fromSlot === 2 ? 'amber' : 'green'}`}>
                {fromCode} IATA L{fromSlot}
              </span>
              <span className={`tag mono ${toSlot === 3 ? 'low' : toSlot === 2 ? 'amber' : 'green'}`}>
                {toCode} IATA L{toSlot}
              </span>
              {effectiveHsr && (
                <span className="tag amber mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <TrainFront size={11} />
                  {lang === 'tr' ? 'YHT/HSR' : 'HSR'} {Math.floor(effectiveHsr.railMinutes / 60)}s{effectiveHsr.railMinutes % 60}dk · ${effectiveHsr.railFareUsd}
                </span>
              )}
              {previewData?.airFreedom?.requiresPermit && !previewData.airFreedom.allowed && (
                <span className="tag low" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <ShieldAlert size={11} />
                  <span>
                    {lang === 'tr' ? '5. Trafik Hakkı İzni Gerekli' : '5th-Freedom Permit Required'}
                  </span>
                  <button
                    type="button"
                    className="btn xs primary"
                    style={{ padding: '1px 6px', fontSize: 9.5 }}
                    onClick={() => {
                      requestFifthFreedom(fromCode, toCode);
                      toast(
                        lang === 'tr'
                          ? `${fromCode}↔${toCode} 5. Trafik Hakkı başvurusu gönderildi.`
                          : `5th-Freedom permit requested for ${fromCode}↔${toCode}.`,
                        'ok',
                      );
                    }}
                  >
                    {lang === 'tr' ? 'İzin Al' : 'Request'}
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Quick Fare Preset Pills + Fine Sliders */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className="muted" style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>
                {lang === 'tr' ? 'Fiyat Profili:' : 'Fare Preset:'}
              </span>
              <button
                type="button"
                className={`chip-btn${farePreset === 'ulcc' ? ' active' : ''}`}
                onClick={() => handleApplyPreset('ulcc')}
              >
                ULCC -18%
              </button>
              <button
                type="button"
                className={`chip-btn${farePreset === 'std' ? ' active' : ''}`}
                onClick={() => handleApplyPreset('std')}
              >
                {lang === 'tr' ? 'Önerilen / Standart' : 'Recommended / Std'}
              </button>
              <button
                type="button"
                className={`chip-btn${farePreset === 'prem' ? ' active' : ''}`}
                onClick={() => handleApplyPreset('prem')}
              >
                Premium +15%
              </button>
              <span className="muted mono" style={{ fontSize: 10.5 }}>
                E: <b>${fares.eco}</b> · B: <b>${fares.biz}</b> · F: <b>${fares.first}</b>
              </span>
            </div>
            <button
              type="button"
              className="btn xs ghost"
              onClick={() => setShowFineFares((v) => !v)}
            >
              <SlidersHorizontal size={11} />
              {showFineFares
                ? lang === 'tr' ? 'Sürgüleri Gizle' : 'Hide Sliders'
                : lang === 'tr' ? 'İnce Ayar' : 'Fine Tune'}
            </button>
          </div>

          {showFineFares && (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 8, paddingTop: 4 }}>
              {(['eco', 'biz', 'first'] as const).map((cls) => {
                const refVal = effectiveRef[cls];
                const diff = Math.round(((fares[cls] - refVal) / Math.max(1, refVal)) * 100);
                return (
                  <label key={cls} style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>
                        {cls === 'eco' ? t('ecoFare') : cls === 'biz' ? t('bizFare') : t('firstFare')}
                      </span>
                      <span className="mono">
                        <b>${fares[cls]}</b> ({diff >= 0 ? '+' : ''}
                        {diff}%)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(20, Math.round(refVal * 0.45))}
                      max={Math.round(refVal * 1.9)}
                      value={fares[cls]}
                      onChange={(e) => {
                        setFarePreset('custom');
                        setFares((p) => ({ ...p, [cls]: Number(e.target.value) }));
                      }}
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Main 2-Column Studio Body (Responsive) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1.42fr 0.98fr',
            gap: 10,
            alignItems: 'start',
          }}
        >
          {/* LEFT: ALL Player Aircraft & 24-Hour Timetable Designer */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Plane size={14} style={{ color: 'var(--accent)' }} />
                {lang === 'tr'
                  ? `Filo & 24 Saatlik Çizelge (${sortedFleet.length} Uçak)`
                  : `Fleet & 24h Timetable (${sortedFleet.length} Aircraft)`}
              </div>
              <span className="tag blue mono">
                {lang === 'tr' ? `Seçili: ${totalSelectedFreq}x/gün` : `Scheduled: ${totalSelectedFreq}x/day`}
              </span>
            </div>

            {sortedFleet.length === 0 ? (
              <div className="muted small" style={{ padding: 18, textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 8 }}>
                {lang === 'tr' ? 'Filonuzda henüz uçak yok.' : 'No aircraft in your fleet yet.'}
              </div>
            ) : (
              sortedFleet.map((item) => {
                const { ac, tp, compatible, reason, rtH, existingBlocks, keptUsedH, alloc } = item;
                const familyLabel = formatFamilyName(tp?.familyId, lang);
                const newUsedH = alloc.freq * rtH;
                const totalUsedH = keptUsedH + newUsedH;
                const canAddMore = compatible && rtH > 0 && keptUsedH + (alloc.freq + 1) * rtH <= 23.95 && alloc.freq < 6;
                const isSelected = alloc.freq > 0;
                const seatSummary = tp?.isFreighter
                  ? `${tp.cargoTon ?? 0}t`
                  : `E${ac.cabin.eco} / B${ac.cabin.biz} / F${ac.cabin.first}`;
                const modelLabel = tp ? tp.name : ac.typeId;

                return (
                  <div
                    key={ac.id}
                    style={{
                      border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                      background: !compatible
                        ? 'var(--bg-subtle)'
                        : isSelected
                          ? 'var(--accent-soft)'
                          : 'var(--bg-card)',
                      borderRadius: 8,
                      padding: 9,
                      opacity: compatible ? 1 : 0.72,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    {/* Aircraft Card Top Row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <b className="mono" style={{ fontSize: 12.5 }}>{ac.reg}</b>
                          <span style={{ fontWeight: 700, fontSize: 12 }}>{modelLabel}</span>
                          <span className="tag" style={{ fontSize: 9 }}>{familyLabel}</span>
                          <span className="tag mono" style={{ fontSize: 9 }}>{seatSummary}</span>
                        </div>
                        <div className="muted mono" style={{ fontSize: 10, marginTop: 2, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          <span>
                            {lang === 'tr' ? 'Kullanım:' : 'Util:'} <b>{totalUsedH.toFixed(1)}h / 24h</b>
                          </span>
                          {rtH > 0 && (
                            <span>
                              {lang === 'tr' ? 'Tur:' : 'RT:'} <b>{lang === 'tr' ? fmtDuration(rtH) : fmtDurationEn(rtH)}</b>
                            </span>
                          )}
                          {ac.condition < 85 && (
                            <span className="amber-txt">
                              {lang === 'tr' ? 'Kondisyon:' : 'Cond:'} {Math.round(ac.condition)}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Frequency Stepper or Incompatible Reason */}
                      {!compatible ? (
                        <span className="tag low" style={{ fontSize: 9.5, flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <AlertTriangle size={10} />
                          {localizeReason(reason, lang)}
                        </span>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={alloc.freq <= 0}
                            onClick={() => setAircraftFreq(ac.id, alloc.freq - 1, existingBlocks, rtH)}
                            aria-label="Decrease frequency"
                            style={{ width: 26, height: 26 }}
                          >
                            <Minus size={12} />
                          </button>
                          <span
                            className={`tag mono ${isSelected ? 'blue' : ''}`}
                            style={{ minWidth: 36, textAlign: 'center', fontWeight: 800, fontSize: 11.5 }}
                          >
                            {alloc.freq}x
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={!canAddMore}
                            onClick={() => setAircraftFreq(ac.id, alloc.freq + 1, existingBlocks, rtH)}
                            aria-label="Increase frequency"
                            style={{ width: 26, height: 26 }}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Existing Routes with Current Daily Net Profit + Reallocation Toggle */}
                    {existingBlocks.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                          {existingBlocks.map((b) => {
                            const isReplaced = alloc.replaceRouteId === b.routeId;
                            return (
                              <span
                                key={b.routeId}
                                className="tag mono"
                                style={{
                                  fontSize: 9.5,
                                  textDecoration: isReplaced ? 'line-through' : 'none',
                                  opacity: isReplaced ? 0.55 : 1,
                                  background: isReplaced ? 'rgba(184,50,50,0.12)' : 'var(--bg-subtle)',
                                }}
                              >
                                {b.label} ({b.freq}x) ·{' '}
                                <b className={b.routeDailyNet >= 0 ? 'pos' : 'neg'}>
                                  {b.routeDailyNet >= 0 ? '+' : ''}
                                  {fmtCompactMoney(b.routeDailyNet)}/{lang === 'tr' ? 'g' : 'd'}
                                </b>
                              </span>
                            );
                          })}
                        </div>

                        {compatible && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                            <button
                              type="button"
                              className={`chip-btn${!alloc.replaceRouteId ? ' active' : ''}`}
                              style={{ fontSize: 9.8, padding: '2px 7px' }}
                              onClick={() => setAircraftReplace(ac.id, undefined, existingBlocks, rtH)}
                            >
                              {lang === 'tr' ? 'Boş Saatlere Ekle' : 'Keep Existing'}
                            </button>
                            {existingBlocks.map((b) => (
                              <button
                                key={`rep-${b.routeId}`}
                                type="button"
                                className={`chip-btn${alloc.replaceRouteId === b.routeId ? ' active' : ''}`}
                                style={{
                                  fontSize: 9.8,
                                  padding: '2px 7px',
                                  borderColor: alloc.replaceRouteId === b.routeId ? 'var(--amber)' : undefined,
                                }}
                                onClick={() => setAircraftReplace(ac.id, b.routeId, existingBlocks, rtH)}
                              >
                                {lang === 'tr' ? `${b.label}'ten Kaydır` : `Move from ${b.label}`}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Interactive 24-Hour Timetable Bar (00:00 -> 24:00) */}
                    {compatible && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div
                          style={{
                            position: 'relative',
                            height: 24,
                            background: 'var(--bg-deep)',
                            border: '1px solid var(--border)',
                            borderRadius: 4,
                            overflow: 'hidden',
                          }}
                        >
                          {/* Hour grid lines */}
                          {[6, 12, 18].map((hh) => (
                            <div
                              key={hh}
                              style={{
                                position: 'absolute',
                                top: 0,
                                bottom: 0,
                                left: `${(hh / 24) * 100}%`,
                                width: 1,
                                background: 'var(--border)',
                                opacity: 0.7,
                              }}
                            />
                          ))}

                          {/* Existing route blocks */}
                          {existingBlocks.map((b) => {
                            const isReplaced = alloc.replaceRouteId === b.routeId;
                            const start = Math.max(0, Math.min(23.5, b.startHour));
                            const dur = Math.max(0.75, Math.min(24 - start, b.endHour - b.startHour));
                            return (
                              <div
                                key={`bar-${b.routeId}`}
                                title={`${b.label} (${fmtHour(b.startHour)}–${fmtHour(b.endHour)})`}
                                style={{
                                  position: 'absolute',
                                  top: 2,
                                  bottom: 2,
                                  left: `${(start / 24) * 100}%`,
                                  width: `${(dur / 24) * 100}%`,
                                  background: isReplaced ? 'rgba(184,50,50,0.28)' : 'rgba(100,116,139,0.55)',
                                  border: isReplaced ? '1px dashed var(--red)' : '1px solid rgba(148,163,184,0.6)',
                                  borderRadius: 3,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 8.5,
                                  fontWeight: 700,
                                  color: '#fff',
                                  overflow: 'hidden',
                                  whiteSpace: 'nowrap',
                                  padding: '0 2px',
                                }}
                              >
                                {b.label}
                              </div>
                            );
                          })}

                          {/* Proposed new route blocks */}
                          {alloc.departureHours.slice(0, alloc.freq).map((depH, sIdx) => {
                            const dur = Math.max(0.8, rtH || 3);
                            const startPct = (((depH % 24) + 24) % 24) / 24 * 100;
                            const widthPct = Math.min(100 - startPct, (dur / 24) * 100);
                            const isEditingThis = activeSlotEdit?.acId === ac.id && activeSlotEdit.slotIdx === sIdx;
                            return (
                              <button
                                key={`prop-${sIdx}`}
                                type="button"
                                onClick={() => setActiveSlotEdit(isEditingThis ? null : { acId: ac.id, slotIdx: sIdx })}
                                title={`${fromCode}↔${toCode} · ${fmtHour(depH)} (${lang === 'tr' ? fmtDuration(dur) : fmtDurationEn(dur)})`}
                                style={{
                                  position: 'absolute',
                                  top: 2,
                                  bottom: 2,
                                  left: `${startPct}%`,
                                  width: `${Math.max(4, widthPct)}%`,
                                  background: isEditingThis ? 'var(--accent)' : 'var(--green)',
                                  border: '1px solid rgba(255,255,255,0.65)',
                                  borderRadius: 3,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 8.5,
                                  fontWeight: 800,
                                  color: '#fff',
                                  cursor: 'pointer',
                                  overflow: 'hidden',
                                  whiteSpace: 'nowrap',
                                  padding: '0 2px',
                                }}
                              >
                                {fmtHour(depH)}
                              </button>
                            );
                          })}
                        </div>
                        <div className="muted mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5 }}>
                          <span>00:00</span>
                          <span>06:00</span>
                          <span>12:00</span>
                          <span>18:00</span>
                          <span>24:00</span>
                        </div>

                        {/* Clickable Departure-Hour Chips for Scheduled Slots */}
                        {isSelected && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 }}>
                            {alloc.departureHours.slice(0, alloc.freq).map((depH, sIdx) => (
                              <div key={`slot-${sIdx}`} style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                                <span className="muted mono" style={{ fontSize: 9.5, minWidth: 48, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <Clock size={10} />
                                  #{sIdx + 1}:
                                </span>
                                {QUICK_HOUR_CHIPS.map((h) => (
                                  <button
                                    key={h}
                                    type="button"
                                    className={`chip-btn mono${depH === h ? ' active' : ''}`}
                                    style={{ fontSize: 9.2, padding: '1px 6px' }}
                                    onClick={() => setDepartureHourSlot(ac.id, sIdx, h)}
                                  >
                                    {fmtHour(h)}
                                  </button>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* RIGHT: Live Profit, Opportunity Cost & Dynamic SVG Chart */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
              position: isMobile ? 'static' : 'sticky',
              top: 0,
            }}
          >
            {/* Big Net Delta Callout Card */}
            <div
              style={{
                borderRadius: 10,
                padding: 12,
                background:
                  totalSelectedFreq === 0
                    ? 'var(--bg-subtle)'
                    : trueNetDelta >= 0
                      ? 'rgba(28, 124, 84, 0.14)'
                      : 'rgba(184, 50, 50, 0.14)',
                border: `1.5px solid ${
                  totalSelectedFreq === 0
                    ? 'var(--border)'
                    : trueNetDelta >= 0
                      ? 'var(--green)'
                      : 'var(--red)'
                }`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.4, opacity: 0.85 }}>
                {lang === 'tr' ? 'Toplam Filo Net Kâr Değişimi' : 'Total Fleet Net Profit Delta'}
              </div>
              <div
                className={`mono ${trueNetDelta >= 0 ? 'pos' : 'neg'}`}
                style={{ fontSize: 22, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {trueNetDelta >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                {trueNetDelta >= 0 ? '+' : ''}
                {fmtCompactMoney(trueNetDelta)}/{lang === 'tr' ? 'gün' : 'day'}
              </div>
              <div className="muted" style={{ fontSize: 10 }}>
                {lang === 'tr'
                  ? 'Yeni hat kârı + kaydırılan hatların fırsat maliyeti dahil'
                  : 'Includes new route profit + displaced route opportunity cost'}
              </div>
            </div>

            {/* 1. New Route Expected Profit */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{lang === 'tr' ? 'Yeni Hat Beklenen Kârı' : 'New Route Expected Profit'}</span>
                <span className="tag mono">{totalSelectedFreq}x/{lang === 'tr' ? 'g' : 'd'}</span>
              </div>
              <div className="skip-kpi-grid mono" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                <div className="kpi">
                  <span className="lbl">{lang === 'tr' ? 'Gelir' : 'Revenue'}</span>
                  <b>{fmtCompactMoney(previewData?.routeExpectedRev ?? 0)}</b>
                </div>
                <div className="kpi">
                  <span className="lbl">{lang === 'tr' ? 'Maliyet' : 'Cost'}</span>
                  <b>{fmtCompactMoney(previewData?.routeExpectedCost ?? 0)}</b>
                </div>
                <div className="kpi">
                  <span className="lbl">{lang === 'tr' ? 'Doluluk %' : 'Load Factor'}</span>
                  <b>
                    {Math.round(previewData?.expectedLfPct ?? 0)}%{' '}
                    <small className="muted">
                      ({fmtNum(previewData?.expectedPax ?? 0)}/{fmtNum(previewData?.totalSeats ?? 0)})
                    </small>
                  </b>
                </div>
                <div className="kpi">
                  <span className="lbl">{lang === 'tr' ? 'Günlük Net' : 'Daily Net'}</span>
                  <b className={routeNet >= 0 ? 'pos' : 'neg'}>
                    {routeNet >= 0 ? '+' : ''}
                    {fmtCompactMoney(routeNet)}
                  </b>
                </div>
              </div>
            </div>

            {/* 2. Opportunity Cost (Displaced Routes) */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{lang === 'tr' ? 'Kaydırılan Hat Etkisi' : 'Displaced Route Impact'}</span>
                <b className={`mono ${displacedDelta < 0 ? 'neg' : 'pos'}`}>
                  {displacedDelta === 0
                    ? '$0'
                    : `${displacedDelta >= 0 ? '+' : ''}${fmtCompactMoney(displacedDelta)}/${lang === 'tr' ? 'g' : 'd'}`}
                </b>
              </div>
              {previewData?.displacedRoutes && previewData.displacedRoutes.length > 0 ? (
                previewData.displacedRoutes.map((d) => (
                  <div key={d.routeId} className="ops-subrow mono" style={{ fontSize: 10.2 }}>
                    <span>{d.label}</span>
                    <span className="muted">
                      {fmtCompactMoney(d.currentNet)} → {fmtCompactMoney(d.afterNet)}
                    </span>
                    <b className={d.netDelta >= 0 ? 'pos' : 'neg'}>
                      {d.netDelta >= 0 ? '+' : ''}
                      {fmtCompactMoney(d.netDelta)}/{lang === 'tr' ? 'g' : 'd'}
                    </b>
                  </div>
                ))
              ) : (
                <div className="muted small" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5 }}>
                  <CheckCircle2 size={12} className="pos" />
                  {lang === 'tr'
                    ? 'Boş saatler kullanılıyor — mevcut hatlarda kayıp yok ($0).'
                    : 'Using idle hours — zero opportunity cost ($0).'}
                </div>
              )}
            </div>

            {/* 3. Dynamic SVG Profit & Load Factor vs Frequency Chart */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sparkles size={12} style={{ color: 'var(--accent)' }} />
                {lang === 'tr' ? 'Frekansa Göre Kâr & Doluluk Eğrisi (1x–6x)' : 'Profit & Load Factor vs Frequency (1x–6x)'}
              </div>
              <FrequencyProfitChart
                curve={previewData?.frequencyCurve ?? []}
                activeFreq={totalSelectedFreq || 1}
                lang={lang}
              />
            </div>

            {effectiveDemand && (
              <div className="muted mono" style={{ fontSize: 10, textAlign: 'right' }}>
                {lang === 'tr' ? 'Önerilen Fiyat:' : 'Ref Fares:'} E {fmtMoney(effectiveRef.eco)} · B {fmtMoney(effectiveRef.biz)} · F {fmtMoney(effectiveRef.first)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 0 }}>
        <span className="muted small">
          {totalSelectedFreq === 0
            ? lang === 'tr'
              ? 'Not: Uçak seçmeden de hattı açıp daha sonra atama yapabilirsiniz.'
              : 'Note: You can also open the corridor now and assign aircraft later.'
            : lang === 'tr'
              ? `${totalSelectedFreq} günlük frekans ile tek adımda kaydedilecek.`
              : `Will commit atomically with ${totalSelectedFreq} daily frequencies.`}
        </span>
        <div className="row-gap">
          <button type="button" className="btn ghost" onClick={onClose}>
            {t('close')}
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!fromCode || !toCode || fromCode === toCode}
            onClick={handleCommit}
          >
            {isEditMode
              ? lang === 'tr' ? 'Zaman Çizelgesini Kaydet' : 'Save Timetable'
              : lang === 'tr' ? 'Rota Aç & Filoyu Ata' : 'Open Route & Assign Fleet'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteCreationModal;
