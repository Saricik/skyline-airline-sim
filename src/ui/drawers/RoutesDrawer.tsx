import React, { useMemo, useRef, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowUpDown,
  BarChart2,
  LayoutGrid,
  List,
  PenTool,
  Plus,
  Search,
  ShieldAlert,
  Target,
  TrainFront,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, getAirportSlotLevel, getHsrCorridor } from '../../data';
import { evaluateAirFreedom } from '../../sim/airspace';
import { pairKey } from '../../sim/indexes';
import type { Aircraft, AirportRef, OverbookingPct, Rival, RmPolicy, Route } from '../../sim/types';
import { fmtCompactMoney, fmtDist } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';

type RouteFilter = 'all' | 'unprofitable' | 'unassigned' | 'priceWar' | 'cargo' | 'hsr' | 'slot3';
type ViewMode = 'cards' | 'grid';

interface RouteRowData {
  id: string;
  route: Route;
  pairLabel: string;
  fromCity: string;
  toCity: string;
  distKm: number;
  freq: number;
  isCargoOnly: boolean;
  hasPriceWar: boolean;
  hsrMinutes: number | null;
  maxSlotLevel: 1 | 2 | 3;
  rmPolicy: RmPolicy;
  overbookingPct: OverbookingPct;
  profit: number;
  lf: number;
  be: number;
  beGap: number;
  otp: number;
  bizPax: number;
  tourPax: number;
  connectPax: number;
  cargoTon: number;
  cargoCap: number;
  searchHay: string;
}

const columnHelper = createColumnHelper<RouteRowData>();

const FILTER_OPTIONS: Array<{ id: RouteFilter; label: string; trLabel: string }> = [
  { id: 'all', label: 'All', trLabel: 'Tümü' },
  { id: 'unprofitable', label: 'Unprofitable', trLabel: 'Zararlı' },
  { id: 'unassigned', label: 'Unassigned', trLabel: 'Atanmamış' },
  { id: 'priceWar', label: 'Price War', trLabel: 'Fiyat Savaşı' },
  { id: 'cargo', label: 'Cargo', trLabel: 'Kargo' },
  { id: 'hsr', label: 'HSR', trLabel: 'YHT' },
  { id: 'slot3', label: 'Slot L3', trLabel: 'Slot L3' },
];

const SORT_PRESETS: Array<{ id: string; desc: boolean; label: string; trLabel: string }> = [
  { id: 'profit', desc: true, label: 'Profit', trLabel: 'Kâr' },
  { id: 'lf', desc: true, label: 'LF%', trLabel: 'Doluluk%' },
  { id: 'be', desc: false, label: 'Break-Even', trLabel: 'Başabaş' },
  { id: 'otp', desc: true, label: 'OTP', trLabel: 'Zamanında' },
  { id: 'distKm', desc: true, label: 'Distance', trLabel: 'Mesafe' },
];

const RM_POLICIES: Array<{ id: RmPolicy; label: string }> = [
  { id: 'yield', label: 'Yield' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'load', label: 'Load' },
];

const OVERBOOKING_OPTIONS: readonly OverbookingPct[] = [0, 2, 5];
const EMPTY_ROUTES: Route[] = [];
const EMPTY_FLEET: Aircraft[] = [];
const EMPTY_RIVALS: Rival[] = [];

