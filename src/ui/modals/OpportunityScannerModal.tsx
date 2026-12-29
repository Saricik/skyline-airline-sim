import { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Compass, MapPin, Plus, RefreshCw, Search, Target, X } from 'lucide-react';
import { AIRCRAFT_TYPES, AIRPORT_MAP } from '../../data';
import { fmtCompactMoney, fmtDist, fmtNum } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import type { OpportunityRow, OpportunityScope } from '../../worker/protocol';

export interface OpportunityScannerModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

type DistanceFilter = 'all' | 'short' | 'medium' | 'long';
type SortMode = 'expected' | 'demand' | 'dist' | 'rivals';

export function OpportunityScannerModal({ payload, onClose }: OpportunityScannerModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const opportunities = useSimStore((s) => s.opportunities);
  const scanOpportunities = useSimStore((s) => s.scanOpportunities);
  const openRoute = useSimStore((s) => s.openRoute);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const toast = useSimStore((s) => s.toast);

  const initScope: OpportunityScope =
    payload?.scope === 'all' || payload?.scope === 'cargo' ? payload.scope : 'hub';

  const [scope, setScope] = useState<OpportunityScope>(initScope);
  const [distFilter, setDistFilter] = useState<DistanceFilter>('all');
  const [aircraftFilter, setAircraftFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortMode>('expected');

  const scrollParentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scanOpportunities(scope, 60);
  }, [scope, scanOpportunities]);

  const rawRows: OpportunityRow[] = useMemo(() => {
    if (!opportunities || opportunities.scope !== scope) return [];
    return opportunities.rows;
  }, [opportunities, scope]);

  const openedPairs = useMemo(() => {
    const s = new Set<string>();
    for (const r of gameState?.routes ?? []) {
      s.add(r.from < r.to ? `${r.from}_${r.to}` : `${r.to}_${r.from}`);
    }
    return s;
  }, [gameState?.routes]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selAc = aircraftFilter !== 'all' ? AIRCRAFT_TYPES.find((a) => a.id === aircraftFilter) : null;

    const out = rawRows.filter((o) => {
      const pk = o.from < o.to ? `${o.from}_${o.to}` : `${o.to}_${o.from}`;
      if (openedPairs.has(pk)) return false;

      if (distFilter === 'short' && o.distKm >= 1500) return false;
      if (distFilter === 'medium' && (o.distKm < 1500 || o.distKm > 4500)) return false;
      if (distFilter === 'long' && o.distKm <= 4500) return false;

      if (selAc) {
        if (o.distKm > selAc.rangeKm) return false;
        const apA = AIRPORT_MAP[o.from];
        const apB = AIRPORT_MAP[o.to];
        if (apA && apA.runwayM < selAc.minRunwayM) return false;
        if (apB && apB.runwayM < selAc.minRunwayM) return false;
        if (Boolean(selAc.isFreighter) !== o.isCargo) return false;
      }

      if (q) {
        const hay = `${o.from} ${o.to} ${o.fromCity} ${o.toCity} ${o.bestTypeName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    out.sort((a, b) => {
      if (sortBy === 'demand') return b.demand - a.demand;
      if (sortBy === 'dist') return b.distKm - a.distKm;
      if (sortBy === 'rivals') return a.rivalsCount - b.rivalsCount || b.expected - a.expected;
      return b.expected - a.expected;
    });

    return out;
  }, [rawRows, openedPairs, distFilter, aircraftFilter, search, sortBy]);

  const rowVirtualizer = useVirtualizer({
    count: filteredRows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 48,
    overscan: 8,
  });

  const handleOpenRoute = (o: OpportunityRow) => {
    openRoute(o.from, o.to);
    toast(t('routeCreated', { from: o.from, to: o.to }), 'ok');
  };

  const handleInspectOnMap = (o: OpportunityRow) => {
    requestMapFocus({ code: o.to, zoom: 3.2 });
    onClose();
  };

  const loading = !!opportunities?.loading && opportunities?.scope === scope;

  return (
    <div className="modal-card opp-modal">
      <div className="modal-head">
        <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Target size={16} />
          <span>{t('oppScannerTitle')}</span>
          <span className="tag blue mono">{filteredRows.length}</span>
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>

      <p className="muted small">{t('oppScannerDesc')}</p>

      {/* Hub / Scope chips + refresh */}
      <div className="chip-row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="row-gap" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`chip-btn${scope === 'hub' ? ' active' : ''}`}
            onClick={() => setScope('hub')}
          >
            {t('oppFilterHub')}
          </button>
          <button
            type="button"
            className={`chip-btn${scope === 'all' ? ' active' : ''}`}
            onClick={() => setScope('all')}
          >
            {t('oppFilterAll')}
          </button>
          <button
            type="button"
            className={`chip-btn${scope === 'cargo' ? ' active' : ''}`}
            onClick={() => setScope('cargo')}
          >
            {t('oppFilterCargo')}
          </button>
        </div>
        <button
          type="button"
          className="btn xs ghost"
          onClick={() => scanOpportunities(scope, 60)}
          disabled={loading}
        >
          <RefreshCw size={12} />
          {lang === 'tr' ? 'Yenile' : 'Rescan'}
        </button>
      </div>

      {/* Distance, Aircraft, Search & Sort filters */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(140px, 1.3fr) minmax(130px, 1fr) minmax(110px, 0.8fr)',
          gap: 6,
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative' }}>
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'tr' ? 'IATA / şehir ara...' : 'Search IATA / city...'}
            style={{ paddingLeft: 26 }}
          />
        </div>
        <select
          value={aircraftFilter}
          onChange={(e) => setAircraftFilter(e.target.value)}
          aria-label="Filter by aircraft"
        >
          <option value="all">
            {lang === 'tr' ? 'Tüm Uçaklar' : 'All Aircraft'}
          </option>
          {AIRCRAFT_TYPES.map((tp) => (
            <option key={tp.id} value={tp.id}>
              {tp.name} ({fmtNum(tp.rangeKm)} km)
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortMode)}
          aria-label="Sort opportunities"
        >
          <option value="expected">{lang === 'tr' ? 'Beklenen Kâr' : 'Best Profit'}</option>
          <option value="demand">{lang === 'tr' ? 'Talep' : 'Demand'}</option>
          <option value="rivals">{lang === 'tr' ? 'En Az Rakip' : 'Fewest Rivals'}</option>
          <option value="dist">{lang === 'tr' ? 'Mesafe' : 'Distance'}</option>
        </select>
      </div>

      {/* Distance chips */}
      <div className="chip-row">
        {(
          [
            { id: 'all', label: lang === 'tr' ? 'Tüm Mesafeler' : 'All Distances' },
            { id: 'short', label: `${t('tplShortS')} (<1.5K)` },
            { id: 'medium', label: `${t('tplMediumS')} (1.5–4.5K)` },
            { id: 'long', label: `${t('tplLongS')} (>4.5K)` },
          ] as Array<{ id: DistanceFilter; label: string }>
        ).map((d) => (
          <button
            key={d.id}
            type="button"
            className={`chip-btn${distFilter === d.id ? ' active' : ''}`}
            onClick={() => setDistFilter(d.id)}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* Virtualized Header + Scrollable List */}
      <div
        className="wk-table-wrap"
        style={{ display: 'flex', flexDirection: 'column', maxHeight: 380, overflow: 'hidden' }}
      >
        <div
          className="mono"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr 0.72fr 0.75fr 0.55fr 0.72fr 1.05fr 0.78fr 112px',
            gap: 6,
            padding: '6px 10px',
            fontSize: 9.8,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.35px',
            color: 'var(--text-muted)',
            background: 'var(--bg-subtle)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <span>{t('fidsColRoute')}</span>
          <span>{t('distance')}</span>
          <span>{scope === 'cargo' ? t('cargoDemandLbl') : t('estDemand')}</span>
          <span>{t('rivalsOnRoute')}</span>
          <span>{t('routeLaunchFee')}</span>
          <span>{t('oppBestPlane')}</span>
          <span style={{ textAlign: 'right' }}>{t('expected')}</span>
          <span />
        </div>

        <div
          ref={scrollParentRef}
          style={{ overflowY: 'auto', maxHeight: 340, minHeight: 160, position: 'relative' }}
        >
          {loading && filteredRows.length === 0 ? (
            <div className="muted small" style={{ textAlign: 'center', padding: 28 }}>
              <Compass size={18} style={{ marginBottom: 6, opacity: 0.7 }} />
              <div>{lang === 'tr' ? 'Fırsat rotaları taranıyor…' : 'Scanning global route opportunities…'}</div>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="muted small" style={{ textAlign: 'center', padding: 28 }}>
              {t('oppNoMatches')}
            </div>
          ) : (
            <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
              {rowVirtualizer.getVirtualItems().map((vi) => {
                const o = filteredRows[vi.index];
                const demStr = o.isCargo ? `${(o.cargoDemandTon || 0).toFixed(1)}t` : fmtNum(o.demand || 0);
                return (
                  <div
                    key={`${o.from}_${o.to}`}
                    className="opp-row"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${vi.size}px`,
                      transform: `translateY(${vi.start}px)`,
                      display: 'grid',
                      gridTemplateColumns: '1.5fr 0.72fr 0.75fr 0.55fr 0.72fr 1.05fr 0.78fr 112px',
                      gap: 6,
                      alignItems: 'center',
                      padding: '0 10px',
                      borderBottom: '1px solid var(--border)',
                      fontSize: 11.2,
                    }}
                  >
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div className="mono" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {o.from} ↔ {o.to}
                      </div>
                      <div className="sub" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {o.fromCity} – {o.toCity}
                      </div>
                    </div>
                    <span className="mono">{fmtDist(o.distKm, lang)}</span>
                    <span className="mono">
                      {demStr}
                      {o.isCargo && (
                        <>
                          {' '}
                          <span className="tag cargo">{t('catCargo')}</span>
                        </>
                      )}
                    </span>
                    <span className="mono">
                      <span className={`tag ${o.rivalsCount === 0 ? 'green' : o.rivalsCount >= 3 ? 'amber' : ''}`}>
                        {o.rivalsCount}
                      </span>
                    </span>
                    <span className="mono">{fmtCompactMoney(o.launchCost || 0)}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {(o.bestTypeName || '').replace('Airbus ', '').replace('Boeing ', '')}
                    </span>
                    <span
                      className={`mono ${o.expected >= 0 ? 'pos' : 'neg'}`}
                      style={{ textAlign: 'right', fontWeight: 700 }}
                    >
                      {o.expected >= 0 ? '+' : ''}
                      {fmtCompactMoney(o.expected)}
                    </span>
                    <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="icon-btn xs"
                        title={lang === 'tr' ? 'Haritada Göster' : 'Focus on Map'}
                        onClick={() => handleInspectOnMap(o)}
                      >
                        <MapPin size={12} />
                      </button>
                      <button type="button" className="btn xs ok" onClick={() => handleOpenRoute(o)}>
                        <Plus size={11} />
                        {t('oppOpenBtn')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="modal-foot">
        <button type="button" className="btn primary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </div>
  );
}

export default OpportunityScannerModal;
