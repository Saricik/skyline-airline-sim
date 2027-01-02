import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Minus,
  Moon,
  Plane,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  TrendingDown,
  TrendingUp,
  Wand2,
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
import { CURFEW_AIRPORTS, evaluateNightCurfew } from '../../sim/curfew';
import { getBaseCargoDemandTon, getBaseDemand, getReferenceFares } from '../../sim/demand';
import { haversineKm } from '../../sim/geo';
import { getHourlySlotAvailability } from '../../sim/slots';
import {
  computeFreeGaps24h,
  findNextNonOverlappingStart,
  formatHour24,
  intervalsOverlap24h,
  normalizeHour24,
  splitBlock24h,
  validateSchedule24h,
} from '../../sim/timetable';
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

interface UniqueRouteSummary {
  routeId: string;
  label: string;
  totalFreq: number;
  routeDailyNet: number;
  color: string;
}

interface OccupiedRef {
  startHour: number;
  durationH: number;
  label: string;
}

const ROUTE_COLORS = ['#475569', '#6366f1', '#0284c7', '#7c3aed', '#0f766e', '#b45309'];
const PREFERRED_24H_STARTS = [6, 12, 18, 0.5, 22.5, 9, 15, 21, 3, 7.5, 10.5, 13.5, 16.5, 19.5, 23, 1.5, 4.5];
const AXIS_HOURS = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const SLOTS_96 = Array.from({ length: 96 }, (_, i) => i * 0.25);

const PERIOD_PRESETS: Array<{ hour: number; tr: string; en: string; night?: boolean }> = [
  { hour: 0.5, tr: 'Gece 00:30', en: 'Night 00:30', night: true },
  { hour: 6, tr: 'Sabah 06:00', en: 'Morning 06:00' },
  { hour: 12, tr: 'Öğle 12:00', en: 'Noon 12:00' },
  { hour: 18, tr: 'Akşam 18:00', en: 'Evening 18:00' },
  { hour: 22.5, tr: 'Gece 22:30', en: 'Night 22:30', night: true },
];

function fmtClock24(h: number, lang: 'tr' | 'en'): string {
  const s = formatHour24(h);
  return lang === 'tr' ? s : s.replace('(+1g)', '(+1d)').replace('(+2g)', '(+2d)');
}

