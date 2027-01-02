import React, { useMemo, useRef, useState } from 'react';
import { Award, CalendarDays, Clock, GitCompareArrows, Info, Mountain, Plane, RefreshCw, Search, X } from 'lucide-react';
import {
  AIRCRAFT_MAP,
  AIRCRAFT_TYPES,
  AIRPORT_MAP,
  GAME_CONSTANTS,
  getCompatibleEngines,
  isAircraftInProduction,
  type AircraftType,
} from '../../data';
import { formatFamilyName } from '../../data/search';
import { renderProfile } from '../../art/aircraftArt';
import {
  DRY_LEASE_DISCOUNTS,
  DRY_LEASE_TERMS,
  computeDryLeaseMonthly,
  computeLeaseBuyoutQuote,
} from '../../sim/accounting';
import { getAircraftNoiseClass, type AircraftNoiseClass } from '../../sim/curfew';
import { computeOemStanding, computeTakeoffPerformance } from '../../sim/performance';
import type { AircraftTypeRef, AirportRef, DryLeaseTermMonths, EngineSpecRef } from '../../sim/types';
import { fmtCompactMoney, fmtNum } from '../../i18n/i18n';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useSimStore, useT } from '../../store/useSimStore';

type MarketTab = 'lease' | 'wet' | 'used' | 'new';
type MarketCat = 'all' | 'regional' | 'narrow' | 'wide' | 'cargo' | 'stol' | 'classic';
type MarketMfr = 'all' | 'Airbus' | 'Boeing' | 'Embraer' | 'ATR' | 'other';

function noiseBadgeMeta(cls: AircraftNoiseClass, isTr: boolean): { label: string; tag: string } {
  if (cls === 'quiet_nextgen') return { label: isTr ? 'Sessiz' : 'Quiet', tag: 'green' };
  if (cls === 'noisy_classic') return { label: isTr ? 'Gürültülü' : 'Noisy', tag: 'low' };
  return { label: isTr ? 'Standart' : 'Standard', tag: 'blue' };
}

function estimateLeadDays(tp: AircraftType, bonusPct = 0): [number, number] {
  const raw: [number, number] =
    tp.category === 'regional'
      ? [GAME_CONSTANTS.OEM_DELIVERY_DAYS_REGIONAL[0], GAME_CONSTANTS.OEM_DELIVERY_DAYS_REGIONAL[1]]
      : tp.category === 'wide'
        ? [GAME_CONSTANTS.OEM_DELIVERY_DAYS_WIDE[0], GAME_CONSTANTS.OEM_DELIVERY_DAYS_WIDE[1]]
        : [GAME_CONSTANTS.OEM_DELIVERY_DAYS_NARROW[0], GAME_CONSTANTS.OEM_DELIVERY_DAYS_NARROW[1]];
  const factor = Math.max(0.7, 1 - bonusPct / 100);
  return [Math.round(raw[0] * factor), Math.round(raw[1] * factor)];
}

const MemoMarketProfile: React.FC<{
  typeId: string;
  theme: 'light' | 'dark';
}> = React.memo(({ typeId, theme }) => {
  const svg = useMemo(() => renderProfile(typeId, null, { height: 46, theme }), [typeId, theme]);
  return <div className="ac-profile-thumb" dangerouslySetInnerHTML={{ __html: svg }} />;
});
MemoMarketProfile.displayName = 'MemoMarketProfile';

/**
 * Virtualized 209-Aircraft Market Drawer:
 * - Human-readable aircraft family names via `formatFamilyName`
 * - "New OEM" defaults to currently in-production aircraft for simulated year (with "Show Discontinued" toggle)
 * - STOL (<1200m), classic, freighter, family filters
 * - EIS production window badges & OEM Relationship Standing volume-discount banner
 * - Selectable Dry Lease Terms (6 / 12 / 24 / 48 mo) + Lease Buyout & Renewal actions
 * - Takeoff Runway / Hot-and-High Point-of-Decision badges for selected/hub airport
 * - Side-by-side comparison tray for up to 3 pinned aircraft models
 */
