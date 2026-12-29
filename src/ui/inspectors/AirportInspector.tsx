/**
 * Upgraded Airport Inspector card with:
 * - Operating airlines list (player + real rival carriers serving this station)
 * - Traffic / slot congestion progress bar & gate occupancy breakdown
 * - Contact vs Remote gate switching & lounge upgrade
 * - Top market pairs, Open Route / Hub Connection / FIDS quick buttons
 * - Mobile bottom-sheet drag/snap ergonomics via existing CSS classes
 */

import React, { useMemo } from 'react';
import { PlaneTakeoff, Tv, X } from 'lucide-react';
import { AIRPORT_MAP, TOP_HUBS } from '../../data/worldData';
import { getBaseDemand } from '../../sim/demand';
import { pairKey } from '../../sim/indexes';
import type { AirportRef } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import { fmtCompactMoney, fmtNum } from '../../i18n/i18n';

interface OperatingCarrier {
  iata: string;
  name: string;
  color: string;
  dailyDeps: number;
  isPlayer: boolean;
}

export const AirportInspector: React.FC = () => {
  const code = useSimStore((s) => s.selectedAirportCode);
  const gameState = useSimStore((s) => s.gameState);
  const stationsByCode = useSimStore((s) => s.stationsByCode);
  const routesByPair = useSimStore((s) => s.routesByPair);
  const selectAirport = useSimStore((s) => s.selectAirport);
  const setActiveTab = useSimStore((s) => s.setActiveTab);
  const setRouteBuilder = useSimStore((s) => s.setRouteBuilder);
  const upgradeStation = useSimStore((s) => s.upgradeStation);
  const openModal = useSimStore((s) => s.openModal);
  const requestFids = useSimStore((s) => s.requestFids);
  const lang = useSimStore((s) => s.lang);
  const t = useT();

  const ap = code ? AIRPORT_MAP[code] : undefined;

  const data = useMemo(() => {
    if (!code || !ap || !gameState) return null;

    const hub = gameState.airline.hubCode;
    const playerStat = stationsByCode[code] ?? { routeCount: 0, dailyDeps: 0 };
    const served = code === hub || playerStat.routeCount > 0;

    // Collect real operating airlines serving this airport (player + rivals)
    const carriers: OperatingCarrier[] = [];
    let rivalDeps = 0;

    if (playerStat.dailyDeps > 0 || code === hub) {
      carriers.push({
        iata: gameState.airline.iata,
        name: gameState.airline.name,
        color: gameState.airline.livery.primary || gameState.airline.color,
        dailyDeps: Math.round(playerStat.dailyDeps * 10) / 10,
        isPlayer: true,
      });
    }

    for (const rv of gameState.rivals || []) {
      if (rv.bankrupt) continue;
      let deps = 0;
      for (const rt of rv.routes || []) {
        if (rt.from === code || rt.to === code) {
          deps += rt.freq || 1;
        }
      }
      if (deps > 0) {
        rivalDeps += deps;
        carriers.push({
          iata: rv.iata,
          name: rv.name,
          color: rv.color,
          dailyDeps: Math.round(deps * 10) / 10,
          isPlayer: false,
        });
      }
    }

    carriers.sort((a, b) => {
      if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
      return b.dailyDeps - a.dailyDeps;
    });

    const totalDailyDeps = Math.round(playerStat.dailyDeps + rivalDeps);
    const slotCap = Math.max(1, ap.slotCap || 60);
    const congestionPct = Math.min(100, Math.round((totalDailyDeps / slotCap) * 100));
    const contactGatesTotal = ap.contactGates || 0;
    const remoteStandsTotal = ap.remoteStands || 4;
    const gateMode = gameState.stationGates[code] ?? (contactGatesTotal > 0 ? 'contact' : 'remote');
    const leasedGate = !!gameState.leasedGates[code];
    const gateLeaseCost = leasedGate
      ? 0
      : Math.round((ap.trafficTier === 3 ? 650000 : ap.trafficTier === 2 ? 320000 : 120000));
    const contactGatesUsed = Math.min(
      contactGatesTotal,
      Math.round(contactGatesTotal * (congestionPct / 100)),
    );
    const loungeTier = gameState.airline.lounges[code]?.loungeTier ?? 0;

    // Top 5 unserved/served O&D markets from this airport
    const topMarkets: Array<{ code: string; city: string; demand: number; served: boolean }> = [];
    const seen = new Set<string>([code]);
    const airportsRecord = AIRPORT_MAP as unknown as Record<string, AirportRef>;
    for (let i = 0; i < Math.min(TOP_HUBS.length, 60); i++) {
      const other = TOP_HUBS[i];
      if (!other) continue;
      const otherCode = other.code;
      if (seen.has(otherCode)) continue;
      seen.add(otherCode);
      const bd = getBaseDemand(code, otherCode, airportsRecord);
      if (bd.distKm < 160) continue;
      topMarkets.push({
        code: otherCode,
        city: other.city,
        demand: Math.round(bd.total),
        served: !!routesByPair[pairKey(code, otherCode)],
      });
    }
    topMarkets.sort((a, b) => b.demand - a.demand);

    return {
      hub,
      served,
      carriers,
      totalDailyDeps,
      congestionPct,
      contactGatesTotal,
      remoteStandsTotal,
      contactGatesUsed,
      gateMode,
      leasedGate,
      gateLeaseCost,
      loungeTier,
      topMarkets: topMarkets.slice(0, 5),
    };
  }, [code, ap, gameState, stationsByCode, routesByPair]);

  if (!code || !ap || !data) return null;

  const tierCls = ap.trafficTier === 3 ? 'high' : ap.trafficTier === 2 ? 'mid' : 'low-traf';
  const tierLbl = t(ap.trafficTier === 3 ? 'trafficHigh' : ap.trafficTier === 2 ? 'trafficMid' : 'trafficLow');
  const congFillCls = data.congestionPct >= 80 ? 'low' : data.congestionPct >= 50 ? 'mid' : 'good';

  const openBuilder = (from: string, to: string) => {
    setActiveTab('routes');
    setRouteBuilder({ open: true, from, to });
  };

  const handleOpenFids = () => {
    requestFids(code);
    openModal('fids', { airportCode: code });
  };

  return (
    <section className="airport-card bottom-sheet" aria-label={`${code} ${ap.city}`} style={{ height: 'auto' }}>
      <div className="sheet-handle hide-desktop" aria-hidden="true" style={{ display: 'none' }}>
        <span className="sheet-handle-bar" />
      </div>

      <div className="ac-head">
        <div style={{ minWidth: 0 }}>
          <div className="ac-code">
            <span className="mono">{ap.code}</span>{' '}
            <span>
              {ap.city} ({ap.country})
            </span>
          </div>
          <div className="row-gap" style={{ flexWrap: 'wrap', marginTop: 2 }}>
            <span className={`tag ${tierCls}`}>{tierLbl}</span>
            <span className="tag mono">{(ap.annualPaxM || 0.3).toFixed(1)}M/y</span>
            {ap.runwayM < 1200 && (
              <span className="tag amber mono">STOL {ap.runwayM}m</span>
            )}
            {ap.curfew && <span className="tag amber">{t('curfewBadge')}</span>}
          </div>
          <div className="sub">
            {t('runway')}: <b className="mono">{ap.runwayM}m</b> · {ap.name}
          </div>
        </div>
        <button
          type="button"
          className="icon-btn xs"
          onClick={() => selectAirport(null)}
          title={t('close')}
          aria-label={t('close')}
        >
          <X size={13} />
        </button>
      </div>

      {/* Traffic & Congestion Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div className="lf-row small">
          <span className="muted">{t('congestion')}</span>
          <span className="mono">
            <b>{data.congestionPct}%</b> ({data.totalDailyDeps}/{ap.slotCap || 60} deps/d)
          </span>
        </div>
        <div className="bar-track">
          <div
            className={`bar-fill ${congFillCls}`}
            style={{ width: `${data.congestionPct}%` }}
          />
        </div>
      </div>

      <div className="ap-infra-grid mono">
        <div>
          <span>{t('carriersLbl')}</span>
          <b>{data.carriers.length}</b>
        </div>
        <div>
          <span>{t('dailyFlightsLbl')}</span>
          <b>{data.totalDailyDeps}</b>
        </div>
        <div>
          <span>{t('gatesLbl')}</span>
          <b>
            {data.contactGatesTotal === 0
              ? '0'
              : `${data.contactGatesUsed}/${data.contactGatesTotal}`}
          </b>
        </div>
        <div>
          <span>{t('remoteStandsLbl')}</span>
          <b>{data.remoteStandsTotal}</b>
        </div>
      </div>

      {/* Operating Airlines List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span className="muted" style={{ fontSize: 9.8, fontWeight: 700, textTransform: 'uppercase' }}>
          {lang === 'tr' ? 'Hizmet Veren Havayolları' : 'Operating Airlines'} ({data.carriers.length})
        </span>
        {data.carriers.length === 0 ? (
          <div className="sub" style={{ fontStyle: 'italic' }}>
            {lang === 'tr' ? 'Aktif düzenli sefer yok' : 'No scheduled carriers yet'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxHeight: 62, overflowY: 'auto' }}>
            {data.carriers.slice(0, 12).map((c) => (
              <span
                key={`${c.iata}_${c.isPlayer ? 'p' : 'r'}`}
                className={`tag mono${c.isPlayer ? ' blue' : ''}`}
                title={`${c.name} · ${c.dailyDeps} deps/d`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <i
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 2,
                    background: c.color,
                    display: 'inline-block',
                  }}
                />
                {c.iata} {c.dailyDeps}/d
              </span>
            ))}
            {data.carriers.length > 12 && (
              <span className="tag mono">+{data.carriers.length - 12}</span>
            )}
          </div>
        )}
      </div>

      {/* Gate Controls (if served by player) */}
      {data.served && (
        <div className="ap-gate-box">
          <div className="lf-row small">
            <span>{t('gatesLbl')}</span>
            <span className="mono">
              {data.contactGatesTotal === 0
                ? t('gateNoJetbridge')
                : data.leasedGate
                  ? `${t('gateContact')} ✓`
                  : fmtCompactMoney(data.gateLeaseCost)}
            </span>
          </div>
          <div className="seg-switch compact full">
            <button
              type="button"
              className={data.gateMode === 'contact' ? 'active' : ''}
              disabled={data.contactGatesTotal === 0}
              onClick={() => upgradeStation(code, 'gate', 'contact')}
            >
              {t('gateContact')}
            </button>
            <button
              type="button"
              className={data.gateMode === 'remote' ? 'active' : ''}
              onClick={() => upgradeStation(code, 'gate', 'remote')}
            >
              {t('gateRemote')}
            </button>
          </div>
        </div>
      )}

      {/* Top Markets */}
      <div className="ac-markets">
        {data.topMarkets.map((m) => (
          <div
            key={m.code}
            className="ac-mkt"
            role="button"
            tabIndex={0}
            onClick={() => openBuilder(code, m.code)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') openBuilder(code, m.code);
            }}
          >
            <span>
              <b className="mono">{m.code}</b> {m.city}
            </span>
            <span className="mono">
              <b>{fmtNum(m.demand)}</b>
              {t('perDayShort')}{' '}
              <span className={`tag ${m.served ? 'green' : 'amber'}`}>
                {m.served ? t('served') : t('unserved')}
              </span>
            </span>
          </div>
        ))}
      </div>

      <div className="ac-foot" style={{ flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn xs primary"
          onClick={() => openBuilder(code, data.topMarkets[0]?.code || 'LHR')}
        >
          <PlaneTakeoff size={12} /> {t('openFromHere')}
        </button>
        {code !== data.hub && (
          <button
            type="button"
            className="btn xs ok"
            onClick={() => openBuilder(data.hub, code)}
          >
            {data.hub} ↔ {code}
          </button>
        )}
        <button type="button" className="btn xs ghost" onClick={handleOpenFids} title={t('fidsBtn')}>
          <Tv size={12} /> FIDS
        </button>
        {data.served && data.loungeTier < 2 && (
          <button
            type="button"
            className="btn xs ghost ml-auto"
            onClick={() => upgradeStation(code, 'lounge')}
          >
            {data.loungeTier === 0 ? 'Lounge' : 'VIP Lounge'}
          </button>
        )}
      </div>
    </section>
  );
};