export const RoutesDrawer: React.FC = () => {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const routes = useSimStore((s) => s.gameState?.routes) ?? EMPTY_ROUTES;
  const fleet = useSimStore((s) => s.gameState?.fleet) ?? EMPTY_FLEET;
  const rivals = useSimStore((s) => s.gameState?.rivals) ?? EMPTY_RIVALS;
  const hubCode = useSimStore((s) => s.gameState?.airline.hubCode ?? '');
  const selectedRouteId = useSimStore((s) => s.selectedRouteId);
  const drawMode = useSimStore((s) => s.mapState.drawMode);
  const autoOpenPlanner = useSimStore((s) => s.mapState.autoOpenPlanner);
  const routeBuilder = useSimStore((s) => s.routeBuilder);

  const toggleDrawMode = useSimStore((s) => s.toggleDrawMode);
  const updateMapState = useSimStore((s) => s.updateMapState);
  const setRouteBuilder = useSimStore((s) => s.setRouteBuilder);
  const openRoute = useSimStore((s) => s.openRoute);
  const closeRoute = useSimStore((s) => s.closeRoute);
  const autoOptimizeFares = useSimStore((s) => s.autoOptimizeFares);
  const setRmPolicy = useSimStore((s) => s.setRmPolicy);
  const requestFifthFreedom = useSimStore((s) => s.requestFifthFreedom);
  const worldIntel = useSimStore((s) => s.worldIntel);
  const openModal = useSimStore((s) => s.openModal);
  const selectRoute = useSimStore((s) => s.selectRoute);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const assignAircraft = useSimStore((s) => s.assignAircraft);
  const toast = useSimStore((s) => s.toast);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RouteFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'profit', desc: true }]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const capByRoute = useMemo(() => {
    const map = new Map<string, { freq: number; hasPax: boolean; hasCargo: boolean; cargoCap: number }>();
    for (const ac of fleet) {
      const tp = AIRCRAFT_MAP[ac.typeId];
      const isF = Boolean(tp?.isFreighter);
      for (const asg of ac.assignments || []) {
        let entry = map.get(asg.routeId);
        if (!entry) {
          entry = { freq: 0, hasPax: false, hasCargo: false, cargoCap: 0 };
          map.set(asg.routeId, entry);
        }
        entry.freq += asg.freqPerDay;
        if (isF) {
          entry.hasCargo = true;
          entry.cargoCap += (tp?.cargoTon ?? 0) * asg.freqPerDay * 2;
        } else {
          entry.hasPax = true;
        }
      }
    }
    return map;
  }, [fleet]);

  const priceWarPairs = useMemo(() => {
    const set = new Set<string>();
    for (const rv of rivals) {
      if (rv.bankrupt || !rv.priceWars) continue;
      for (const [pk, pw] of Object.entries(rv.priceWars)) {
        if (pw && pw.daysLeft > 0) set.add(pk);
      }
    }
    return set;
  }, [rivals]);

  const rowsData = useMemo<RouteRowData[]>(() => {
    const q = query.trim().toLowerCase();
    const out: RouteRowData[] = [];
    for (const r of routes) {
      const st = r.lastDayStats;
      const cap = capByRoute.get(r.id);
      const fromAp = AIRPORT_MAP[r.from];
      const toAp = AIRPORT_MAP[r.to];
      const fromCity = fromAp?.city ?? r.from;
      const toCity = toAp?.city ?? r.to;
      const freq = cap?.freq ?? 0;
      const isCargoOnly = Boolean(st?.isCargoOnly || (cap && cap.hasCargo && !cap.hasPax));
      const pk = pairKey(r.from, r.to);
      const hasPriceWar = priceWarPairs.has(pk);
      const hsr = getHsrCorridor(r.from, r.to);
      const hsrMinutes = hsr ? hsr.railMinutes : null;
      const slotFrom = fromAp ? getAirportSlotLevel(fromAp) : 1;
      const slotTo = toAp ? getAirportSlotLevel(toAp) : 1;
      const maxSlotLevel = Math.max(slotFrom, slotTo) as 1 | 2 | 3;
      const profit = st?.profit ?? 0;
      const lf = st?.loadFactor ?? 0;
      const be = st?.breakEvenLF ?? 0;
      const otp = st?.otpPct ?? 0;
      const rmPolicy: RmPolicy = (r.rmPolicy as RmPolicy) || 'balanced';
      const overbookingPct: OverbookingPct =
        r.overbookingPct === 2 || r.overbookingPct === 5 ? r.overbookingPct : 0;

      if (filter === 'unprofitable' && profit >= 0) continue;
      if (filter === 'unassigned' && freq > 0) continue;
      if (filter === 'priceWar' && !hasPriceWar) continue;
      if (filter === 'cargo' && !isCargoOnly && (st?.cargoTonCarried ?? 0) <= 0) continue;
      if (filter === 'hsr' && !hsr) continue;
      if (filter === 'slot3' && maxSlotLevel < 3) continue;

      const searchHay = `${r.from} ${r.to} ${fromCity} ${toCity} ${fromAp?.name ?? ''} ${toAp?.name ?? ''} ${fromAp?.country ?? ''} ${toAp?.country ?? ''}`.toLowerCase();
      if (q && !searchHay.includes(q)) continue;

      out.push({
        id: r.id,
        route: r,
        pairLabel: `${r.from} ↔ ${r.to}`,
        fromCity,
        toCity,
        distKm: r.distKm,
        freq,
        isCargoOnly,
        hasPriceWar,
        hsrMinutes,
        maxSlotLevel,
        rmPolicy,
        overbookingPct,
        profit,
        lf,
        be,
        beGap: lf - be,
        otp,
        bizPax: st?.bizSegPax ?? 0,
        tourPax: st?.tourSegPax ?? 0,
        connectPax: st?.connectPax ?? 0,
        cargoTon: st?.cargoTonCarried ?? 0,
        cargoCap: st?.cargoTonCap ?? cap?.cargoCap ?? 0,
        searchHay,
      });
    }
    return out;
  }, [routes, capByRoute, priceWarPairs, filter, query]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('pairLabel', {
        header: 'Route',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0 }}>
              <span className="mono" style={{ fontWeight: 700 }}>{row.pairLabel}</span>
              {row.freq === 0 && <span className="tag amber" title="Unassigned">!</span>}
              {row.hasPriceWar && <span className="tag low" title="Price War">W</span>}
              {row.hsrMinutes !== null && <span className="tag amber" title={`HSR ${row.hsrMinutes}m`}>R</span>}
              {row.maxSlotLevel === 3 && <span className="tag blue" title="IATA Level 3 Slot">L3</span>}
              {row.isCargoOnly && <span className="tag cargo" title="Cargo">C</span>}
            </div>
          );
        },
      }),
      columnHelper.accessor('lf', {
        header: 'LF%',
        cell: (info) => {
          const row = info.row.original;
          const cls = row.freq === 0 ? 'muted' : row.lf >= row.be ? 'pos' : 'neg';
          return (
            <span className={`mono ${cls}`}>
              {row.lf}% <small className="muted">/{row.be}%</small>
            </span>
          );
        },
      }),
      columnHelper.accessor('be', {
        header: 'BE%',
        cell: (info) => <span className="mono muted">{info.getValue()}%</span>,
      }),
      columnHelper.accessor('otp', {
        header: 'OTP',
        cell: (info) => <span className="mono">{info.getValue()}%</span>,
      }),
      columnHelper.accessor('distKm', {
        header: 'Dist',
        cell: (info) => <span className="mono muted">{Math.round(info.getValue())}</span>,
      }),
      columnHelper.accessor('profit', {
        header: 'Profit',
        cell: (info) => {
          const v = info.getValue();
          return (
            <span className={`mono ${v >= 0 ? 'pos' : 'neg'}`} style={{ fontWeight: 700 }}>
              {fmtCompactMoney(v)}
            </span>
          );
        },
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: rowsData,
    columns,
    state: {
      sorting,
      columnVisibility: { be: false, distKm: false },
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const sortedRows = table.getRowModel().rows;

  const rowVirtualizer = useVirtualizer({
    count: sortedRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (viewMode === 'grid' ? 28 : 172),
    overscan: 8,
  });

  const activeSortId = sorting[0]?.id ?? 'profit';
  const activeSortDesc = sorting[0]?.desc ?? true;

  const handleSortPreset = (id: string, defaultDesc: boolean) => {
    setSorting((prev) => {
      if (prev[0]?.id === id) {
        return [{ id, desc: !prev[0].desc }];
      }
      return [{ id, desc: defaultDesc }];
    });
  };

  const handleQuickAssign = (route: Route) => {
    const tpCheck = fleet.find((ac) => {
      if ((ac.groundedDays || 0) > 0) return false;
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) return false;
      if (route.distKm > tp.rangeKm) return false;
      const minRwy = Math.min(AIRPORT_MAP[route.from]?.runwayM ?? 9999, AIRPORT_MAP[route.to]?.runwayM ?? 9999);
      return minRwy >= tp.minRunwayM;
    });
    if (!tpCheck) {
      toast(t('noFreeAircraft'), 'warn');
      return;
    }
    assignAircraft(tpCheck.id, route.id, 1, 'morning');
  };

  const handleOpenInlineRoute = (e: React.FormEvent) => {
    e.preventDefault();
    const fromCode = (routeBuilder.from || hubCode).trim().toUpperCase();
    const toCode = routeBuilder.to.trim().toUpperCase();
    if (!AIRPORT_MAP[fromCode] || !AIRPORT_MAP[toCode] || fromCode === toCode) {
      toast('Enter valid distinct airport codes (e.g. IST → LHR)', 'warn');
      return;
    }
    openRoute(fromCode, toCode);
    setRouteBuilder({ open: false, to: '' });
  };

  const intel = (worldIntel?.intel ?? {}) as {
    openSkiesSandbox?: boolean;
    fifthFreedomPermits?: string[];
  };
  const inlineFromCode = (routeBuilder.from || hubCode).trim().toUpperCase();
  const inlineToCode = routeBuilder.to.trim().toUpperCase();
  const inlineHsr =
    routeBuilder.open && inlineFromCode && inlineToCode.length >= 3
      ? getHsrCorridor(inlineFromCode, inlineToCode)
      : undefined;
  const inlineAirFreedom =
    routeBuilder.open && AIRPORT_MAP[inlineFromCode] && AIRPORT_MAP[inlineToCode] && inlineFromCode !== inlineToCode
      ? evaluateAirFreedom({
          homeCountry: AIRPORT_MAP[hubCode]?.country ?? '',
          fromAp: AIRPORT_MAP[inlineFromCode] as unknown as AirportRef,
          toAp: AIRPORT_MAP[inlineToCode] as unknown as AirportRef,
          openSkiesSandbox: Boolean(intel.openSkiesSandbox),
          fifthFreedomPermits: intel.fifthFreedomPermits ?? [],
        })
      : null;

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0 }}>
      <div className="rb-btn-pair" style={{ flexShrink: 0 }}>
        <button
          type="button"
          className={`btn ${drawMode ? 'ok' : 'primary'}`}
          onClick={() => toggleDrawMode()}
        >
          <PenTool size={13} />
          <span>{t('drawRouteBtn')}</span>
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() =>
            setRouteBuilder({
              open: !routeBuilder.open,
              from: routeBuilder.from || hubCode,
            })
          }
        >
          <Plus size={13} />
          <span>{routeBuilder.open ? t('close') : t('openNewRoute')}</span>
        </button>
      </div>

      <div className="bulk-bar">
        <button type="button" className="btn xs primary" onClick={() => openModal('scanner')}>
          <Target size={12} />
          <span>{t('oppScannerBtn')}</span>
        </button>
        {routes.length > 0 && (
          <button type="button" className="btn xs ghost" onClick={() => autoOptimizeFares()}>
            <TrendingUp size={12} />
            <span>{t('bulkOptFaresBtn')}</span>
          </button>
        )}
        <div className="seg-switch compact ml-auto" role="group" aria-label="View density">
          <button
            type="button"
            className={viewMode === 'cards' ? 'active' : ''}
            onClick={() => setViewMode('cards')}
            title="Cards view"
          >
            <LayoutGrid size={12} />
            <span>Cards</span>
          </button>
          <button
            type="button"
            className={viewMode === 'grid' ? 'active' : ''}
            onClick={() => setViewMode('grid')}
            title="Compact grid view"
          >
            <List size={12} />
            <span>Grid</span>
          </button>
        </div>
      </div>

      {routeBuilder.open && (
        <form className="card builder-card" onSubmit={handleOpenInlineRoute}>
          <div className="card-title">{t('openNewRoute')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6 }}>
            <input
              type="text"
              value={routeBuilder.from || hubCode}
              onChange={(e) => setRouteBuilder({ from: e.target.value.toUpperCase() })}
              placeholder="From (IST)"
              maxLength={4}
              className="mono"
            />
            <input
              type="text"
              value={routeBuilder.to}
              onChange={(e) => setRouteBuilder({ to: e.target.value.toUpperCase() })}
              placeholder="To (LHR)"
              maxLength={4}
              className="mono"
            />
            <button type="submit" className="btn ok xs">
              Open
            </button>
          </div>
          {inlineHsr && (
            <div className="warn-strip small">
              <TrainFront size={12} />
              <span>
                HSR Competition: {inlineHsr.railMinutes}m rail (${inlineHsr.railFareUsd}) · {inlineHsr.railFreqPerDay}×/day
              </span>
            </div>
          )}
          {inlineAirFreedom && inlineAirFreedom.requiresPermit && !inlineAirFreedom.allowed && (
            <div className="warn-strip small" style={{ justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldAlert size={12} />
                <span>
                  5th-Freedom Permit required ({fmtCompactMoney(inlineAirFreedom.permitFeeUsd)})
                </span>
              </span>
              <button
                type="button"
                className="btn xs primary"
                onClick={() => requestFifthFreedom(inlineFromCode, inlineToCode)}
              >
                Acquire
              </button>
            </div>
          )}
          {inlineAirFreedom && !inlineAirFreedom.requiresPermit && inlineAirFreedom.freedom === 'cabotage' && (
            <div className="warn-strip small">
              <ShieldAlert size={12} />
              <span>Foreign domestic cabotage blocked (create a local subsidiary AOC).</span>
            </div>
          )}
          <label className="toggle-row small muted">
            <input
              type="checkbox"
              checked={autoOpenPlanner}
              onChange={(e) => updateMapState({ autoOpenPlanner: e.target.checked })}
            />
            <span>{t('autoOpenPlanner')}</span>
          </label>
        </form>
      )}

      {/* Sticky search, filter chips & sort controls */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          flexShrink: 0,
          background: 'var(--bg-panel)',
          paddingBottom: 3,
          borderBottom: '1px solid var(--border)',
        }}
      >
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
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search IST, London, LHR..."
              style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5 }}
            />
          </div>
          <span className="small muted mono" style={{ whiteSpace: 'nowrap' }}>
            {sortedRows.length}/{routes.length}
          </span>
        </div>

        <div className="chip-row" style={{ flexWrap: 'wrap' }}>
          {FILTER_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip-btn${filter === f.id ? ' active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {lang === 'tr' ? f.trLabel : f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <span className="small muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <ArrowUpDown size={11} />
          </span>
          {SORT_PRESETS.map((sp) => {
            const active = activeSortId === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                className={`chip-btn${active ? ' active' : ''}`}
                style={{ padding: '2px 6px', fontSize: 10 }}
                onClick={() => handleSortPreset(sp.id, sp.desc)}
              >
                {lang === 'tr' ? sp.trLabel : sp.label} {active ? (activeSortDesc ? '↓' : '↑') : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Virtualized list / compact grid */}
      {routes.length === 0 ? (
        <div className="empty-state">{t('noRoutes')}</div>
      ) : sortedRows.length === 0 ? (
        <div className="empty-state small">No routes match the current filter.</div>
      ) : viewMode === 'grid' ? (
        <div ref={scrollRef} className="virtual-list-wrap" style={{ border: '1px solid var(--border)', borderRadius: 4, background: 'var(--bg-card)' }}>
          <div style={{ position: 'sticky', top: 0, zIndex: 2 }}>
            {table.getHeaderGroups().map((hg) => (
              <div
                key={hg.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.5fr 0.85fr 0.55fr 0.78fr 62px',
                  alignItems: 'center',
                  height: 26,
                  padding: '0 6px',
                  background: 'var(--bg-subtle)',
                  borderBottom: '1px solid var(--border)',
                  fontSize: 9.6,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  letterSpacing: '0.3px',
                }}
              >
                {hg.headers.map((header) => (
                  <button
                    key={header.id}
                    type="button"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'inherit',
                      font: 'inherit',
                      textAlign: header.id === 'pairLabel' ? 'left' : 'right',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </button>
                ))}
                <span style={{ textAlign: 'right' }}>Act</span>
              </div>
            ))}
          </div>
          <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {virtualItems.map((vi) => {
              const row = sortedRows[vi.index];
              const d = row.original;
              const isSelected = selectedRouteId === d.id;
              return (
                <div
                  key={row.id}
                  data-index={vi.index}
                  ref={rowVirtualizer.measureElement}
                  onClick={() => {
                    selectRoute(d.id);
                    requestMapFocus({ routeId: d.id, code: d.route.from });
                  }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: 28,
                    transform: `translateY(${vi.start}px)`,
                    display: 'grid',
                    gridTemplateColumns: '1.5fr 0.85fr 0.55fr 0.78fr 62px',
                    alignItems: 'center',
                    padding: '0 6px',
                    fontSize: 10.8,
                    borderBottom: '1px solid var(--border)',
                    background: isSelected ? 'var(--accent-soft)' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <div
                      key={cell.id}
                      style={{
                        textAlign: cell.column.id === 'pairLabel' ? 'left' : 'right',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </div>
                  ))}
                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="icon-btn xs"
                      style={{ width: 20, height: 20 }}
                      onClick={() => openModal('fare', { routeId: d.id })}
                      title={t('pricing')}
                    >
                      $
                    </button>
                    <button
                      type="button"
                      className="icon-btn xs"
                      style={{ width: 20, height: 20 }}
                      onClick={() => openModal('routeAnalysis', { routeId: d.id })}
                      title={t('profitAnalysisBtn')}
                    >
                      <BarChart2 size={10} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn xs"
                      style={{ width: 20, height: 20, color: 'var(--red)' }}
                      onClick={() => closeRoute(d.id)}
                      title={t('closeRoute')}
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div ref={scrollRef} className="virtual-list-wrap">
          <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {virtualItems.map((vi) => {
              const row = sortedRows[vi.index];
              const d = row.original;
              const isSelected = selectedRouteId === d.id;
              const lfCls = d.lf >= 75 ? 'good' : d.lf >= 50 ? 'mid' : 'low';
              return (
                <div
                  key={row.id}
                  data-index={vi.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${vi.start}px)`,
                    paddingBottom: 7,
                  }}
                >
                  <div
                    className={`card route-card${isSelected ? ' selected' : ''}`}
                    onClick={() => {
                      selectRoute(d.id);
                      requestMapFocus({ routeId: d.id, code: d.route.from });
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="card-head">
                      <div>
                        <div className="route-title">
                          <span className="mono">{d.route.from}</span>
                          <span className="arrow">↔</span>
                          <span className="mono">{d.route.to}</span>
                          {d.isCargoOnly && <span className="tag cargo">{t('cargoOnlyRoute')}</span>}
                          {d.hasPriceWar && <span className="tag low">{t('priceWarBadge')}</span>}
                          {d.hsrMinutes !== null && (
                            <span className="tag amber" title={`High-Speed Rail: ${d.hsrMinutes} min`}>
                              <TrainFront size={9} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 2 }} />
                              HSR {Math.floor(d.hsrMinutes / 60)}h{String(d.hsrMinutes % 60).padStart(2, '0')}m
                            </span>
                          )}
                          <span className={`tag mono${d.maxSlotLevel === 3 ? ' blue' : ''}`}>
                            Slot L{d.maxSlotLevel}
                          </span>
                        </div>
                        <div className="sub">
                          {d.fromCity} – {d.toCity} · {fmtDist(d.distKm)} · BE {d.be}% · OTP {d.otp}%
                        </div>
                      </div>
                      <div className="right-col">
                        <div className={`profit-badge mono ${d.profit >= 0 ? 'pos' : 'neg'}`}>
                          {fmtCompactMoney(d.profit)}
                          <small>{t('perDayShort')}</small>
                        </div>
                        <div className="sub">
                          {d.freq} {t('freqPerDay')}
                        </div>
                      </div>
                    </div>

                    {d.freq === 0 ? (
                      <div className="warn-strip">{t('unassignedWarn')}</div>
                    ) : d.isCargoOnly ? (
                      <>
                        <div className="lf-row">
                          <span>
                            {t('cargoPayloadLbl')}:{' '}
                            <b className="mono">
                              {d.cargoTon} / {d.cargoCap}t ({d.lf}%)
                            </b>
                          </span>
                          <span className="tag cargo">{t('freighterBadge')}</span>
                        </div>
                        <div className="bar-track">
                          <div className={`bar-fill ${lfCls}`} style={{ width: `${Math.min(100, d.lf)}%` }} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="lf-row">
                          <span>
                            {t('loadFactor')}: <b className="mono">{d.lf}%</b>
                          </span>
                          <span className="pax-pills">
                            <span className="tag blue">
                              {t('segBiz')} {d.bizPax}
                            </span>
                            <span className="tag amber">
                              {t('segTour')} {d.tourPax}
                            </span>
                            {d.connectPax > 0 && (
                              <span className="tag green">
                                {t('segTrans')} {d.connectPax}
                              </span>
                            )}
                            {d.cargoTon > 10 && (
                              <span className="tag cargo">
                                {t('mixedCargoBadge')} {d.cargoTon}t
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="bar-track">
                          <div className={`bar-fill ${lfCls}`} style={{ width: `${Math.min(100, d.lf)}%` }} />
                        </div>
                      </>
                    )}

                    {/* Phase 2: Booking-Curve RM Policy & Overbooking controls */}
                    {!d.isCargoOnly && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                          flexWrap: 'wrap',
                          paddingTop: 2,
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="seg-switch compact" role="group" aria-label="RM Policy">
                          {RM_POLICIES.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              className={d.rmPolicy === p.id ? 'active' : ''}
                              onClick={() => setRmPolicy(d.id, p.id, d.overbookingPct)}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                        <div className="row-gap" style={{ fontSize: 10 }}>
                          <span className="muted">OB:</span>
                          {OVERBOOKING_OPTIONS.map((ob) => (
                            <button
                              key={ob}
                              type="button"
                              className={`chip-btn${d.overbookingPct === ob ? ' active' : ''}`}
                              style={{ padding: '1px 5px', fontSize: 9.8 }}
                              onClick={() => setRmPolicy(d.id, d.rmPolicy, ob)}
                            >
                              {ob}%
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="card-foot" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="btn xs ghost"
                        onClick={() => openModal('fare', { routeId: d.id })}
                      >
                        {t('pricing')}
                      </button>
                      <button
                        type="button"
                        className="btn xs ghost"
                        onClick={() => openModal('routeAnalysis', { routeId: d.id })}
                      >
                        <BarChart2 size={11} />
                        <span>{t('profitAnalysisBtn')}</span>
                      </button>
                      <button
                        type="button"
                        className="btn xs ok"
                        onClick={() => handleQuickAssign(d.route)}
                      >
                        {t('assignFromRoute')}
                      </button>
                      <button
                        type="button"
                        className="btn xs danger-ghost ml-auto"
                        onClick={() => closeRoute(d.id)}
                        title={t('closeRoute')}
                        aria-label={t('closeRoute')}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