export const MarketDrawer: React.FC = () => {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const isTr = lang === 'tr';
  const gameState = useSimStore((s) => s.gameState);
  const theme = useSimStore((s) => s.theme);
  const selectedAirportCode = useSimStore((s) => s.selectedAirportCode);
  const buyAircraft = useSimStore((s) => s.buyAircraft);
  const leaseAircraft = useSimStore((s) => s.leaseAircraft);
  const wetLeaseAircraft = useSimStore((s) => s.wetLeaseAircraft);
  const buyUsed = useSimStore((s) => s.buyUsed);
  const buyoutLease = useSimStore((s) => s.buyoutLease);
  const renewLease = useSimStore((s) => s.renewLease);
  const updateMapState = useSimStore((s) => s.updateMapState);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const toast = useSimStore((s) => s.toast);

  const [marketTab, setMarketTab] = useState<MarketTab>('lease');
  const [cat, setCat] = useState<MarketCat>('all');
  const [mfr, setMfr] = useState<MarketMfr>('all');
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showDiscontinued, setShowDiscontinued] = useState(false);
  const [leaseTerm, setLeaseTerm] = useState<DryLeaseTermMonths>(24);
  const [engineChoice, setEngineChoice] = useState<Record<string, string>>({});
  const [qtyChoice, setQtyChoice] = useState<Record<string, number>>({});
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toggleCompare = (typeId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(typeId)) return prev.filter((id) => id !== typeId);
      if (prev.length >= 3) {
        toast(
          isTr
            ? 'En fazla 3 uçak modeli karşılaştırılabilir.'
            : 'You can compare up to 3 aircraft models.',
          'warn',
        );
        return prev;
      }
      return [...prev, typeId];
    });
  };

  const compareModels = useMemo(
    () => compareIds.map((id) => AIRCRAFT_MAP[id]).filter((x): x is AircraftType => Boolean(x)),
    [compareIds],
  );

  const scrollRef = useRef<HTMLDivElement>(null);

  const currentYear = gameState?.clock.year ?? GAME_CONSTANTS.CURRENT_YEAR;
  const orders = gameState?.aircraftOrders ?? [];
  const usedMarket = gameState?.usedMarket ?? [];
  const refAirportCode = selectedAirportCode || gameState?.airline.hubCode || 'IST';
  const refAirport = AIRPORT_MAP[refAirportCode];

  // Collect unique families sorted by localized human-readable label
  const uniqueFamilies = useMemo(() => {
    const s = new Set<string>();
    for (const tp of AIRCRAFT_TYPES) s.add(tp.familyId);
    return Array.from(s)
      .map((id) => ({ id, label: formatFamilyName(id, lang) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [lang]);

  // OEM Relationship Standing for active manufacturer filter (or top fleet OEM)
  const activeOem = mfr === 'Airbus' || mfr === 'Boeing' || mfr === 'Embraer' || mfr === 'ATR' ? mfr : 'Airbus';
  const oemStanding = useMemo(() => {
    if (!gameState) return null;
    return computeOemStanding(
      gameState,
      activeOem,
      AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
    );
  }, [gameState, activeOem]);

  // Active leased aircraft for buyout / renewal section
  const leasedFleet = useMemo(() => {
    if (!gameState) return [];
    return (gameState.fleet || []).filter((a) => a.ownership === 'lease');
  }, [gameState]);

  const filteredTypes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AIRCRAFT_TYPES.filter((tp) => {
      if (cat === 'stol' && tp.minRunwayM >= 1200) return false;
      else if (cat === 'classic' && isAircraftInProduction(tp, currentYear)) return false;
      else if (cat !== 'all' && cat !== 'stol' && cat !== 'classic' && tp.category !== cat) return false;
      if (mfr === 'other' && (tp.manufacturer === 'Airbus' || tp.manufacturer === 'Boeing' || tp.manufacturer === 'Embraer' || tp.manufacturer === 'ATR')) return false;
      else if (mfr !== 'all' && mfr !== 'other' && tp.manufacturer !== mfr) return false;
      if (familyFilter !== 'all' && tp.familyId !== familyFilter) return false;
      // Default to in-production aircraft in New OEM tab unless user opts in or picked Classic
      if (marketTab === 'new' && !showDiscontinued && cat !== 'classic' && !isAircraftInProduction(tp, currentYear)) {
        return false;
      }
      if (q) {
        const famLabel = formatFamilyName(tp.familyId, lang);
        const hay = `${tp.name} ${tp.manufacturer} ${tp.id} ${tp.familyId} ${famLabel} ${tp.ccqGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cat, mfr, familyFilter, query, marketTab, showDiscontinued, currentYear, lang]);

  const filteredUsed = useMemo(() => {
    const q = query.trim().toLowerCase();
    return usedMarket.filter((u) => {
      const tp = AIRCRAFT_MAP[u.typeId];
      if (!tp) return false;
      if (cat === 'stol' && tp.minRunwayM >= 1200) return false;
      else if (cat !== 'all' && cat !== 'stol' && cat !== 'classic' && tp.category !== cat) return false;
      if (mfr === 'other' && (tp.manufacturer === 'Airbus' || tp.manufacturer === 'Boeing' || tp.manufacturer === 'Embraer' || tp.manufacturer === 'ATR')) return false;
      else if (mfr !== 'all' && mfr !== 'other' && tp.manufacturer !== mfr) return false;
      if (familyFilter !== 'all' && tp.familyId !== familyFilter) return false;
      if (q) {
        const famLabel = formatFamilyName(tp.familyId, lang);
        const hay = `${tp.name} ${tp.manufacturer} ${tp.id} ${famLabel} ${u.fromBankrupt ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [usedMarket, cat, mfr, familyFilter, query, lang]);

  const itemCount = marketTab === 'used' ? filteredUsed.length : filteredTypes.length;

  const virtualizer = useVirtualizer({
    count: itemCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (marketTab === 'used' ? 148 : 254),
    overscan: 5,
  });

  const handlePreviewRange = (tp: AircraftType) => {
    const code = selectedAirportCode || gameState?.airline.hubCode;
    if (!code || !AIRPORT_MAP[code]) return;
    updateMapState({
      layers: {
        ...(useSimStore.getState().mapState.layers),
        range: true,
      },
    });
    requestMapFocus({ code, zoom: tp.rangeKm > 9000 ? 1.5 : 2.5 });
  };

  const virtualItems = virtualizer.getVirtualItems();
  const moUnit = isTr ? ' ay' : 'm';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0 }}>
      <div className="seg-switch full" style={{ flexShrink: 0 }}>
        {(['lease', 'wet', 'used', 'new'] as const).map((k) => (
          <button
            key={k}
            type="button"
            className={marketTab === k ? 'active' : ''}
            onClick={() => setMarketTab(k)}
          >
            {t(k === 'lease' ? 'tabLease' : k === 'wet' ? 'tabWet' : k === 'used' ? 'tabUsed' : 'tabNew')}
          </button>
        ))}
      </div>

      {/* OEM Relationship Standing Banner (New tab) */}
      {marketTab === 'new' && oemStanding && (
        <div
          className="info-strip small"
          style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Award size={13} />
            <span>
              {isTr ? (
                <>
                  <b>{activeOem}</b> İlişki: <b>%{oemStanding.volumeDiscountPct}</b> hacim ind. ·{' '}
                  <b>−{oemStanding.priorityLeadDaysBonus}g</b> teslim
                </>
              ) : (
                <>
                  <b>{activeOem}</b> Standing: <b>{oemStanding.volumeDiscountPct}%</b> vol. disc ·{' '}
                  <b>−{oemStanding.priorityLeadDaysBonus}d</b> lead time
                </>
              )}
            </span>
          </span>
          <span className="tag blue mono">
            {isTr ? `${oemStanding.fleetCount} filoda` : `${oemStanding.fleetCount} in fleet`}
          </span>
        </div>
      )}

      {/* Dry Lease Term selector + Active lease renewals/buyouts */}
      {marketTab === 'lease' && (
        <div className="card" style={{ padding: '6px 8px', gap: 5, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
            <span className="small muted" style={{ fontWeight: 700 }}>
              {isTr ? 'Kuru Kiralama Süresi' : 'Dry Lease Term'}
            </span>
            <div className="seg-switch compact" style={{ flexWrap: 'wrap' }}>
              {DRY_LEASE_TERMS.map((tm) => (
                <button
                  key={tm}
                  type="button"
                  className={leaseTerm === tm ? 'active' : ''}
                  onClick={() => setLeaseTerm(tm)}
                >
                  {tm}{moUnit} {DRY_LEASE_DISCOUNTS[tm] > 0 ? `(−${Math.round(DRY_LEASE_DISCOUNTS[tm] * 100)}%)` : ''}
                </button>
              ))}
            </div>
          </div>
          {leasedFleet.length > 0 && (
            <div style={{ maxHeight: 74, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
              {leasedFleet.slice(0, 6).map((ac) => {
                const tp = AIRCRAFT_MAP[ac.typeId];
                const quote = computeLeaseBuyoutQuote(ac, tp as unknown as AircraftTypeRef);
                return (
                  <div key={ac.id} className="ops-subrow mono">
                    <span>
                      <b>{ac.reg}</b> · {ac.leaseDaysLeft ?? 360} {isTr ? 'gün kaldı' : 'd left'}
                    </span>
                    <span className="asg-btns">
                      <button
                        type="button"
                        className="btn xs ghost"
                        style={{ padding: '1px 5px', fontSize: 9.5 }}
                        onClick={() => renewLease(ac.id, leaseTerm)}
                      >
                        <RefreshCw size={9} /> +{leaseTerm}{moUnit}
                      </button>
                      <button
                        type="button"
                        className="btn xs primary"
                        style={{ padding: '1px 5px', fontSize: 9.5 }}
                        onClick={() => buyoutLease(ac.id)}
                        title={
                          isTr
                            ? `Satın alma bedeli: ${fmtCompactMoney(quote.buyoutPrice)}`
                            : `Buyout for ${fmtCompactMoney(quote.buyoutPrice)}`
                        }
                      >
                        {isTr ? 'Satın Al' : 'Buy'} {fmtCompactMoney(quote.buyoutPrice)}
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Pending OEM orderbook */}
      {(orders.length > 0 || marketTab === 'new') && (
        <div className="orderbook-card" style={{ maxHeight: 100, overflowY: 'auto' }}>
          <div className="card-title">
            {t('orderBookTitle')}
            {orders.length > 0 ? ` (${orders.length})` : ''}
          </div>
          {orders.length === 0 ? (
            <div className="muted small">{t('orderPendingEmpty')}</div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="order-row">
                <div>
                  <b className="mono">
                    {o.qty}× {o.typeName}
                  </b>{' '}
                  <span className="tag mono">{o.engineName}</span>
                </div>
                <span className="tag blue mono">{t('deliveryEtaDays', { d: o.daysLeft })}</span>
              </div>
            ))
          )}
        </div>
      )}

      {marketTab === 'wet' && (
        <div className="info-strip small" style={{ flexShrink: 0, display: 'flex', gap: 6, alignItems: 'center' }}>
          <Info size={13} />
          <span>{t('wetHint')}</span>
        </div>
      )}

      {/* Filters & search */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 }}>
        <div className="chip-row" style={{ flexWrap: 'wrap' }}>
          {([
            { id: 'all', label: t('catAll') },
            { id: 'stol', label: 'STOL <1.2km' },
            { id: 'regional', label: t('catRegional') },
            { id: 'narrow', label: t('catNarrow') },
            { id: 'wide', label: t('catWide') },
            { id: 'cargo', label: t('catCargo') },
            { id: 'classic', label: isTr ? 'Klasik' : 'Classic' },
          ] as const).map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip-btn${cat === c.id ? ' active' : ''}`}
              onClick={() => setCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          {(['all', 'Airbus', 'Boeing', 'Embraer', 'ATR', 'other'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`chip-btn${mfr === m ? ' active' : ''}`}
              style={{ padding: '2px 6px', fontSize: 10 }}
              onClick={() => setMfr(m)}
            >
              {m === 'all' ? t('mfrAll') : m === 'other' ? t('mfrOther') : m}
            </button>
          ))}
          <select
            value={familyFilter}
            onChange={(e) => setFamilyFilter(e.target.value)}
            style={{ width: 'auto', minWidth: 112, maxWidth: 170, padding: '2px 5px', fontSize: 10, marginLeft: 'auto' }}
            aria-label={isTr ? 'Uçak ailesine göre filtrele' : 'Filter by family'}
          >
            <option value="all">{isTr ? 'Tüm Aileler' : 'All Families'}</option>
            {uniqueFamilies.map((f) => (
              <option key={f.id} value={f.id}>{f.label}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 150 }}>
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
              placeholder={`${t('marketSearchPh')} (${AIRCRAFT_TYPES.length} ${isTr ? 'tip' : 'types'})`}
              style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5 }}
            />
          </div>
          {marketTab === 'new' && (
            <label className="toggle-row small muted" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>
              <input
                type="checkbox"
                checked={showDiscontinued}
                onChange={(e) => setShowDiscontinued(e.target.checked)}
              />
              <span>{isTr ? 'Üretimi Bitenleri Göster' : 'Show Discontinued'}</span>
            </label>
          )}
          <span className="muted small mono" style={{ whiteSpace: 'nowrap' }}>
            {itemCount}
          </span>
        </div>
      </div>

      {/* Side-by-side aircraft comparison table (up to 3 pinned models) */}
      {compareModels.length > 0 && (
        <div className="card" style={{ padding: '6px 7px', gap: 4, flexShrink: 0, maxWidth: '100%', overflow: 'hidden' }}>
          <div className="card-head" style={{ alignItems: 'center' }}>
            <div className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5 }}>
              <GitCompareArrows size={12} />
              <span>
                {isTr
                  ? `Uçak Karşılaştırma (${compareModels.length}/3)`
                  : `Aircraft Compare (${compareModels.length}/3)`}
              </span>
            </div>
            <button
              type="button"
              className="btn xs ghost"
              onClick={() => setCompareIds([])}
            >
              {isTr ? 'Temizle' : 'Clear'}
            </button>
          </div>
          <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
            <table
              className="wk-table mono"
              style={{ fontSize: 9.2, width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse' }}
            >
              <colgroup>
                <col style={{ width: compareModels.length === 3 ? '24%' : '28%' }} />
                {compareModels.map((cm) => (
                  <col
                    key={`col-${cm.id}`}
                    style={{
                      width: `${Math.floor((compareModels.length === 3 ? 76 : 72) / Math.max(1, compareModels.length))}%`,
                    }}
                  />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '3px 3px', fontSize: 8.6 }}>
                    {isTr ? 'Özellik' : 'Metric'}
                  </th>
                  {compareModels.map((cm) => {
                    const shortName = cm.name.replace(
                      /^(Airbus|Boeing|Embraer|Bombardier|McDonnell Douglas|De Havilland|ATR|Comac|Sukhoi|Mitsubishi)\s+/i,
                      '',
                    );
                    return (
                      <th key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', verticalAlign: 'middle' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 2,
                            minWidth: 0,
                          }}
                        >
                          <span
                            title={cm.name}
                            style={{
                              fontWeight: 800,
                              fontSize: 8.8,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              minWidth: 0,
                            }}
                          >
                            {shortName}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(cm.id)}
                            aria-label={isTr ? `${cm.name} kaldır` : `Remove ${cm.name}`}
                            title={isTr ? 'Kaldır' : 'Remove'}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              padding: 1,
                              display: 'inline-flex',
                              flexShrink: 0,
                            }}
                          >
                            <X size={10} />
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>{isTr ? 'Menzil' : 'Range'}</td>
                  {compareModels.map((cm) => (
                    <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', whiteSpace: 'nowrap' }}>
                      {fmtNum(cm.rangeKm)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>{isTr ? 'Pist (m)' : 'Rwy (m)'}</td>
                  {compareModels.map((cm) => (
                    <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', whiteSpace: 'nowrap' }}>
                      {cm.minRunwayM}m
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>{isTr ? 'Koltuk' : 'Seats'}</td>
                  {compareModels.map((cm) => (
                    <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', whiteSpace: 'nowrap' }}>
                      {cm.isFreighter ? `${cm.cargoTon}t` : cm.maxSeats}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>{isTr ? 'Yakıt/K' : 'L/seat'}</td>
                  {compareModels.map((cm) => {
                    const perUnit = cm.isFreighter
                      ? cm.fuelBurnPerKm / Math.max(1, cm.cargoTon || 1)
                      : cm.fuelBurnPerKm / Math.max(1, cm.maxSeats || 1);
                    return (
                      <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', whiteSpace: 'nowrap' }}>
                        {perUnit.toFixed(3)}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>{isTr ? 'Fiyat/Kira' : 'Buy/Lease'}</td>
                  {compareModels.map((cm) => (
                    <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', lineHeight: 1.15 }}>
                      <div>{fmtCompactMoney(cm.listPrice)}</div>
                      <div className="muted" style={{ fontSize: 8.2 }}>{fmtCompactMoney(cm.monthlyLease)}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>EIS</td>
                  {compareModels.map((cm) => (
                    <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px', whiteSpace: 'nowrap', fontSize: 8.4 }}>
                      {cm.inProductionFrom}–{cm.inProductionTo ?? (isTr ? '→' : '→')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ textAlign: 'left', padding: '3px 3px' }}>{isTr ? 'Gürültü' : 'Noise'}</td>
                  {compareModels.map((cm) => {
                    const nm = noiseBadgeMeta(getAircraftNoiseClass(cm), isTr);
                    return (
                      <td key={cm.id} style={{ textAlign: 'right', padding: '3px 3px' }}>
                        <span className={`tag ${nm.tag}`} style={{ fontSize: 8, padding: '0 3px' }}>
                          {nm.label}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Virtualized catalog list */}
      {itemCount === 0 ? (
        <div className="empty-state">{t('noMarketMatches')}</div>
      ) : (
        <div ref={scrollRef} className="virtual-list-wrap">
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {virtualItems.map((vi) => {
              if (marketTab === 'used') {
                const u = filteredUsed[vi.index];
                const tp = AIRCRAFT_MAP[u.typeId];
                if (!tp) return null;
                const eng = getCompatibleEngines(tp.id).find((e) => e.id === u.engineId);
                return (
                  <div
                    key={u.id}
                    data-index={vi.index}
                    ref={virtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${vi.start}px)`,
                      paddingBottom: 7,
                    }}
                  >
                    <div className="card market-card">
                      <div className="card-head">
                        <div>
                          <div className="route-title">
                            <span>{tp.name}</span>
                            {tp.isFreighter && <span className="tag cargo">{t('freighterBadge')}</span>}
                            {u.fromBankrupt && <span className="tag low">{u.fromBankrupt}</span>}
                          </div>
                          <div className="sub">
                            {t('age')}: {u.ageYears.toFixed(1)} {isTr ? 'yıl' : 'y'} · {Math.round(u.condition)}%
                            {eng ? ` · ${eng.name}` : ''}
                          </div>
                        </div>
                        <div className="right-col">
                          <div className="profit-badge mono">{fmtCompactMoney(u.price)}</div>
                        </div>
                      </div>
                      <MemoMarketProfile typeId={tp.id} theme={theme} />
                      <div className="card-foot" style={{ flexWrap: 'wrap', gap: 5 }}>
                        <button type="button" className="btn xs ghost" onClick={() => handlePreviewRange(tp)}>
                          {t('previewRange')}
                        </button>
                        <button
                          type="button"
                          className={`btn xs ${compareIds.includes(tp.id) ? 'primary' : 'ghost'}`}
                          onClick={() => toggleCompare(tp.id)}
                        >
                          <GitCompareArrows size={11} />
                          <span>{compareIds.includes(tp.id) ? (isTr ? '✓ Karşılaştır' : '✓ Pinned') : (isTr ? '+ Karşılaştır' : '+ Compare')}</span>
                        </button>
                        <button type="button" className="btn xs ok ml-auto" onClick={() => buyUsed(u.id)}>
                          {t('buyNow')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const tp = filteredTypes[vi.index];
              const inProd = isAircraftInProduction(tp, currentYear);
              const compatEngines = getCompatibleEngines(tp.id);
              const selEngId = engineChoice[tp.id] || compatEngines[0]?.id || '';
              const engObj = compatEngines.find((e) => e.id === selEngId) || compatEngines[0];
              const priceDelta = engObj?.priceDelta ?? 0;
              const fDelta = engObj ? Math.round((engObj.fuelMult - 1) * 100) : 0;
              const mDelta = engObj ? Math.round((engObj.maintMult - 1) * 100) : 0;
              const qty = qtyChoice[tp.id] || 1;
              const bulkDisc = qty >= 10 ? 0.12 : qty >= 5 ? 0.08 : qty >= 3 ? 0.04 : 0;
              const standingDisc =
                oemStanding && tp.manufacturer === activeOem
                  ? oemStanding.volumeDiscountPct / 100
                  : 0;
              const discount = Math.min(0.2, bulkDisc + standingDisc);
              const unitPrice = Math.round((tp.listPrice + priceDelta) * (1 - discount));
              const totalPrice = unitPrice * qty;
              const deposit = Math.round(totalPrice * GAME_CONSTANTS.ORDER_DEPOSIT_RATIO);
              const rawLead = estimateLeadDays(tp, 0);
              const leadBonus = oemStanding?.priorityLeadDaysBonus ?? 0;
              const leadMin = Math.max(14, rawLead[0] - leadBonus);
              const leadMax = Math.max(leadMin + 7, rawLead[1] - leadBonus);
              const wetWeekly = Math.max(20000, Math.round(tp.wetLeaseWeekly + priceDelta * 0.0011));
              const dryMonthly = computeDryLeaseMonthly(
                tp.monthlyLease + priceDelta * 0.0045,
                leaseTerm,
              );

              const perf = refAirport
                ? computeTakeoffPerformance(
                    tp as unknown as AircraftTypeRef,
                    (engObj ?? null) as unknown as EngineSpecRef | null,
                    refAirport as unknown as AirportRef,
                    Math.min(tp.rangeKm * 0.45, 1800),
                  )
                : null;

              const priceLabel =
                marketTab === 'wet'
                  ? `${fmtCompactMoney(wetWeekly)}${t('perWeek')}`
                  : marketTab === 'lease'
                    ? `${fmtCompactMoney(dryMonthly)}${t('perMonth')}`
                    : fmtCompactMoney(totalPrice);

              const prodLabel =
                tp.inProductionTo === null
                  ? `${tp.inProductionFrom}–${isTr ? 'günümüz' : 'present'}`
                  : `${tp.inProductionFrom}–${tp.inProductionTo}`;

              const isPinned = compareIds.includes(tp.id);
              const noiseMeta = noiseBadgeMeta(getAircraftNoiseClass(tp), isTr);

              return (
                <div
                  key={tp.id}
                  data-index={vi.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${vi.start}px)`,
                    paddingBottom: 7,
                  }}
                >
                  <div className="card market-card">
                    <div className="card-head">
                      <div>
                        <div className="route-title">
                          <span>{tp.name}</span>
                          {tp.isFreighter ? (
                            <span className="tag cargo">{t('freighterBadge')}</span>
                          ) : (
                            <span className="tag mono">{tp.cabinLayout.layoutLabel}</span>
                          )}
                          {tp.minRunwayM < 1200 && <span className="tag green">STOL</span>}
                          <span className={`tag ${noiseMeta.tag}`} title={t('nightCurfew')}>
                            {noiseMeta.label}
                          </span>
                          {!inProd && (
                            <span className="tag low" title={`EIS ${prodLabel}`}>
                              EIS {prodLabel}
                            </span>
                          )}
                        </div>
                        <div className="sub">
                          {tp.manufacturer} · {t('minRunway')}: {tp.minRunwayM}m ·{' '}
                          <span className="mono">{prodLabel}</span>
                        </div>
                      </div>
                      <div className="right-col">
                        <div className="profit-badge mono">{priceLabel}</div>
                        {marketTab === 'lease' && DRY_LEASE_DISCOUNTS[leaseTerm] > 0 && (
                          <div className="small pos mono">
                            {isTr ? `${leaseTerm} ay vade` : `${leaseTerm}m term`}
                          </div>
                        )}
                      </div>
                    </div>

                    <MemoMarketProfile typeId={tp.id} theme={theme} />

                    <div className="spec-grid mono">
                      <span>
                        {tp.isFreighter ? t('cargoPayloadLbl') : t('seats')}:{' '}
                        <b>{tp.isFreighter ? `${tp.cargoTon}t` : tp.maxSeats}</b>
                      </span>
                      <span>
                        {t('range')}: <b>{fmtNum(tp.rangeKm)} km</b>
                      </span>
                      <span>{tp.fuelBurnPerKm} L/km</span>
                    </div>

                    {/* Point-of-Decision Takeoff Runway / Hot-and-High Badge */}
                    {perf && (!perf.allowed || perf.payloadCapPct < 98) && (
                      <div className="warn-strip small" style={{ padding: '3px 6px', fontSize: 10 }}>
                        <Mountain size={11} />
                        <span>
                          {refAirportCode}:{' '}
                          {!perf.allowed
                            ? isTr
                              ? `${perf.requiredRunwayM}m pist gerekir (${refAirport?.runwayM}m)`
                              : `Requires ${perf.requiredRunwayM}m rwy (${refAirport?.runwayM}m)`
                            : isTr
                              ? `Sıcak/Yüksek limit %${Math.round(perf.payloadCapPct)} (${perf.maxPaxCapped} ylc)`
                              : `Hot/High cap ${Math.round(perf.payloadCapPct)}% (${perf.maxPaxCapped} pax)`}
                        </span>
                      </div>
                    )}

                    {compatEngines.length > 0 && engObj && (
                      <>
                        <div className="engine-select-row">
                          <span className="muted">{t('engineLabel')}</span>
                          <select
                            value={engObj.id}
                            onChange={(e) =>
                              setEngineChoice((prev) => ({ ...prev, [tp.id]: e.target.value }))
                            }
                            style={{ flex: 1 }}
                          >
                            {compatEngines.map((e) => (
                              <option key={e.id} value={e.id}>
                                {e.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="engine-meta mono">
                          <span>
                            {t('engineFuel')}:{' '}
                            <b className={fDelta < 0 ? 'pos' : fDelta > 0 ? 'neg' : ''}>
                              {fDelta > 0 ? '+' : ''}
                              {fDelta}%
                            </b>
                          </span>
                          <span>
                            {t('engineMaint')}:{' '}
                            <b className={mDelta < 0 ? 'pos' : mDelta > 0 ? 'neg' : ''}>
                              {mDelta > 0 ? '+' : ''}
                              {mDelta}%
                            </b>
                          </span>
                          <span className="muted">
                            <Plane size={10} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                            {formatFamilyName(tp.familyId, lang)}
                          </span>
                        </div>
                      </>
                    )}

                    {marketTab === 'new' && (
                      <>
                        <div className="engine-select-row" style={{ justifyContent: 'space-between' }}>
                          <span className="muted">{t('orderQtyLbl')}</span>
                          <div className="row-gap">
                            {[1, 3, 5, 10].map((q) => (
                              <button
                                key={q}
                                type="button"
                                className={`chip-btn${qty === q ? ' active' : ''}`}
                                onClick={() => setQtyChoice((prev) => ({ ...prev, [tp.id]: q }))}
                              >
                                {q}×
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="engine-meta mono">
                          {discount > 0 && (
                            <span className="tag green">
                              {isTr
                                ? `−%${Math.round(discount * 100)} toplam`
                                : `−${Math.round(discount * 100)}% total`}
                            </span>
                          )}
                          <span>
                            {t('orderDepositLbl')}: <b>{fmtCompactMoney(deposit)}</b>
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={10} />
                            {leadMin}–{leadMax}{isTr ? 'g' : 'd'} OEM
                          </span>
                        </div>
                      </>
                    )}

                    <div className="card-foot" style={{ flexWrap: 'wrap', gap: 5 }}>
                      <button type="button" className="btn xs ghost" onClick={() => handlePreviewRange(tp)}>
                        {t('previewRange')}
                      </button>
                      <button
                        type="button"
                        className={`btn xs ${isPinned ? 'primary' : 'ghost'}`}
                        onClick={() => toggleCompare(tp.id)}
                      >
                        <GitCompareArrows size={11} />
                        <span>{isPinned ? (isTr ? '✓ Karşılaştır' : '✓ Pinned') : (isTr ? '+ Karşılaştır' : '+ Compare')}</span>
                      </button>
                      <div className="ml-auto row-gap">
                        {marketTab === 'wet' &&
                          [4, 8, 12].map((w) => (
                            <button
                              key={w}
                              type="button"
                              className="btn xs ok"
                              onClick={() => wetLeaseAircraft(tp.id, w, engObj?.id)}
                            >
                              {w}
                              {t('weekShort')}
                            </button>
                          ))}
                        {marketTab === 'lease' && (
                          <button
                            type="button"
                            className="btn xs ok"
                            onClick={() => leaseAircraft(tp.id, engObj?.id, leaseTerm)}
                          >
                            {t('leaseNow')} ({leaseTerm}{moUnit})
                          </button>
                        )}
                        {marketTab === 'new' && (
                          <button
                            type="button"
                            className="btn xs ok"
                            disabled={!inProd}
                            title={
                              !inProd
                                ? isTr
                                  ? `${tp.inProductionTo} yılında üretimi bitti — 2. El veya Kiralama'ya bakın`
                                  : `Discontinued in ${tp.inProductionTo} — check Used Market or Lease`
                                : undefined
                            }
                            onClick={() => buyAircraft(tp.id, qty, engObj?.id)}
                          >
                            <CalendarDays size={11} />
                            <span>
                              {inProd
                                ? `${t('orderAircraftBtn')} (${qty}×)`
                                : isTr
                                  ? 'Sadece 2. El / Kira'
                                  : 'Used / Lease Only'}
                            </span>
                          </button>
                        )}
                      </div>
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
