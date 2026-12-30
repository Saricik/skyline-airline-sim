/**
 * Upgraded Phase 2 Airport Inspector card:
 * - Calls `requestAirportInspection(code)` to load real Tier-1/2/3 ecosystem data
 * - Resident Hub & Visiting Airlines with market-share bars (zero fake baselineDeps!)
 * - Contact-Gate vs. Remote-Stand occupancy strip & congestion bar
 * - IATA Slot Level badge (`L1 / L2 / L3`)
 * - Terminal Co-Investment button (+4 Contact Gates)
 * - Embedded 24-Hour `HubBankHistogram`
 * - HSR corridor badges & Live Multi-Carrier FIDS button
 * - Top O&D market pairs & Open Route quick actions
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Building2, PlaneTakeoff, TrainFront, Tv, X } from 'lucide-react';
import { AIRPORT_MAP, TOP_HUBS } from '../../data/worldData';
import { getBaseDemand } from '../../sim/demand';
import { pairKey } from '../../sim/indexes';
import type { AirportRef } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import { fmtCompactMoney, fmtNum } from '../../i18n/i18n';
import { HubBankHistogram } from '../charts/HubBankHistogram';

export const AirportInspector: React.FC = () => {
  const code = useSimStore((s) => s.selectedAirportCode);
  const gameState = useSimStore((s) => s.gameState);
  const stationsByCode = useSimStore((s) => s.stationsByCode);
  const routesByPair = useSimStore((s) => s.routesByPair);
  const inspectionSlice = useSimStore((s) => s.airportInspection);
  const selectAirport = useSimStore((s) => s.selectAirport);
  const upgradeStation = useSimStore((s) => s.upgradeStation);
  const coinvestTerminal = useSimStore((s) => s.coinvestTerminal);
  const openModal = useSimStore((s) => s.openModal);
  const requestFids = useSimStore((s) => s.requestFids);
  const requestAirportInspection = useSimStore((s) => s.requestAirportInspection);
  const lang = useSimStore((s) => s.lang);
  const t = useT();
  const isTr = lang === 'tr';

  const [confirmLounge, setConfirmLounge] = useState(false);

  // Reset lounge confirmation when switching airports
  useEffect(() => {
    setConfirmLounge(false);
  }, [code]);

  const ap = code ? AIRPORT_MAP[code] : undefined;

  // Fetch full multi-carrier inspection data from Worker whenever selected airport changes
  useEffect(() => {
    if (code && gameState) {
      requestAirportInspection(code);
    }
  }, [code, gameState?.clock.day, requestAirportInspection]);

  const inspection =
    code && inspectionSlice?.airportCode === code ? inspectionSlice.data : null;

  const localData = useMemo(() => {
    if (!code || !ap || !gameState) return null;

    const hub = gameState.airline.hubCode;
    const playerStat = stationsByCode[code] ?? { routeCount: 0, dailyDeps: 0 };
    const served = code === hub || playerStat.routeCount > 0;
    const gateMode =
      gameState.stationGates[code] ?? ((ap.contactGates || 0) > 0 ? 'contact' : 'remote');
    const leasedGate = !!gameState.leasedGates[code];
    const gateLeaseCost = leasedGate
      ? 0
      : Math.round(ap.trafficTier === 3 ? 650000 : ap.trafficTier === 2 ? 320000 : 120000);
    const loungeTier = gameState.airline.lounges[code]?.loungeTier ?? 0;

    // Fallback carriers computed from classic rivals when inspection hasn't arrived yet
    const fallbackCarriers: Array<{
      id: string;
      iata: string;
      name: string;
      color: string;
      tier: 1 | 2 | 3;
      dailyDeps: number;
      sharePct: number;
      isPlayer: boolean;
    }> = [];
    let fallbackTotalDeps = playerStat.dailyDeps;
    if (playerStat.dailyDeps > 0 || code === hub) {
      fallbackCarriers.push({
        id: 'player',
        iata: gameState.airline.iata,
        name: gameState.airline.name,
        color: gameState.airline.livery.primary || gameState.airline.color,
        tier: 1,
        dailyDeps: Math.round(playerStat.dailyDeps * 10) / 10,
        sharePct: 0,
        isPlayer: true,
      });
    }
    for (const rv of gameState.rivals || []) {
      if (rv.bankrupt) continue;
      let deps = 0;
      for (const rt of rv.routes || []) {
        if (rt.from === code || rt.to === code) deps += rt.freq || 1;
      }
      if (deps > 0) {
        fallbackTotalDeps += deps;
        fallbackCarriers.push({
          id: rv.id,
          iata: rv.iata,
          name: rv.name,
          color: rv.color,
          tier: 1,
          dailyDeps: Math.round(deps * 10) / 10,
          sharePct: 0,
          isPlayer: false,
        });
      }
    }
    for (const c of fallbackCarriers) {
      c.sharePct =
        fallbackTotalDeps > 0
          ? Math.round((c.dailyDeps / fallbackTotalDeps) * 1000) / 10
          : 0;
    }
    fallbackCarriers.sort((a, b) => b.dailyDeps - a.dailyDeps);

    // Top 5 O&D markets from this airport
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
      gateMode,
      leasedGate,
      gateLeaseCost,
      loungeTier,
      fallbackCarriers,
      fallbackTotalDeps: Math.round(fallbackTotalDeps),
      topMarkets: topMarkets.slice(0, 4),
    };
  }, [code, ap, gameState, stationsByCode, routesByPair]);

  if (!code || !ap || !localData) return null;

  const slotLevel = inspection?.slotLevel ?? (ap.trafficTier === 3 ? 3 : ap.trafficTier === 2 ? 2 : 1);
  const carriers = inspection?.residentCarriers ?? localData.fallbackCarriers;
  const totalDailyDeps = inspection?.dailyDeps ?? localData.fallbackTotalDeps;
  const contactGatesTotal = inspection?.contactGatesTotal ?? (ap.contactGates || 0);
  const contactGatesUsed = inspection?.contactGatesUsed ?? 0;
  const extraPlayerGates = inspection?.extraPlayerGates ?? 0;
  const remoteStandsTotal = inspection?.remoteStandsTotal ?? (ap.remoteStands || 4);
  const congestionPct = inspection?.slotCongestionPct ?? Math.min(100, Math.round((totalDailyDeps / Math.max(1, ap.slotCap || 60)) * 100));
  const gateOccPct = inspection?.gateOccupancyPct ?? 0;
  const hasMroHangar = inspection?.hasMroHangar ?? false;
  const hsrRoutes = inspection?.hsrRoutes ?? [];

  const tierCls = ap.trafficTier === 3 ? 'high' : ap.trafficTier === 2 ? 'mid' : 'low-traf';
  const tierLbl = t(ap.trafficTier === 3 ? 'trafficHigh' : ap.trafficTier === 2 ? 'trafficMid' : 'trafficLow');
  const congFillCls = congestionPct >= 80 ? 'low' : congestionPct >= 50 ? 'mid' : 'good';
  const slotBadgeCls = slotLevel === 3 ? 'low' : slotLevel === 2 ? 'amber' : 'green';
  const slotLbl =
    slotLevel === 3
      ? 'IATA L3 SLOT'
      : slotLevel === 2
        ? 'IATA L2'
        : 'IATA L1 OPEN';

  const coInvestCost = Math.round(
    (ap.trafficTier === 3 ? 3_800_000 : ap.trafficTier === 2 ? 2_200_000 : 1_200_000),
  );

  const openBuilder = (from: string, to?: string) => {
    openModal('routeStudio', to ? { fromCode: from, toCode: to } : { fromCode: from });
  };

  const handleOpenFids = () => {
    requestFids(code, 'airport');
    openModal('fids', { airportCode: code, scope: 'airport' });
  };

  const loungeCost = localData.loungeTier === 0 ? 1_200_000 : 2_100_000;

  return (
    <section
      className="airport-card bottom-sheet"
      aria-label={`${code} ${ap.city}`}
      style={{ height: 'auto', width: 344, maxHeight: 'calc(100dvh - 110px)', overflowY: 'auto' }}
    >
      <div
        className="ac-head"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 5,
          background: 'var(--bg-panel, var(--panel, var(--surface)))',
          paddingTop: 4,
          paddingBottom: 6,
          marginBottom: 4,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div className="ac-code">
            <span className="mono">{ap.code}</span>{' '}
            <span>
              {ap.city} ({ap.country})
            </span>
          </div>
          <div className="row-gap" style={{ flexWrap: 'wrap', marginTop: 3 }}>
            <span className={`tag ${tierCls}`}>{tierLbl}</span>
            <span className={`tag mono ${slotBadgeCls}`}>{slotLbl}</span>
            <span className="tag mono">{(ap.annualPaxM || 0.3).toFixed(1)}M/y</span>
            {ap.runwayM < 1200 && (
              <span className="tag amber mono">STOL {ap.runwayM}m</span>
            )}
            {hasMroHangar && <span className="tag green">MRO</span>}
            {ap.curfew && <span className="tag amber">{t('curfewBadge')}</span>}
          </div>
          <div className="sub">
            {t('runway')}: <b className="mono">{ap.runwayM}m</b> · {ap.name}
          </div>
        </div>
        <button
          type="button"
          className="icon-btn xs"
          style={{ flexShrink: 0 }}
          onClick={() => selectAirport(null)}
          title={t('close')}
          aria-label={t('close')}
        >
          <X size={13} />
        </button>
      </div>

      {/* Slot Congestion & Gate Occupancy Strip */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div className="lf-row small">
          <span className="muted">{t('congestion')}</span>
          <span className="mono">
            <b>{congestionPct}%</b> · {totalDailyDeps} deps/d
          </span>
        </div>
        <div className="bar-track">
          <div className={`bar-fill ${congFillCls}`} style={{ width: `${congestionPct}%` }} />
        </div>
        <div className="ap-infra-grid mono">
          <div>
            <span>{t('carriersLbl')}</span>
            <b>{inspection?.carriersServing ?? carriers.length}</b>
          </div>
          <div>
            <span>{t('gatesLbl')}</span>
            <b>
              {contactGatesTotal === 0
                ? '0'
                : `${contactGatesUsed}/${contactGatesTotal} (${gateOccPct}%)`}
              {extraPlayerGates > 0 ? ` +${extraPlayerGates}` : ''}
            </b>
          </div>
          <div>
            <span>{t('remoteStandsLbl')}</span>
            <b>{remoteStandsTotal}</b>
          </div>
          <div>
            <span>{isTr ? 'Saatlik Cap' : 'Hourly Cap'}</span>
            <b>{inspection?.hourlySlotCap ?? Math.ceil((ap.slotCap || 60) / 16)}/h</b>
          </div>
        </div>
      </div>

      {/* Embedded 24h Hub Bank Histogram */}
      {inspection && (
        <HubBankHistogram
          airportCode={code}
          hourlyArrivals={inspection.hourlyArrivals}
          hourlyDepartures={inspection.hourlyDepartures}
          hourlySlotCap={inspection.hourlySlotCap}
          playerSlotsHeld={inspection.playerSlotsHeld}
          slotLevel={inspection.slotLevel}
          height={98}
        />
      )}

      {/* Operating Airlines with Market-Share Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div className="lf-row small">
          <span className="muted" style={{ fontSize: 9.6, fontWeight: 700, textTransform: 'uppercase' }}>
            {isTr ? 'Hizmet Veren Havayolları & Pay' : 'Resident & Visiting Airlines'} ({carriers.length})
          </span>
        </div>
        {carriers.length === 0 ? (
          <div className="sub" style={{ fontStyle: 'italic' }}>
            {isTr ? 'Aktif düzenli sefer yok' : 'No scheduled carriers yet'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 112, overflowY: 'auto' }}>
            {carriers.slice(0, 8).map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  padding: '3px 5px',
                  borderRadius: 3,
                  background: c.isPlayer ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.6 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                    <i style={{ width: 7, height: 7, borderRadius: 2, background: c.color, flexShrink: 0 }} />
                    <b className="mono">{c.iata}</b>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 132 }}>
                      {c.name}
                    </span>
                    <span className="tag mono" style={{ fontSize: 8.4, padding: '0 3px' }}>
                      T{c.tier}
                    </span>
                  </span>
                  <span className="mono" style={{ flexShrink: 0 }}>
                    {c.dailyDeps}/d · <b>{c.sharePct}%</b>
                  </span>
                </div>
                <div className="bar-track" style={{ height: 3 }}>
                  <div
                    style={{
                      width: `${Math.min(100, c.sharePct)}%`,
                      height: '100%',
                      background: c.color,
                      borderRadius: 2,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* HSR Corridors */}
      {hsrRoutes.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
          <span className="tag blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <TrainFront size={10} /> HSR
          </span>
          {hsrRoutes.slice(0, 4).map((hr) => (
            <span key={hr.dest} className="tag mono" title={`Rail $${hr.railFareUsd} · ${hr.railFreqPerDay}/d`}>
              {hr.dest} {hr.railMinutes}m
            </span>
          ))}
        </div>
      )}

      {/* Gate Mode & Terminal Co-Investment (when served) */}
      {localData.served && (
        <div className="ap-gate-box">
          <div className="lf-row small">
            <span>{t('gatesLbl')}</span>
            <span className="mono">
              {contactGatesTotal === 0
                ? t('gateNoJetbridge')
                : localData.leasedGate
                  ? `${t('gateContact')} ✓`
                  : fmtCompactMoney(localData.gateLeaseCost)}
            </span>
          </div>
          <div className="seg-switch compact full">
            <button
              type="button"
              className={localData.gateMode === 'contact' ? 'active' : ''}
              disabled={contactGatesTotal === 0}
              onClick={() => upgradeStation(code, 'gate', 'contact')}
            >
              {t('gateContact')}
            </button>
            <button
              type="button"
              className={localData.gateMode === 'remote' ? 'active' : ''}
              onClick={() => upgradeStation(code, 'gate', 'remote')}
            >
              {t('gateRemote')}
            </button>
          </div>
          <button
            type="button"
            className="btn xs ghost full"
            onClick={() => coinvestTerminal(code, 4)}
            title={isTr ? 'Terminal ortak yatırımı (+4 körüklü kapı)' : 'Co-invest in terminal (+4 contact gates)'}
          >
            <Building2 size={11} />
            {isTr
              ? `+4 Kapı Ortak Yatırım (${fmtCompactMoney(coInvestCost)})`
              : `Terminal Co-Invest +4 Gates (${fmtCompactMoney(coInvestCost)})`}
          </button>
        </div>
      )}

      {/* Top O&D Markets */}
      <div className="ac-markets">
        {localData.topMarkets.map((m) => (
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
          onClick={() => openBuilder(code)}
        >
          <PlaneTakeoff size={12} /> {t('openFromHere')}
        </button>
        {code !== localData.hub && (
          <button
            type="button"
            className="btn xs ok"
            onClick={() => openBuilder(localData.hub, code)}
          >
            {localData.hub} ↔ {code}
          </button>
        )}
        <button type="button" className="btn xs ghost" onClick={handleOpenFids} title={t('fidsBtn')}>
          <Tv size={12} /> FIDS
        </button>
        {localData.served && localData.loungeTier < 2 && (
          confirmLounge ? (
            <button
              type="button"
              className="btn xs warn ml-auto"
              onClick={() => {
                upgradeStation(code, 'lounge');
                setConfirmLounge(false);
              }}
              onBlur={() => setConfirmLounge(false)}
            >
              {isTr
                ? `Onayla (${fmtCompactMoney(loungeCost)})?`
                : `Confirm (${fmtCompactMoney(loungeCost)})?`}
            </button>
          ) : (
            <button
              type="button"
              className="btn xs ghost ml-auto"
              onClick={() => setConfirmLounge(true)}
            >
              {localData.loungeTier === 0 ? 'Lounge' : 'VIP'}
            </button>
          )
        )}
      </div>
    </section>
  );
};