function fmtDuration(hours: number, lang: 'tr' | 'en'): string {
  const totalMin = Math.max(1, Math.round(hours * 60));
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  if (lang === 'tr') return mm > 0 ? `${hh}s ${mm}dk` : `${hh}s`;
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

function isCollidingWithAny(startHour: number, durationH: number, occupied: OccupiedRef[]): string | null {
  for (let i = 0; i < occupied.length; i++) {
    const o = occupied[i];
    if (intervalsOverlap24h(startHour, durationH, o.startHour, o.durationH)) {
      return o.label;
    }
  }
  return null;
}

/**
 * Scan in 15-minute steps strictly in `dir` (+1 or -1) starting from `currentHour + initialDelta`
 * to find the nearest valid non-overlapping slot (never returns a colliding slot!).
 */
function findDirectedValidSlot(
  occupied: OccupiedRef[],
  durationH: number,
  currentHour: number,
  initialDelta: number,
  dir: 1 | -1,
): number | null {
  if (durationH <= 0 || durationH > 24 + 1e-6) return null;
  const curNorm = normalizeHour24(currentHour, 0.25);
  const startCand = normalizeHour24(curNorm + initialDelta, 0.25);
  for (let i = 0; i < 96; i++) {
    const cand = normalizeHour24(startCand + i * 0.25 * dir, 0.25);
    if (Math.abs(cand - curNorm) < 1e-4) continue;
    if (!isCollidingWithAny(cand, durationH, occupied)) {
      return cand;
    }
  }
  return null;
}

/**
 * Find up to `count` clean non-overlapping departure hours across all 24 hours.
 */
function pickFreeHours24h(
  count: number,
  existingOccupied: Array<{ startHour: number; durationH: number }>,
  durH: number,
): number[] {
  const n = Math.max(0, Math.min(6, Math.round(count)));
  if (n === 0 || durH <= 0) return [];
  const chosen: number[] = [];
  const occupied: Array<{ startHour: number; durationH: number }> = [...existingOccupied];

  for (let i = 0; i < n; i++) {
    let found: number | null = null;
    for (const pref of PREFERRED_24H_STARTS) {
      const exactFree = !occupied.some((o) => intervalsOverlap24h(pref, durH, o.startHour, o.durationH));
      if (exactFree) {
        found = pref;
        break;
      }
    }
    if (found === null) {
      found = findNextNonOverlappingStart(occupied, durH, PREFERRED_24H_STARTS[i % PREFERRED_24H_STARTS.length], 0.25);
    }
    if (found === null) break;
    chosen.push(found);
    occupied.push({ startHour: found, durationH: durH });
  }
  return chosen.sort((a, b) => a - b);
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
      <circle cx={padL} cy={10} r={3} fill="var(--green)" />
      <text x={padL + 6} y={13} fill="var(--text-muted)" fontSize={8.5} fontWeight={700}>
        {lang === 'tr' ? 'Günlük Net Kâr' : 'Daily Net Profit'}
      </text>
      <circle cx={padL + 108} cy={10} r={3} fill="var(--accent)" />
      <text x={padL + 114} y={13} fill="var(--text-muted)" fontSize={8.5} fontWeight={700}>
        {lang === 'tr' ? 'Doluluk %' : 'Load Factor %'}
      </text>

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

      <path d={lfPath} fill="none" stroke="var(--accent)" strokeWidth={1.6} strokeDasharray="4 3" opacity={0.85} />
      <path d={profitPath} fill="none" stroke="var(--green)" strokeWidth={2.2} strokeLinejoin="round" />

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

  const isTr = lang === 'tr';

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
          const tp = AIRCRAFT_MAP[ac.typeId] as unknown as AircraftTypeRef | undefined;
          const dur = tp ? roundTripHours(editRoute.distKm, tp, ac.cabin, 'standard', 'contact') : 3.5;
          const hours =
            asg.departureHours && asg.departureHours.length
              ? asg.departureHours.slice(0, asg.freqPerDay).map((h) => normalizeHour24(h, 0.25))
              : pickFreeHours24h(asg.freqPerDay, [], dur);
          init[ac.id] = {
            freq: hours.length || asg.freqPerDay,
            departureHours: hours.sort((a, b) => a - b),
          };
        }
      }
    } else if (preselectAircraftId) {
      const ac = gameState.fleet.find((x) => x.id === preselectAircraftId);
      const tp = ac ? (AIRCRAFT_MAP[ac.typeId] as unknown as AircraftTypeRef | undefined) : undefined;
      if (ac && tp) {
        const occ: Array<{ startHour: number; durationH: number }> = [];
        for (const asg of ac.assignments) {
          const rObj = gameState.routes.find((r) => r.id === asg.routeId);
          if (!rObj) continue;
          const bDur = roundTripHours(rObj.distKm, tp, ac.cabin, 'standard', 'contact');
          const deps = asg.departureHours?.length ? asg.departureHours : [];
          for (let i = 0; i < asg.freqPerDay; i++) {
            const st = deps[i] !== undefined ? normalizeHour24(deps[i], 0.25) : findNextNonOverlappingStart(occ, bDur, 6, 0.25);
            if (st !== null) occ.push({ startHour: st, durationH: bDur });
          }
        }
        const rt = distKm > 0 ? roundTripHours(distKm, tp, ac.cabin, 'standard', 'contact') : 3.5;
        const firstFree = findNextNonOverlappingStart(occ, rt, 6, 0.25);
        if (firstFree !== null) {
          init[ac.id] = { freq: 1, departureHours: [firstFree] };
        }
      }
    } else {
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
        init[idle.id] = { freq: 1, departureHours: [6] };
      }
    }
    return init;
  });

  // Inline realignment notes per aircraft (e.g. when Kaydır -> Boş Saatlere Ekle auto-moves flights)
  const [realignNotes, setRealignNotes] = useState<Record<string, string>>({});

  // Track which aircraft slot index is selected for direct timeline gap placement
  const [activeSlotEdit, setActiveSlotEdit] = useState<{ acId: string; slotIdx: number } | null>(null);

  const allocationPayload = useMemo<RouteTimetableAllocation[]>(() => {
    const out: RouteTimetableAllocation[] = [];
    for (const [aircraftId, val] of Object.entries(draftAlloc)) {
      if (val.freq <= 0) continue;
      out.push({
        aircraftId,
        freq: val.freq,
        departureHours: val.departureHours
          .slice(0, Math.max(1, Math.round(val.freq)))
          .map((h) => normalizeHour24(h, 0.25)),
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

  // Route metadata lookup for instant local rendering before worker responds
  const routeMap = useMemo(() => {
    const m = new Map<string, { label: string; profit: number; distKm: number }>();
    for (const r of gameState?.routes ?? []) {
      m.set(r.id, {
        label: `${r.from}↔${r.to}`,
        profit: r.lastDayStats?.profit ?? 0,
        distKm: r.distKm,
      });
    }
    return m;
  }, [gameState?.routes]);

  // Evaluate and sort ALL player aircraft with deduplicated routes, 24h free gaps, and conflict validation
  const sortedFleet = useMemo(() => {
    const fleet = gameState?.fleet ?? [];
    const items = fleet.map((ac: Aircraft) => {
      const tp = AIRCRAFT_MAP[ac.typeId] as unknown as AircraftTypeRef | undefined;
      const workerInfo = timetableByAcId.get(ac.id);
      const localRtH =
        tp && distKm > 0
          ? roundTripHours(distKm, tp, ac.cabin, 'standard', 'contact')
          : 0;

      let compatible = true;
      let reason: string | undefined;
      if (workerInfo) {
        compatible = workerInfo.compatible;
        reason = workerInfo.reason;
      } else if (!tp) {
        compatible = false;
        reason = isTr ? 'Bilinmeyen tip' : 'Unknown type';
      } else if (ac.groundedDays > 0) {
        compatible = false;
        reason = isTr ? 'Bakımda / Yerde' : 'Grounded';
      } else if (distKm > 0 && tp.rangeKm < distKm) {
        compatible = false;
        reason = isTr ? 'Menzil yetersiz' : 'Insufficient range';
      } else if (fromAp && tp.minRunwayM > fromAp.runwayM) {
        compatible = false;
        reason = isTr ? `${fromAp.code} pist kısa` : `${fromAp.code} runway short`;
      } else if (toAp && tp.minRunwayM > toAp.runwayM) {
        compatible = false;
        reason = isTr ? `${toAp.code} pist kısa` : `${toAp.code} runway short`;
      } else if (tp.isFreighter && !editRoute?.lastDayStats?.isCargoOnly) {
        compatible = false;
        reason = isTr ? 'Kargo uçağı' : 'Freighter only';
      }

      const rtH =
        workerInfo?.blockRoundTripH && workerInfo.blockRoundTripH > 0
          ? workerInfo.blockRoundTripH
          : localRtH;

      // Build individual flight blocks excluding editRoute itself
      const existingBlocks: AircraftTimetableBlock[] = [];
      if (workerInfo?.existingBlocks?.length) {
        for (const b of workerInfo.existingBlocks) {
          if (editRoute && b.routeId === editRoute.id) continue;
          const dur =
            typeof b.durationH === 'number' && b.durationH > 0
              ? b.durationH
              : Math.max(0.5, b.endHour - b.startHour);
          existingBlocks.push({
            ...b,
            startHour: normalizeHour24(b.startHour, 0.25),
            durationH: dur,
            endHour: normalizeHour24(b.startHour, 0.25) + dur,
          });
        }
      } else {
        // Local non-overlapping fallback before worker returns
        const placed: Array<{ startHour: number; durationH: number }> = [];
        for (const asg of ac.assignments) {
          if (editRoute && asg.routeId === editRoute.id) continue;
          const meta = routeMap.get(asg.routeId);
          if (!meta) continue;
          const bDur = tp ? roundTripHours(meta.distKm, tp, ac.cabin, 'standard', 'contact') : 3.5;
          const deps = asg.departureHours?.length ? asg.departureHours : [];
          for (let i = 0; i < asg.freqPerDay; i++) {
            let start =
              deps[i] !== undefined ? normalizeHour24(deps[i], 0.25) : null;
            if (
              start === null ||
              placed.some((p) => intervalsOverlap24h(start!, bDur, p.startHour, p.durationH))
            ) {
              const auto = findNextNonOverlappingStart(placed, bDur, start ?? 6, 0.25);
              start = auto !== null ? auto : normalizeHour24(6 + i * bDur, 0.25);
            }
            placed.push({ startHour: start, durationH: bDur });
            existingBlocks.push({
              routeId: asg.routeId,
              label: meta.label,
              startHour: start,
              durationH: bDur,
              endHour: start + bDur,
              freq: 1,
              routeDailyNet: meta.profit,
              routeTotalFreq: asg.freqPerDay,
            });
          }
        }
      }

      // Issue A: Deduplicate routes by routeId so each route chip & Kaydır button appears EXACTLY ONCE
      const uniqueMap = new Map<string, UniqueRouteSummary>();
      for (const b of existingBlocks) {
        const prev = uniqueMap.get(b.routeId);
        if (prev) {
          prev.totalFreq = b.routeTotalFreq
            ? Math.max(prev.totalFreq, b.routeTotalFreq)
            : prev.totalFreq + (b.freq || 1);
        } else {
          uniqueMap.set(b.routeId, {
            routeId: b.routeId,
            label: b.label,
            totalFreq: b.routeTotalFreq || b.freq || 1,
            routeDailyNet: b.routeDailyNet ?? 0,
            color: ROUTE_COLORS[uniqueMap.size % ROUTE_COLORS.length],
          });
        }
      }
      const uniqueExistingRoutes = Array.from(uniqueMap.values());
      const colorByRouteId = new Map<string, string>();
      for (const ur of uniqueExistingRoutes) {
        colorByRouteId.set(ur.routeId, ur.color);
      }

      const alloc = draftAlloc[ac.id] ?? { freq: 0, departureHours: [] };
      const replaceId = alloc.replaceRouteId;
      const activeExistingBlocks = existingBlocks.filter((b) => b.routeId !== replaceId);
      const keptUsedH = activeExistingBlocks.reduce((acc, b) => acc + Math.max(0, b.durationH), 0);
      const existingUsedH = existingBlocks.reduce((acc, b) => acc + Math.max(0, b.durationH), 0);

      const activeHours = alloc.departureHours.slice(0, alloc.freq).map((h) => normalizeHour24(h, 0.25));
      const validation = validateSchedule24h(activeExistingBlocks, activeHours, rtH);
      const freeGaps = computeFreeGaps24h(activeExistingBlocks);

      const conflictBySlot = new Map<number, string>();
      for (const c of validation.conflicts) {
        if (!conflictBySlot.has(c.index)) {
          conflictBySlot.set(c.index, c.conflictWith);
        }
      }

      const sortBucket = !compatible
        ? 3
        : uniqueExistingRoutes.length === 0
          ? 0
          : validation.maxAdditionalFlights >= 1
            ? 1
            : 2;

      return {
        ac,
        tp,
        compatible,
        reason,
        rtH,
        existingBlocks,
        uniqueExistingRoutes,
        colorByRouteId,
        activeExistingBlocks,
        existingUsedH,
        keptUsedH,
        freeGaps,
        validation,
        conflictBySlot,
        sortBucket,
        alloc: { ...alloc, departureHours: activeHours },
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
  }, [gameState?.fleet, gameState?.routes, timetableByAcId, distKm, fromAp, toAp, editRoute, routeMap, draftAlloc, isTr, preselectAircraftId]);

  const totalSelectedFreq = useMemo(
    () => allocationPayload.reduce((acc, a) => acc + a.freq, 0),
    [allocationPayload],
  );

  const hasAnyConflict = useMemo(
    () => sortedFleet.some((item) => item.alloc.freq > 0 && !item.validation.valid),
    [sortedFleet],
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
    maxAdditionalFlights: number,
    replaceRouteId?: string,
  ) => {
    const cap = Math.max(0, Math.min(6, maxAdditionalFlights));
    const clean = Math.max(0, Math.min(cap, Math.round(nextFreq)));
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
        .map((b) => ({ startHour: b.startHour, durationH: b.durationH }));
      let hours = cur?.departureHours ? [...cur.departureHours].slice(0, cur.freq) : [];

      if (hours.length < clean) {
        const dur = rtH || 3.5;
        const occupied = [
          ...kept,
          ...hours.map((h) => ({ startHour: h, durationH: dur })),
        ];
        const extra = pickFreeHours24h(clean - hours.length, occupied, dur);
        for (const h of extra) {
          if (hours.length >= clean) break;
          hours.push(h);
        }
      } else if (hours.length > clean) {
        hours = hours.slice(0, clean);
      }

      const finalFreq = Math.min(clean, hours.length);
      if (finalFreq <= 0) {
        const next = { ...prev };
        delete next[acId];
        return next;
      }
      hours.sort((a, b) => a - b);
      return {
        ...prev,
        [acId]: {
          freq: finalFreq,
          departureHours: hours,
          ...(useReplace ? { replaceRouteId: useReplace } : {}),
        },
      };
    });
    setRealignNotes((prev) => {
      if (!prev[acId]) return prev;
      const next = { ...prev };
      delete next[acId];
      return next;
    });
  };

  // Issue B: Switch Kaydır <-> Boş Saatlere Ekle with immediate collision check, auto-move, and freq clamp!
  const setAircraftReplace = (
    acId: string,
    replaceRouteId: string | undefined,
    existingBlocks: AircraftTimetableBlock[],
    rtH: number,
  ) => {
    const dur = rtH > 0 ? rtH : 3.5;
    const kept = existingBlocks
      .filter((b) => b.routeId !== replaceRouteId)
      .map((b) => ({ startHour: b.startHour, durationH: b.durationH }));

    const cur = draftAlloc[acId];
    const desiredHours =
      cur && cur.departureHours.length > 0 && cur.freq > 0
        ? cur.departureHours.slice(0, cur.freq).map((h) => normalizeHour24(h, 0.25))
        : replaceRouteId
          ? (() => {
              const repBlock = existingBlocks.find((b) => b.routeId === replaceRouteId);
              return [repBlock ? repBlock.startHour : 6];
            })()
          : [];

    if (desiredHours.length === 0) {
      setDraftAlloc((prev) => {
        const next = { ...prev };
        delete next[acId];
        return next;
      });
      setRealignNotes((prev) => {
        if (!prev[acId]) return prev;
        const next = { ...prev };
        delete next[acId];
        return next;
      });
      setActiveSlotEdit(null);
      return;
    }

    const occupied: Array<{ startHour: number; durationH: number }> = [...kept];
    const fitted: number[] = [];
    let movedAny = false;
    let droppedAny = false;

    for (const h of desiredHours) {
      const collides = occupied.some((o) => intervalsOverlap24h(h, dur, o.startHour, o.durationH));
      if (!collides) {
        fitted.push(h);
        occupied.push({ startHour: h, durationH: dur });
      } else {
        const auto = findNextNonOverlappingStart(occupied, dur, h, 0.25);
        if (auto !== null) {
          movedAny = true;
          fitted.push(auto);
          occupied.push({ startHour: auto, durationH: dur });
        } else {
          droppedAny = true;
        }
      }
    }

    fitted.sort((a, b) => a - b);

    setDraftAlloc((prev) => {
      if (fitted.length === 0) {
        const next = { ...prev };
        delete next[acId];
        return next;
      }
      return {
        ...prev,
        [acId]: {
          freq: fitted.length,
          departureHours: fitted,
          ...(replaceRouteId ? { replaceRouteId } : {}),
        },
      };
    });

    if (movedAny || droppedAny) {
      const msg = droppedAny
        ? isTr
          ? `Çakışmayı önlemek için seferler boş saatlere yeniden yerleştirildi (maks. ${fitted.length}x sığdı)`
          : `Flights were auto-moved to free slots to prevent overlaps (max ${fitted.length}x fit)`
        : isTr
          ? 'Çakışmayı önlemek için seferler boş saatlere yeniden yerleştirildi'
          : 'Flights were auto-moved to free slots to prevent overlaps';
      setRealignNotes((prev) => ({ ...prev, [acId]: msg }));
    } else {
      setRealignNotes((prev) => {
        if (!prev[acId]) return prev;
        const next = { ...prev };
        delete next[acId];
        return next;
      });
    }
    setActiveSlotEdit(null);
  };

  const setDepartureHourSlot = (acId: string, slotIdx: number, rawHour: number) => {
    const newH = normalizeHour24(rawHour, 0.25);
    let nextActiveIdx = slotIdx;
    setDraftAlloc((prev) => {
      const cur = prev[acId];
      if (!cur) return prev;
      const tagged = cur.departureHours.slice(0, cur.freq).map((h, i) => ({
        h: i === slotIdx ? newH : normalizeHour24(h, 0.25),
        origIdx: i,
      }));
      tagged.sort((a, b) => a.h - b.h);
      const foundNew = tagged.findIndex((x) => x.origIdx === slotIdx);
      if (foundNew >= 0) nextActiveIdx = foundNew;
      return {
        ...prev,
        [acId]: { ...cur, departureHours: tagged.map((x) => x.h) },
      };
    });
    setActiveSlotEdit({ acId, slotIdx: nextActiveIdx });
    setRealignNotes((prev) => {
      if (!prev[acId]) return prev;
      const next = { ...prev };
      delete next[acId];
      return next;
    });
  };

  const handleGapClick = (
    e: ReactMouseEvent<HTMLButtonElement>,
    acId: string,
    segStart: number,
    segEnd: number,
    activeExistingBlocks: AircraftTimetableBlock[],
    alloc: DraftAllocation,
    rtH: number,
    conflictBySlot: Map<number, string>,
    canAddMore: boolean,
  ) => {
    if (rtH <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = rect.width > 0 ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0;
    const clickedHour = normalizeHour24(segStart + ratio * (segEnd - segStart), 0.25);

    const hasActiveSlotForThisAc =
      activeSlotEdit?.acId === acId && activeSlotEdit.slotIdx < alloc.freq;
    const firstConflictIdx =
      conflictBySlot.size > 0 ? Array.from(conflictBySlot.keys())[0] : undefined;

    if (hasActiveSlotForThisAc) {
      const targetIdx = activeSlotEdit!.slotIdx;
      const occupied: OccupiedRef[] = [
        ...activeExistingBlocks.map((b) => ({ startHour: b.startHour, durationH: b.durationH, label: b.label })),
        ...alloc.departureHours
          .slice(0, alloc.freq)
          .map((h, i) => (i === targetIdx ? null : { startHour: h, durationH: rtH, label: `#${i + 1}` }))
          .filter((x): x is OccupiedRef => x !== null),
      ];
      const fit = !isCollidingWithAny(clickedHour, rtH, occupied)
        ? clickedHour
        : findNextNonOverlappingStart(occupied, rtH, clickedHour, 0.25);
      if (fit !== null) {
        setDepartureHourSlot(acId, targetIdx, fit);
      }
      return;
    }

    if (firstConflictIdx !== undefined) {
      const occupied: OccupiedRef[] = [
        ...activeExistingBlocks.map((b) => ({ startHour: b.startHour, durationH: b.durationH, label: b.label })),
        ...alloc.departureHours
          .slice(0, alloc.freq)
          .map((h, i) => (i === firstConflictIdx ? null : { startHour: h, durationH: rtH, label: `#${i + 1}` }))
          .filter((x): x is OccupiedRef => x !== null),
      ];
      const fit = !isCollidingWithAny(clickedHour, rtH, occupied)
        ? clickedHour
        : findNextNonOverlappingStart(occupied, rtH, clickedHour, 0.25);
      if (fit !== null) {
        setDepartureHourSlot(acId, firstConflictIdx, fit);
      }
      return;
    }

    if (canAddMore) {
      const occupied: OccupiedRef[] = [
        ...activeExistingBlocks.map((b) => ({ startHour: b.startHour, durationH: b.durationH, label: b.label })),
        ...alloc.departureHours.slice(0, alloc.freq).map((h, i) => ({ startHour: h, durationH: rtH, label: `#${i + 1}` })),
      ];
      const fit = !isCollidingWithAny(clickedHour, rtH, occupied)
        ? clickedHour
        : findNextNonOverlappingStart(occupied, rtH, clickedHour, 0.25);
      if (fit !== null) {
        setDraftAlloc((prev) => {
          const cur = prev[acId];
          const nextHours = [...(cur?.departureHours?.slice(0, cur.freq) ?? []), fit].sort((a, b) => a - b);
          return {
            ...prev,
            [acId]: {
              freq: nextHours.length,
              departureHours: nextHours,
              ...(cur?.replaceRouteId ? { replaceRouteId: cur.replaceRouteId } : {}),
            },
          };
        });
        setActiveSlotEdit(null);
      }
      return;
    }

    if (alloc.freq > 0) {
      const occupied: OccupiedRef[] = [
        ...activeExistingBlocks.map((b) => ({ startHour: b.startHour, durationH: b.durationH, label: b.label })),
        ...alloc.departureHours
          .slice(1, alloc.freq)
          .map((h, i) => ({ startHour: h, durationH: rtH, label: `#${i + 2}` })),
      ];
      const fit = !isCollidingWithAny(clickedHour, rtH, occupied)
        ? clickedHour
        : findNextNonOverlappingStart(occupied, rtH, clickedHour, 0.25);
      if (fit !== null) {
        setDepartureHourSlot(acId, 0, fit);
      }
    }
  };

  const handleCommit = () => {
    if (!fromCode || !toCode || fromCode === toCode) {
      toast(isTr ? 'Geçerli kalkış ve varış meydanı seçin.' : 'Select valid origin and destination.', 'warn');
      return;
    }
    if (hasAnyConflict) {
      toast(
        isTr
          ? 'Çakışan seferler var! Kaydetmeden önce kırmızı seferleri boş saatlere taşıyın.'
          : 'There are overlapping flights! Move conflicting flights to free slots before saving.',
        'warn',
      );
      return;
    }
    if (previewData?.airFreedom?.requiresPermit && !previewData.airFreedom.allowed) {
      toast(
        isTr ? 'Önce 5. Trafik Hakkı izni almalısınız.' : 'Please obtain 5th-Freedom air rights permit first.',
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
        isTr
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
        isTr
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
        maxWidth: 1180,
        width: isMobile ? '100vw' : 'min(97vw, 1180px)',
        maxHeight: isMobile ? '94dvh' : '92vh',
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
              ? isTr
                ? `Filo & Zaman Çizelgesi: ${fromCode} ↔ ${toCode}`
                : `Fleet & Timetable: ${fromCode} ↔ ${toCode}`
              : isTr
                ? 'Yeni Rota & 24s Filo Stüdyosu'
                : 'Route Creation & 24h Fleet Studio'}
          </h3>
          {previewSlice?.loading && (
            <span className="tag blue mono" style={{ fontSize: 9 }}>
              {isTr ? 'HESAPLANIYOR…' : 'CALCULATING…'}
            </span>
          )}
          {hasAnyConflict && (
            <span className="tt-conflict-badge">
              <AlertTriangle size={11} />
              {isTr ? 'Çakışma Var' : 'Overlap Detected'}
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
                  label={isTr ? 'Kalkış (Origin)' : 'Origin'}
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
                  title={isTr ? 'Yönü Değiştir' : 'Swap'}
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
                  label={isTr ? 'Varış (Destination)' : 'Destination'}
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

          {distKm > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', fontSize: 10.5 }}>
              <span className="tag mono">
                {fmtDist(distKm, lang)} · {fmtDuration(estFlightH, lang)}
              </span>
              {effectiveDemand && (
                <span className="tag blue mono">
                  {isTr ? 'Günlük Talep' : 'Daily O&D'}: <b>{fmtNum(effectiveDemand.total)}</b> (E:{fmtNum(effectiveDemand.eco)} / B:{fmtNum(effectiveDemand.biz)} / F:{fmtNum(effectiveDemand.first)})
                </span>
              )}
              {localCargoTon > 0 && (
                <span className="tag cargo mono">
                  {isTr ? 'Kargo' : 'Cargo'}: <b>{localCargoTon.toFixed(1)}t/{isTr ? 'g' : 'd'}</b>
                </span>
              )}
              <span className={`tag mono ${fromSlot === 3 ? 'low' : fromSlot === 2 ? 'amber' : 'green'}`}>
                {fromCode} IATA L{fromSlot}
              </span>
              <span className={`tag mono ${toSlot === 3 ? 'low' : toSlot === 2 ? 'amber' : 'green'}`}>
                {toCode} IATA L{toSlot}
              </span>
              {(Boolean(CURFEW_AIRPORTS[fromCode]) || Boolean(CURFEW_AIRPORTS[toCode])) && (
                <span className="tag amber mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Moon size={10} />
                  {isTr ? 'Gece Kısıtı (23:00–05:30)' : 'Night Curfew (23:00–05:30)'}
                  {' · '}
                  {[fromCode, toCode].filter((c) => Boolean(CURFEW_AIRPORTS[c])).join('/')}
                </span>
              )}
              {effectiveHsr && (
                <span className="tag amber mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <TrainFront size={11} />
                  {isTr ? 'YHT/HSR' : 'HSR'} {Math.floor(effectiveHsr.railMinutes / 60)}s{effectiveHsr.railMinutes % 60}dk · ${effectiveHsr.railFareUsd}
                </span>
              )}
              {previewData?.airFreedom?.requiresPermit && !previewData.airFreedom.allowed && (
                <span className="tag low" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <ShieldAlert size={11} />
                  <span>{isTr ? '5. Trafik Hakkı İzni Gerekli' : '5th-Freedom Permit Required'}</span>
                  <button
                    type="button"
                    className="btn xs primary"
                    style={{ padding: '1px 6px', fontSize: 9.5 }}
                    onClick={() => {
                      requestFifthFreedom(fromCode, toCode);
                      toast(
                        isTr
                          ? `${fromCode}↔${toCode} 5. Trafik Hakkı başvurusu gönderildi.`
                          : `5th-Freedom permit requested for ${fromCode}↔${toCode}.`,
                        'ok',
                      );
                    }}
                  >
                    {isTr ? 'İzin Al' : 'Request'}
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Fare Preset Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className="muted" style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>
                {isTr ? 'Fiyat Profili:' : 'Fare Preset:'}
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
                {isTr ? 'Önerilen / Standart' : 'Recommended / Std'}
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
            <button type="button" className="btn xs ghost" onClick={() => setShowFineFares((v) => !v)}>
              <SlidersHorizontal size={11} />
              {showFineFares
                ? isTr ? 'Sürgüleri Gizle' : 'Hide Sliders'
                : isTr ? 'İnce Ayar' : 'Fine Tune'}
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
                      <span>{cls === 'eco' ? t('ecoFare') : cls === 'biz' ? t('bizFare') : t('firstFare')}</span>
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

        {/* Main 2-Column Studio Body */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1.5fr 0.9fr',
            gap: 10,
            alignItems: 'start',
          }}
        >
          {/* LEFT: Fleet & 24-Hour Precision Timetable Designer */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Plane size={14} style={{ color: 'var(--accent)' }} />
                {isTr
                  ? `Filo & 24 Saatlik Çizelge (${sortedFleet.length} Uçak)`
                  : `Fleet & 24h Timetable (${sortedFleet.length} Aircraft)`}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className="muted" style={{ fontSize: 9.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <Moon size={10} /> {isTr ? 'Gece: 22:00–06:00' : 'Night: 22:00–06:00'}
                </span>
                <span className="tag blue mono">
                  {isTr ? `Seçili: ${totalSelectedFreq}x/gün` : `Scheduled: ${totalSelectedFreq}x/day`}
                </span>
              </div>
            </div>

            {sortedFleet.length === 0 ? (
              <div className="muted small" style={{ padding: 18, textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 8 }}>
                {isTr ? 'Filonuzda henüz uçak yok.' : 'No aircraft in your fleet yet.'}
              </div>
            ) : (
              sortedFleet.map((item) => {
                const {
                  ac,
                  tp,
                  compatible,
                  reason,
                  rtH,
                  existingBlocks,
                  uniqueExistingRoutes,
                  colorByRouteId,
                  activeExistingBlocks,
                  freeGaps,
                  validation,
                  conflictBySlot,
                  alloc,
                } = item;

                const familyLabel = formatFamilyName(tp?.familyId, lang);
                const totalUsedH = validation.totalHours;
                const canAddMore =
                  compatible &&
                  rtH > 0 &&
                  alloc.freq < 6 &&
                  alloc.freq < validation.maxAdditionalFlights;
                const isSelected = alloc.freq > 0;
                const acHasConflict = isSelected && !validation.valid;
                const seatSummary = tp?.isFreighter
                  ? `${tp.cargoTon ?? 0}t`
                  : `E${ac.cabin.eco} / B${ac.cabin.biz} / F${ac.cabin.first}`;
                const modelLabel = tp ? tp.name : ac.typeId;
                const realignNote = realignNotes[ac.id];

                return (
                  <div
                    key={ac.id}
                    style={{
                      border: `1.5px solid ${
                        acHasConflict ? 'var(--red)' : isSelected ? 'var(--accent)' : 'var(--border)'
                      }`,
                      background: !compatible
                        ? 'var(--bg-subtle)'
                        : acHasConflict
                          ? 'rgba(184, 50, 50, 0.06)'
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
                    {/* Aircraft Card Header */}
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
                            {isTr ? 'Kullanım:' : 'Util:'}{' '}
                            <b className={totalUsedH > 24.01 ? 'neg' : undefined}>
                              {totalUsedH.toFixed(1)}h / 24h
                            </b>
                          </span>
                          {rtH > 0 && (
                            <span>
                              {isTr ? 'Tur:' : 'RT:'} <b>{fmtDuration(rtH, lang)}</b>
                            </span>
                          )}
                          {compatible && rtH > 0 && (
                            <span>
                              {isTr ? 'Maks ek:' : 'Max add:'} <b>{Math.min(6, validation.maxAdditionalFlights)}x</b>
                            </span>
                          )}
                          {ac.condition < 85 && (
                            <span className="amber-txt">
                              {isTr ? 'Kondisyon:' : 'Cond:'} {Math.round(ac.condition)}%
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
                            onClick={() =>
                              setAircraftFreq(ac.id, alloc.freq - 1, existingBlocks, rtH, validation.maxAdditionalFlights)
                            }
                            aria-label="Decrease frequency"
                            style={{ width: 26, height: 26 }}
                          >
                            <Minus size={12} />
                          </button>
                          <span
                            className={`tag mono ${acHasConflict ? 'low' : isSelected ? 'blue' : ''}`}
                            style={{ minWidth: 36, textAlign: 'center', fontWeight: 800, fontSize: 11.5 }}
                          >
                            {alloc.freq}x
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={!canAddMore}
                            onClick={() =>
                              setAircraftFreq(ac.id, alloc.freq + 1, existingBlocks, rtH, validation.maxAdditionalFlights)
                            }
                            aria-label="Increase frequency"
                            title={
                              !canAddMore
                                ? isTr
                                  ? `Boş saatlere en fazla ${Math.min(6, validation.maxAdditionalFlights)}x sığar`
                                  : `Max ${Math.min(6, validation.maxAdditionalFlights)}x fits in free slots`
                                : undefined
                            }
                            style={{ width: 26, height: 26 }}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Issue A: Deduplicated Existing Route Chips & Single Kaydır Button Per Route */}
                    {uniqueExistingRoutes.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                          {uniqueExistingRoutes.map((ur) => {
                            const isReplaced = alloc.replaceRouteId === ur.routeId;
                            return (
                              <span
                                key={ur.routeId}
                                className="tag mono tt-route-chip"
                                style={{
                                  textDecoration: isReplaced ? 'line-through' : 'none',
                                  opacity: isReplaced ? 0.55 : 1,
                                  background: isReplaced ? 'rgba(184,50,50,0.12)' : 'var(--bg-subtle)',
                                }}
                              >
                                <span className="tt-swatch" style={{ background: ur.color }} />
                                {ur.label} ({ur.totalFreq}x) ·{' '}
                                <b className={ur.routeDailyNet >= 0 ? 'pos' : 'neg'}>
                                  {ur.routeDailyNet >= 0 ? '+' : ''}
                                  {fmtCompactMoney(ur.routeDailyNet)}/{isTr ? 'g' : 'd'}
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
                              {isTr ? 'Boş Saatlere Ekle' : 'Keep Existing'}
                            </button>
                            {uniqueExistingRoutes.map((ur) => (
                              <button
                                key={`rep-${ur.routeId}`}
                                type="button"
                                className={`chip-btn${alloc.replaceRouteId === ur.routeId ? ' active' : ''}`}
                                style={{
                                  fontSize: 9.8,
                                  padding: '2px 7px',
                                  borderColor: alloc.replaceRouteId === ur.routeId ? 'var(--amber)' : undefined,
                                }}
                                onClick={() => setAircraftReplace(ac.id, ur.routeId, existingBlocks, rtH)}
                              >
                                {isTr ? `${ur.label}'ten Kaydır` : `Move from ${ur.label}`}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Inline auto-realignment status note */}
                    {realignNote && (
                      <div className="tt-realign-note">
                        <Wand2 size={12} style={{ flexShrink: 0 }} />
                        <span>{realignNote}</span>
                      </div>
                    )}

                    {/* Issue C: Full 24-Hour Interactive Timeline with Night Bands, Midnight Wrap & Clickable Free Gaps */}
                    {compatible && (
                      <div className="tt-timeline-wrap">
                        <div className="tt-bar">
                          {/* Subtle night-band shading (00:00–06:00 and 22:00–24:00) */}
                          <div className="tt-night-band" style={{ left: '0%', width: '25%' }} />
                          <div className="tt-night-band" style={{ left: `${(22 / 24) * 100}%`, width: `${(2 / 24) * 100}%` }} />

                          {/* 3-hour vertical grid lines */}
                          {[3, 6, 9, 12, 15, 18, 21].map((hh) => (
                            <div
                              key={hh}
                              className={`tt-grid-line${hh === 6 || hh === 12 || hh === 18 ? ' major' : ''}`}
                              style={{ left: `${(hh / 24) * 100}%` }}
                            />
                          ))}

                          {/* Clickable Free Gap overlays */}
                          {freeGaps.flatMap((gap, gIdx) => {
                            const canFitInGap = rtH > 0 && gap.durationH + 0.01 >= rtH;
                            const segs = splitBlock24h(gap.startHour, gap.durationH);
                            return segs.map((seg, sIdx) => {
                              const leftPct = (seg.start / 24) * 100;
                              const widthPct = ((seg.end - seg.start) / 24) * 100;
                              if (widthPct < 0.8) return null;
                              const title = canFitInGap
                                ? isTr
                                  ? `Boşluk: ${fmtClock24(gap.startHour, lang)}–${fmtClock24(gap.startHour + gap.durationH, lang)} (${fmtDuration(gap.durationH, lang)}) · Tıklayıp yerleştir`
                                  : `Free gap: ${fmtClock24(gap.startHour, lang)}–${fmtClock24(gap.startHour + gap.durationH, lang)} (${fmtDuration(gap.durationH, lang)}) · Click to place`
                                : isTr
                                  ? `Dar boşluk: ${fmtDuration(gap.durationH, lang)} (tur için yetersiz)`
                                  : `Short gap: ${fmtDuration(gap.durationH, lang)} (too short for RT)`;
                              return (
                                <button
                                  key={`gap-${gIdx}-${sIdx}`}
                                  type="button"
                                  className={`tt-gap-overlay${canFitInGap ? '' : ' tight'}`}
                                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                  title={title}
                                  onClick={(e) => {
                                    if (!canFitInGap && !activeSlotEdit && conflictBySlot.size === 0) return;
                                    handleGapClick(
                                      e,
                                      ac.id,
                                      seg.start,
                                      seg.end,
                                      activeExistingBlocks,
                                      alloc,
                                      rtH,
                                      conflictBySlot,
                                      canAddMore,
                                    );
                                  }}
                                />
                              );
                            });
                          })}

                          {/* Existing route blocks (split cleanly across midnight!) */}
                          {existingBlocks.flatMap((b, bIdx) => {
                            const isReplaced = alloc.replaceRouteId === b.routeId;
                            const color = colorByRouteId.get(b.routeId) ?? '#475569';
                            const segs = splitBlock24h(b.startHour, b.durationH);
                            const tip = `${b.label} · ${fmtClock24(b.startHour, lang)} → ${fmtClock24(b.startHour + b.durationH, lang)}${isReplaced ? (isTr ? ' (Kaydırılacak)' : ' (Replaced)') : ''}`;
                            return segs.map((seg, sIdx) => {
                              const leftPct = (seg.start / 24) * 100;
                              const widthPct = ((seg.end - seg.start) / 24) * 100;
                              if (widthPct < 0.4) return null;
                              return (
                                <div
                                  key={`ex-${b.routeId}-${bIdx}-${sIdx}`}
                                  title={tip}
                                  className={`tt-block ${isReplaced ? 'tt-block-replaced' : 'tt-block-existing'}`}
                                  style={{
                                    left: `${leftPct}%`,
                                    width: `${widthPct}%`,
                                    background: isReplaced ? undefined : color,
                                  }}
                                >
                                  {widthPct > 8 ? b.label : widthPct > 4 ? b.label.slice(-3) : ''}
                                </div>
                              );
                            });
                          })}

                          {/* Proposed new route blocks (split cleanly across midnight!) */}
                          {alloc.departureHours.slice(0, alloc.freq).flatMap((depH, sIdx) => {
                            const dur = Math.max(0.5, rtH || 3);
                            const segs = splitBlock24h(depH, dur);
                            const isEditingThis = activeSlotEdit?.acId === ac.id && activeSlotEdit.slotIdx === sIdx;
                            const conflictWith = conflictBySlot.get(sIdx);
                            const tip = conflictWith
                              ? isTr
                                ? `#${sIdx + 1} ${fromCode}↔${toCode} · ${fmtClock24(depH, lang)} → ${fmtClock24(depH + dur, lang)} (${conflictWith} ile çakışıyor!)`
                                : `#${sIdx + 1} ${fromCode}↔${toCode} · ${fmtClock24(depH, lang)} → ${fmtClock24(depH + dur, lang)} (Overlaps ${conflictWith}!)`
                              : `#${sIdx + 1} ${fromCode}↔${toCode} · ${fmtClock24(depH, lang)} → ${fmtClock24(depH + dur, lang)} (${fmtDuration(dur, lang)})`;

                            return segs.map((seg, partIdx) => {
                              const leftPct = (seg.start / 24) * 100;
                              const widthPct = ((seg.end - seg.start) / 24) * 100;
                              if (widthPct < 0.4) return null;
                              return (
                                <button
                                  key={`prop-${sIdx}-${partIdx}`}
                                  type="button"
                                  onClick={() => setActiveSlotEdit(isEditingThis ? null : { acId: ac.id, slotIdx: sIdx })}
                                  title={tip}
                                  className={`tt-block tt-block-proposed${isEditingThis ? ' active' : ''}${conflictWith ? ' conflict' : ''}`}
                                  style={{
                                    left: `${leftPct}%`,
                                    width: `${Math.max(2, widthPct)}%`,
                                    background: conflictWith ? 'var(--red)' : isEditingThis ? 'var(--accent)' : 'var(--green)',
                                  }}
                                >
                                  {widthPct > 6.5 ? fmtClock24(depH, lang) : widthPct > 3 ? `#${sIdx + 1}` : ''}
                                </button>
                              );
                            });
                          })}
                        </div>

                        {/* Full 24-Hour Axis (every 3 hours) */}
                        <div className="tt-axis mono">
                          {AXIS_HOURS.map((h) => (
                            <span
                              key={h}
                              className={h <= 3 || h === 24 ? 'night-lbl' : undefined}
                            >
                              {String(h).padStart(2, '0')}:00
                            </span>
                          ))}
                        </div>

                        {/* Issue D: Detailed 15-Minute Precision Controls for Each Flight */}
                        {isSelected && (
                          <div className="tt-slot-list">
                            {alloc.departureHours.slice(0, alloc.freq).map((depH, sIdx) => {
                              const isActive = activeSlotEdit?.acId === ac.id && activeSlotEdit.slotIdx === sIdx;
                              const conflictWith = conflictBySlot.get(sIdx);
                              const endH = depH + (rtH || 0);
                              const startStr = fmtClock24(depH, lang);
                              const endStr = fmtClock24(endH, lang);

                              // Build occupied array excluding THIS slot so sibling & existing overlaps are accurately checked
                              const occupied: OccupiedRef[] = [
                                ...activeExistingBlocks.map((b) => ({
                                  startHour: b.startHour,
                                  durationH: b.durationH,
                                  label: b.label,
                                })),
                                ...alloc.departureHours
                                  .slice(0, alloc.freq)
                                  .map((h, i) =>
                                    i === sIdx
                                      ? null
                                      : { startHour: h, durationH: rtH || 0.5, label: `#${i + 1}` },
                                  )
                                  .filter((x): x is OccupiedRef => x !== null),
                              ];

                              const prev1h = findDirectedValidSlot(occupied, rtH, depH, -1, -1);
                              const prev15 = findDirectedValidSlot(occupied, rtH, depH, -0.25, -1);
                              const next15 = findDirectedValidSlot(occupied, rtH, depH, 0.25, 1);
                              const next1h = findDirectedValidSlot(occupied, rtH, depH, 1, 1);
                              const autoFitSlot = findNextNonOverlappingStart(occupied, rtH, depH, 0.25);

                              const depCurfew = evaluateNightCurfew(fromCode, depH, tp);
                              const arrHourNorm = normalizeHour24(depH + estFlightH, 0.25);
                              const arrCurfew = evaluateNightCurfew(toCode, arrHourNorm, tp);
                              const slotCurfew = depCurfew.inCurfewWindow
                                ? { code: fromCode, ...depCurfew }
                                : arrCurfew.inCurfewWindow
                                  ? { code: toCode, ...arrCurfew }
                                  : null;

                              const depHrInt = Math.floor(normalizeHour24(depH, 0.25)) % 24;
                              const fromSlotInfo =
                                fromAp && fromSlot === 3
                                  ? getHourlySlotAvailability(fromAp, depHrInt)
                                  : null;
                              const arrHrInt = Math.floor(arrHourNorm) % 24;
                              const toSlotInfo =
                                toAp && toSlot === 3
                                  ? getHourlySlotAvailability(toAp, arrHrInt)
                                  : null;
                              const peakSlotWarn =
                                fromSlotInfo && (fromSlotInfo.isPeakHour || fromSlotInfo.congested)
                                  ? { code: fromCode, hour: depHrInt, ...fromSlotInfo }
                                  : toSlotInfo && (toSlotInfo.isPeakHour || toSlotInfo.congested)
                                    ? { code: toCode, hour: arrHrInt, ...toSlotInfo }
                                    : null;

                              return (
                                <div
                                  key={`slot-${sIdx}`}
                                  className={`tt-slot-row${conflictWith ? ' conflict' : isActive ? ' active' : ''}`}
                                >
                                  <div className="tt-slot-top">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                      <button
                                        type="button"
                                        className="tt-slot-id mono"
                                        onClick={() => setActiveSlotEdit(isActive ? null : { acId: ac.id, slotIdx: sIdx })}
                                        title={
                                          isTr
                                            ? 'Zaman çubuğundaki boşluğa tıklayarak bu seferi taşıyın'
                                            : 'Select then click a free gap on the timeline bar to move'
                                        }
                                      >
                                        <Clock size={11} style={{ color: conflictWith ? 'var(--red)' : 'var(--accent)' }} />
                                        <span>#{sIdx + 1}</span>
                                        <span className="tag mono" style={{ fontSize: 10, padding: '1px 6px' }}>
                                          {startStr} → {endStr}
                                        </span>
                                      </button>
                                      {conflictWith && (
                                        <span className="tt-conflict-badge">
                                          <AlertTriangle size={10} />
                                          {isTr
                                            ? `${conflictWith} ile çakışıyor!`
                                            : `Overlaps with ${conflictWith}!`}
                                        </span>
                                      )}
                                      {slotCurfew && (
                                        <span
                                          className={`tag mono ${slotCurfew.restricted ? 'low' : 'amber'}`}
                                          style={{ fontSize: 9.2, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                        >
                                          <Moon size={9} />
                                          {slotCurfew.code}{' '}
                                          {slotCurfew.restricted
                                            ? isTr ? 'Gece Yasağı' : 'Curfew Ban'
                                            : isTr ? `Gece +${fmtCompactMoney(slotCurfew.surchargeUsd)}` : `Curfew +${fmtCompactMoney(slotCurfew.surchargeUsd)}`}
                                        </span>
                                      )}
                                      {peakSlotWarn && (
                                        <span
                                          className={`tag mono ${peakSlotWarn.freePoolRemaining === 0 ? 'low' : 'amber'}`}
                                          style={{ fontSize: 9.2 }}
                                        >
                                          L3 {peakSlotWarn.code} {String(peakSlotWarn.hour).padStart(2, '0')}:00{' '}
                                          {peakSlotWarn.freePoolRemaining === 0
                                            ? isTr
                                              ? `· İkincil ${fmtCompactMoney(peakSlotWarn.secondaryPriceUsd)}`
                                              : `· Sec. ${fmtCompactMoney(peakSlotWarn.secondaryPriceUsd)}`
                                            : isTr
                                              ? `· ${peakSlotWarn.freePoolRemaining} boş slot`
                                              : `· ${peakSlotWarn.freePoolRemaining} left`}
                                        </span>
                                      )}
                                    </div>

                                    <div className="tt-slot-controls">
                                      <button
                                        type="button"
                                        className="chip-btn mono"
                                        style={{ padding: '2px 5px', fontSize: 9.5 }}
                                        disabled={prev1h === null}
                                        onClick={() => prev1h !== null && setDepartureHourSlot(ac.id, sIdx, prev1h)}
                                        title={prev1h !== null ? `→ ${fmtClock24(prev1h, lang)}` : undefined}
                                      >
                                        -1{isTr ? 'sa' : 'h'}
                                      </button>
                                      <button
                                        type="button"
                                        className="chip-btn mono"
                                        style={{ padding: '2px 5px', fontSize: 9.5 }}
                                        disabled={prev15 === null}
                                        onClick={() => prev15 !== null && setDepartureHourSlot(ac.id, sIdx, prev15)}
                                        title={prev15 !== null ? `→ ${fmtClock24(prev15, lang)}` : undefined}
                                      >
                                        -15{isTr ? 'dk' : 'm'}
                                      </button>

                                      <select
                                        className="tt-slot-select mono"
                                        value={String(normalizeHour24(depH, 0.25))}
                                        aria-label={isTr ? `Sefer #${sIdx + 1} kalkış saati` : `Flight #${sIdx + 1} departure time`}
                                        onChange={(e) => setDepartureHourSlot(ac.id, sIdx, Number(e.target.value))}
                                      >
                                        {SLOTS_96.map((slotH) => {
                                          const isCurrent = Math.abs(slotH - normalizeHour24(depH, 0.25)) < 1e-4;
                                          const blockedBy = isCurrent ? null : isCollidingWithAny(slotH, rtH, occupied);
                                          const labelTxt = fmtClock24(slotH, lang);
                                          return (
                                            <option key={slotH} value={String(slotH)} disabled={Boolean(blockedBy)}>
                                              {blockedBy ? `⛔ ${labelTxt} (${blockedBy})` : labelTxt}
                                            </option>
                                          );
                                        })}
                                      </select>

                                      <button
                                        type="button"
                                        className="chip-btn mono"
                                        style={{ padding: '2px 5px', fontSize: 9.5 }}
                                        disabled={next15 === null}
                                        onClick={() => next15 !== null && setDepartureHourSlot(ac.id, sIdx, next15)}
                                        title={next15 !== null ? `→ ${fmtClock24(next15, lang)}` : undefined}
                                      >
                                        +15{isTr ? 'dk' : 'm'}
                                      </button>
                                      <button
                                        type="button"
                                        className="chip-btn mono"
                                        style={{ padding: '2px 5px', fontSize: 9.5 }}
                                        disabled={next1h === null}
                                        onClick={() => next1h !== null && setDepartureHourSlot(ac.id, sIdx, next1h)}
                                        title={next1h !== null ? `→ ${fmtClock24(next1h, lang)}` : undefined}
                                      >
                                        +1{isTr ? 'sa' : 'h'}
                                      </button>
                                      <button
                                        type="button"
                                        className="btn xs ghost"
                                        style={{ padding: '2px 6px', fontSize: 9.4 }}
                                        disabled={autoFitSlot === null}
                                        onClick={() => autoFitSlot !== null && setDepartureHourSlot(ac.id, sIdx, autoFitSlot)}
                                        title={
                                          autoFitSlot !== null
                                            ? isTr
                                              ? `Boşluğa yerleştir: ${fmtClock24(autoFitSlot, lang)}`
                                              : `Auto-fit to: ${fmtClock24(autoFitSlot, lang)}`
                                            : isTr
                                              ? 'Uygun boşluk yok'
                                              : 'No free gap available'
                                        }
                                      >
                                        <Wand2 size={10} />
                                        {isTr ? 'Boşluğa Yerleştir' : 'Auto-Fit'}
                                      </button>
                                    </div>
                                  </div>

                                  {/* Quick 24h Day & Night Period Buttons */}
                                  <div className="tt-period-row">
                                    {PERIOD_PRESETS.map((p) => {
                                      const isCur = Math.abs(normalizeHour24(depH, 0.25) - p.hour) < 1e-4;
                                      const blocked = !isCur && Boolean(isCollidingWithAny(p.hour, rtH, occupied));
                                      return (
                                        <button
                                          key={p.hour}
                                          type="button"
                                          className={`chip-btn mono${isCur ? ' active' : ''}`}
                                          disabled={blocked}
                                          style={{
                                            fontSize: 9.2,
                                            padding: '1px 6px',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 3,
                                          }}
                                          title={
                                            blocked
                                              ? isTr
                                                ? 'Bu saat mevcut bir seferle çakışıyor'
                                                : 'Conflicts with an existing flight'
                                              : `${isTr ? p.tr : p.en} → ${fmtClock24(p.hour + rtH, lang)}`
                                          }
                                          onClick={() => setDepartureHourSlot(ac.id, sIdx, p.hour)}
                                        >
                                          {p.night && <Moon size={9} />}
                                          {isTr ? p.tr : p.en}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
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
                {isTr ? 'Toplam Filo Net Kâr Değişimi' : 'Total Fleet Net Profit Delta'}
              </div>
              <div
                className={`mono ${trueNetDelta >= 0 ? 'pos' : 'neg'}`}
                style={{ fontSize: 22, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {trueNetDelta >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                {trueNetDelta >= 0 ? '+' : ''}
                {fmtCompactMoney(trueNetDelta)}/{isTr ? 'gün' : 'day'}
              </div>
              <div className="muted" style={{ fontSize: 10 }}>
                {isTr
                  ? 'Yeni hat kârı + kaydırılan hatların fırsat maliyeti dahil'
                  : 'Includes new route profit + displaced route opportunity cost'}
              </div>
            </div>

            {/* New Route Expected Profit */}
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
                <span>{isTr ? 'Yeni Hat Beklenen Kârı' : 'New Route Expected Profit'}</span>
                <span className="tag mono">{totalSelectedFreq}x/{isTr ? 'g' : 'd'}</span>
              </div>
              <div className="skip-kpi-grid mono" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                <div className="kpi">
                  <span className="lbl">{isTr ? 'Gelir' : 'Revenue'}</span>
                  <b>{fmtCompactMoney(previewData?.routeExpectedRev ?? 0)}</b>
                </div>
                <div className="kpi">
                  <span className="lbl">{isTr ? 'Maliyet' : 'Cost'}</span>
                  <b>{fmtCompactMoney(previewData?.routeExpectedCost ?? 0)}</b>
                </div>
                <div className="kpi">
                  <span className="lbl">{isTr ? 'Doluluk %' : 'Load Factor'}</span>
                  <b>
                    {Math.round(previewData?.expectedLfPct ?? 0)}%{' '}
                    <small className="muted">
                      ({fmtNum(previewData?.expectedPax ?? 0)}/{fmtNum(previewData?.totalSeats ?? 0)})
                    </small>
                  </b>
                </div>
                <div className="kpi">
                  <span className="lbl">{isTr ? 'Günlük Net' : 'Daily Net'}</span>
                  <b className={routeNet >= 0 ? 'pos' : 'neg'}>
                    {routeNet >= 0 ? '+' : ''}
                    {fmtCompactMoney(routeNet)}
                  </b>
                </div>
              </div>
              {(previewData?.curfewSurchargeUsd ?? 0) > 0 && (
                <div
                  className="ops-subrow mono"
                  style={{
                    fontSize: 10,
                    padding: '4px 7px',
                    borderRadius: 5,
                    background: 'rgba(180, 105, 14, 0.12)',
                    border: '1px solid rgba(180, 105, 14, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Moon size={10} style={{ color: 'var(--amber)' }} />
                    <span>{isTr ? 'Gece Gürültü Ücreti' : 'Night Curfew Fee'}</span>
                  </span>
                  <b className="neg">
                    -{fmtCompactMoney(previewData!.curfewSurchargeUsd!)}/{isTr ? 'g' : 'd'}
                  </b>
                </div>
              )}
            </div>

            {/* Displaced Route Impact */}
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
                <span>{isTr ? 'Kaydırılan Hat Etkisi' : 'Displaced Route Impact'}</span>
                <b className={`mono ${displacedDelta < 0 ? 'neg' : 'pos'}`}>
                  {displacedDelta === 0
                    ? '$0'
                    : `${displacedDelta >= 0 ? '+' : ''}${fmtCompactMoney(displacedDelta)}/${isTr ? 'g' : 'd'}`}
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
                      {fmtCompactMoney(d.netDelta)}/{isTr ? 'g' : 'd'}
                    </b>
                  </div>
                ))
              ) : (
                <div className="muted small" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5 }}>
                  <CheckCircle2 size={12} className="pos" />
                  {isTr
                    ? 'Boş saatler kullanılıyor — mevcut hatlarda kayıp yok ($0).'
                    : 'Using idle hours — zero opportunity cost ($0).'}
                </div>
              )}
            </div>

            {/* Dynamic SVG Frequency Curve */}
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
                {isTr ? 'Frekansa Göre Kâr & Doluluk Eğrisi (1x–6x)' : 'Profit & Load Factor vs Frequency (1x–6x)'}
              </div>
              <FrequencyProfitChart
                curve={previewData?.frequencyCurve ?? []}
                activeFreq={totalSelectedFreq || 1}
                lang={lang}
              />
            </div>

            {effectiveDemand && (
              <div className="muted mono" style={{ fontSize: 10, textAlign: 'right' }}>
                {isTr ? 'Önerilen Fiyat:' : 'Ref Fares:'} E {fmtMoney(effectiveRef.eco)} · B {fmtMoney(effectiveRef.biz)} · F {fmtMoney(effectiveRef.first)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 0 }}>
        <span className={hasAnyConflict ? 'neg small' : 'muted small'} style={{ fontWeight: hasAnyConflict ? 700 : 400 }}>
          {hasAnyConflict
            ? isTr
              ? 'Kaydetmek için çakışan kırmızı seferleri boş saatlere taşıyın veya azaltın.'
              : 'Move conflicting red flights to free slots or reduce frequency to save.'
            : totalSelectedFreq === 0
              ? isTr
                ? 'Not: Uçak seçmeden de hattı açıp daha sonra atama yapabilirsiniz.'
                : 'Note: You can also open the corridor now and assign aircraft later.'
              : isTr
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
            disabled={!fromCode || !toCode || fromCode === toCode || hasAnyConflict}
            onClick={handleCommit}
          >
            {isEditMode
              ? isTr ? 'Zaman Çizelgesini Kaydet' : 'Save Timetable'
              : isTr ? 'Rota Aç & Filoyu Ata' : 'Open Route & Assign Fleet'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteCreationModal;
