import React, { useMemo, useState } from 'react';
import { CalendarDays, Clock, Info, Plane, Search } from 'lucide-react';
import {
  AIRCRAFT_MAP,
  AIRCRAFT_TYPES,
  AIRPORT_MAP,
  GAME_CONSTANTS,
  getCompatibleEngines,
  isAircraftInProduction,
  type AircraftType,
} from '../../data';
import { renderProfile } from '../../art/aircraftArt';
import { fmtCompactMoney, fmtNum } from '../../i18n/i18n';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import { useSimStore, useT } from '../../store/useSimStore';

type MarketTab = 'lease' | 'wet' | 'used' | 'new';
type MarketCat = 'all' | 'regional' | 'narrow' | 'wide' | 'cargo';
type MarketMfr = 'all' | 'Airbus' | 'Boeing' | 'other';

function estimateLeadDays(tp: AircraftType): [number, number] {
  if (tp.category === 'regional') return [GAME_CONSTANTS.OEM_DELIVERY_DAYS_REGIONAL[0], GAME_CONSTANTS.OEM_DELIVERY_DAYS_REGIONAL[1]];
  if (tp.category === 'wide') return [GAME_CONSTANTS.OEM_DELIVERY_DAYS_WIDE[0], GAME_CONSTANTS.OEM_DELIVERY_DAYS_WIDE[1]];
  return [GAME_CONSTANTS.OEM_DELIVERY_DAYS_NARROW[0], GAME_CONSTANTS.OEM_DELIVERY_DAYS_NARROW[1]];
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
 * Virtualized Aircraft Market drawer:
 * - New OEM orders (gates/labels out-of-production via inProductionFrom/To, explicit compatibleEngines[], OEM lead times)
 * - Dry Lease
 * - Wet Lease
 * - Used Aircraft Market
 */
export const MarketDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const theme = useSimStore((s) => s.theme);
  const selectedAirportCode = useSimStore((s) => s.selectedAirportCode);
  const buyAircraft = useSimStore((s) => s.buyAircraft);
  const leaseAircraft = useSimStore((s) => s.leaseAircraft);
  const wetLeaseAircraft = useSimStore((s) => s.wetLeaseAircraft);
  const buyUsed = useSimStore((s) => s.buyUsed);
  const updateMapState = useSimStore((s) => s.updateMapState);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);

  const [marketTab, setMarketTab] = useState<MarketTab>('lease');
  const [cat, setCat] = useState<MarketCat>('all');
  const [mfr, setMfr] = useState<MarketMfr>('all');
  const [query, setQuery] = useState('');
  const [hideDiscontinued, setHideDiscontinued] = useState(false);
  const [engineChoice, setEngineChoice] = useState<Record<string, string>>({});
  const [qtyChoice, setQtyChoice] = useState<Record<string, number>>({});

  const scrollRef = useRef<HTMLDivElement>(null);

  const currentYear = gameState?.clock.year ?? GAME_CONSTANTS.CURRENT_YEAR;
  const orders = gameState?.aircraftOrders ?? [];
  const usedMarket = gameState?.usedMarket ?? [];

  const filteredTypes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AIRCRAFT_TYPES.filter((tp) => {
      if (cat !== 'all' && tp.category !== cat) return false;
      if (mfr === 'Airbus' && tp.manufacturer !== 'Airbus') return false;
      if (mfr === 'Boeing' && tp.manufacturer !== 'Boeing') return false;
      if (mfr === 'other' && (tp.manufacturer === 'Airbus' || tp.manufacturer === 'Boeing')) return false;
      if (marketTab === 'new' && hideDiscontinued && !isAircraftInProduction(tp, currentYear)) {
        return false;
      }
      if (q) {
        const hay = `${tp.name} ${tp.manufacturer} ${tp.id} ${tp.familyId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cat, mfr, query, marketTab, hideDiscontinued, currentYear]);

  const filteredUsed = useMemo(() => {
    const q = query.trim().toLowerCase();
    return usedMarket.filter((u) => {
      const tp = AIRCRAFT_MAP[u.typeId];
      if (!tp) return false;
      if (cat !== 'all' && tp.category !== cat) return false;
      if (mfr === 'Airbus' && tp.manufacturer !== 'Airbus') return false;
      if (mfr === 'Boeing' && tp.manufacturer !== 'Boeing') return false;
      if (mfr === 'other' && (tp.manufacturer === 'Airbus' || tp.manufacturer === 'Boeing')) return false;
      if (q) {
        const hay = `${tp.name} ${tp.manufacturer} ${tp.id} ${u.fromBankrupt ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [usedMarket, cat, mfr, query]);

  const itemCount = marketTab === 'used' ? filteredUsed.length : filteredTypes.length;

  const virtualizer = useVirtualizer({
    count: itemCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (marketTab === 'used' ? 148 : 238),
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

      {/* Pending OEM orderbook */}
      {(orders.length > 0 || marketTab === 'new') && (
        <div className="orderbook-card" style={{ maxHeight: 118, overflowY: 'auto' }}>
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
        <div className="chip-row" style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
          {(['all', 'regional', 'narrow', 'wide', 'cargo'] as const).map((c) => (
            <button
              key={c}
              type="button"
              className={`chip-btn${cat === c ? ' active' : ''}`}
              onClick={() => setCat(c)}
            >
              {t(c === 'all' ? 'catAll' : c === 'regional' ? 'catRegional' : c === 'narrow' ? 'catNarrow' : c === 'wide' ? 'catWide' : 'catCargo')}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
          <div className="chip-row">
            {([
              { id: 'all', label: t('mfrAll') },
              { id: 'Airbus', label: 'Airbus' },
              { id: 'Boeing', label: 'Boeing' },
              { id: 'other', label: t('mfrOther') },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`chip-btn${mfr === m.id ? ' active' : ''}`}
                onClick={() => setMfr(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          {marketTab === 'new' && (
            <label className="toggle-row small muted" style={{ fontSize: 10.5 }}>
              <input
                type="checkbox"
                checked={hideDiscontinued}
                onChange={(e) => setHideDiscontinued(e.target.checked)}
              />
              <span>In production ({currentYear})</span>
            </label>
          )}
        </div>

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
              placeholder={t('marketSearchPh')}
              style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5 }}
            />
          </div>
          <span className="muted small mono" style={{ whiteSpace: 'nowrap' }}>
            {t('marketModelsCount', { n: itemCount })}
          </span>
        </div>
      </div>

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
                            {t('age')}: {u.ageYears.toFixed(1)}y · {Math.round(u.condition)}%
                            {eng ? ` · ${eng.name}` : ''}
                          </div>
                        </div>
                        <div className="right-col">
                          <div className="profit-badge mono">{fmtCompactMoney(u.price)}</div>
                        </div>
                      </div>
                      <MemoMarketProfile typeId={tp.id} theme={theme} />
                      <div className="card-foot">
                        <button
                          type="button"
                          className="btn xs ghost"
                          onClick={() => handlePreviewRange(tp)}
                        >
                          {t('previewRange')}
                        </button>
                        <button
                          type="button"
                          className="btn xs ok ml-auto"
                          onClick={() => buyUsed(u.id)}
                        >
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
              const discount = qty >= 10 ? 0.12 : qty >= 5 ? 0.08 : qty >= 3 ? 0.04 : 0;
              const unitPrice = Math.round((tp.listPrice + priceDelta) * (1 - discount));
              const totalPrice = unitPrice * qty;
              const deposit = Math.round(totalPrice * GAME_CONSTANTS.ORDER_DEPOSIT_RATIO);
              const [leadMin, leadMax] = estimateLeadDays(tp);
              const wetWeekly = Math.max(20000, Math.round(tp.wetLeaseWeekly + priceDelta * 0.0011));
              const dryMonthly = Math.max(50000, Math.round(tp.monthlyLease + priceDelta * 0.0045));

              const priceLabel =
                marketTab === 'wet'
                  ? `${fmtCompactMoney(wetWeekly)}${t('perWeek')}`
                  : marketTab === 'lease'
                    ? `${fmtCompactMoney(dryMonthly)}${t('perMonth')}`
                    : fmtCompactMoney(totalPrice);

              const prodLabel =
                tp.inProductionTo === null
                  ? `${tp.inProductionFrom}–present`
                  : `${tp.inProductionFrom}–${tp.inProductionTo}`;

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
                          {!inProd && (
                            <span className="tag low" title={`Production ended ${tp.inProductionTo}`}>
                              Out of Production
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
                            {tp.familyId}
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
                              {t('orderBulkDisc', { pct: Math.round(discount * 100) })}
                            </span>
                          )}
                          <span>
                            {t('orderDepositLbl')}: <b>{fmtCompactMoney(deposit)}</b>
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={10} />
                            {leadMin}–{leadMax}d OEM
                          </span>
                        </div>
                      </>
                    )}

                    <div className="card-foot">
                      <button
                        type="button"
                        className="btn xs ghost"
                        onClick={() => handlePreviewRange(tp)}
                      >
                        {t('previewRange')}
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
                            onClick={() => leaseAircraft(tp.id, engObj?.id)}
                          >
                            {t('leaseNow')}
                          </button>
                        )}
                        {marketTab === 'new' && (
                          <button
                            type="button"
                            className="btn xs ok"
                            disabled={!inProd}
                            title={
                              !inProd
                                ? `Discontinued in ${tp.inProductionTo} — check Used Market or Lease`
                                : undefined
                            }
                            onClick={() => buyAircraft(tp.id, qty, engObj?.id)}
                          >
                            <CalendarDays size={11} />
                            <span>
                              {inProd ? `${t('orderAircraftBtn')} (${qty}×)` : 'Used / Lease Only'}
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
