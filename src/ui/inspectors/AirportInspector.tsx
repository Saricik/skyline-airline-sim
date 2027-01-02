/**
 * Upgraded Phase 5 Airport Inspector card:
 * - Calls `requestAirportInspection(code)` to load real Tier-1/2/3 ecosystem data
 * - Level-3 Peak Slot Availability & Secondary Slot Market price display + quick purchase
 * - Contact Gate (Körük) vs. Remote Stand (Açık Park / Otobüs) occupancy bar & bump alert
 * - Night Noise Curfew (23:00–05:30) badge when regulated
 * - Station Infrastructure Investments (`checkIn`, `gse`, `cargoFacility`, `dedicatedGate`)
 *   alongside `VIP Lounge` with 2-step confirmation & real benefit pills
 * - Every resident/visiting airline row clickable to open `AirlineDossierModal`
 * - Embedded 24-Hour `HubBankHistogram`, HSR corridors, Live FIDS & Top O&D markets
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Moon, PlaneTakeoff, TrainFront, Tv, X } from 'lucide-react';
import { AIRPORT_MAP, TOP_HUBS } from '../../data/worldData';
import { getBaseDemand } from '../../sim/demand';
import { pairKey } from '../../sim/indexes';
import {
  STATION_INVESTMENT_CATALOG,
  createDefaultStationInvestment,
  getMaxDedicatedGates,
  getStationInvestmentQuote,
  type StationInvestmentKind,
} from '../../sim/stationInvestments';
import type { AirportRef } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import { fmtCompactMoney, fmtNum } from '../../i18n/i18n';
import { HubBankHistogram } from '../charts/HubBankHistogram';

type ConfirmKey = 'lounge' | StationInvestmentKind | 'secondarySlot' | null;

export const AirportInspector: React.FC = () => {
  const code = useSimStore((s) => s.selectedAirportCode);
  const gameState = useSimStore((s) => s.gameState);
  const stationsByCode = useSimStore((s) => s.stationsByCode);
  const routesByPair = useSimStore((s) => s.routesByPair);
  const inspectionSlice = useSimStore((s) => s.airportInspection);
  const selectAirport = useSimStore((s) => s.selectAirport);
  const upgradeStation = useSimStore((s) => s.upgradeStation);
  const upgradeStationInvestment = useSimStore((s) => s.upgradeStationInvestment);
  const coinvestTerminal = useSimStore((s) => s.coinvestTerminal);
  const leaseSlots = useSimStore((s) => s.leaseSlots);
  const openModal = useSimStore((s) => s.openModal);
  const requestFids = useSimStore((s) => s.requestFids);
  const requestAirportInspection = useSimStore((s) => s.requestAirportInspection);
  const requestAirlineDossier = useSimStore((s) => s.requestAirlineDossier);
  const lang = useSimStore((s) => s.lang);
  const t = useT();
  const isTr = lang === 'tr';

  const [confirmKey, setConfirmKey] = useState<ConfirmKey>(null);

  // Reset confirmation states when switching airports
  useEffect(() => {
    setConfirmKey(null);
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

    // Top 4 O&D markets from this airport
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

  if (!code || !ap || !localData || !gameState) return null;

  const slotLevel = inspection?.slotLevel ?? (ap.trafficTier === 3 ? 3 : ap.trafficTier === 2 ? 2 : 1);
  const carriers = inspection?.residentCarriers ?? localData.fallbackCarriers;
  const totalDailyDeps = inspection?.dailyDeps ?? localData.fallbackTotalDeps;
  const gateBreakdown = inspection?.gateBreakdown;
  const contactGatesTotal = gateBreakdown?.contactGatesTotal ?? inspection?.contactGatesTotal ?? (ap.contactGates || 0);
  const contactGatesUsed = gateBreakdown?.contactGatesUsed ?? inspection?.contactGatesUsed ?? 0;
  const extraPlayerGates = inspection?.extraPlayerGates ?? 0;
  const remoteStandsTotal = gateBreakdown?.remoteStandsTotal ?? inspection?.remoteStandsTotal ?? (ap.remoteStands || 4);
  const congestionPct = inspection?.slotCongestionPct ?? Math.min(100, Math.round((totalDailyDeps / Math.max(1, ap.slotCap || 60)) * 100));
  const gateOccPct = gateBreakdown?.contactOccupancyPct ?? inspection?.gateOccupancyPct ?? 0;
  const hasMroHangar = inspection?.hasMroHangar ?? false;
  const hsrRoutes = inspection?.hsrRoutes ?? [];
  const curfewInfo = inspection?.curfewInfo;
  const hasCurfew = Boolean(curfewInfo?.hasCurfew || ap.curfew);

  // Peak hour slot scarcity & secondary market price
  const hourlyAvail = inspection?.hourlySlotAvailability ?? [];
  const peakCandidates = hourlyAvail
    .map((item, hour) => ({ ...item, hour }))
    .filter((x) => x.isPeakHour);
  peakCandidates.sort(
    (a, b) => a.freePoolRemaining - b.freePoolRemaining || b.secondaryPriceUsd - a.secondaryPriceUsd,
  );
  const peakEntry = peakCandidates[0] ?? null;

  const peakTotalFree = peakCandidates.reduce((acc, x) => acc + x.freePoolRemaining, 0);

  // Station investments (prefer worker inspection payload, fallback to gameState)
  const rawInv =
    inspection?.stationInvestments ??
    gameState.stationInvestments?.[code] ??
    createDefaultStationInvestment(code);
  const stationInv = {
    airportCode: code,
    checkInTier: rawInv.checkInTier,
    gseTier: rawInv.gseTier,
    cargoFacilityTier: rawInv.cargoFacilityTier,
    dedicatedGates: rawInv.dedicatedGates,
  };
  const airportRef = ap as unknown as AirportRef;
  const maxDedGates = getMaxDedicatedGates(airportRef);

  const tierCls = ap.trafficTier === 3 ? 'high' : ap.trafficTier === 2 ? 'mid' : 'low-traf';
  const tierLbl = t(ap.trafficTier === 3 ? 'trafficHigh' : ap.trafficTier === 2 ? 'trafficMid' : 'trafficLow');
  const congFillCls = congestionPct >= 80 ? 'low' : congestionPct >= 50 ? 'mid' : 'good';
  const gateFillCls = gateOccPct >= 90 ? 'low' : gateOccPct >= 70 ? 'mid' : 'good';
  const slotBadgeCls = slotLevel === 3 ? 'low' : slotLevel === 2 ? 'amber' : 'green';
  const slotLbl =
    slotLevel === 3
      ? 'IATA L3 SLOT'
      : slotLevel === 2
        ? 'IATA L2'
        : 'IATA L1 OPEN';

  const coInvestCost = Math.round(
    ap.trafficTier === 3 ? 3_800_000 : ap.trafficTier === 2 ? 2_200_000 : 1_200_000,
  );

  const openBuilder = (from: string, to?: string) => {
    openModal('routeStudio', to ? { fromCode: from, toCode: to } : { fromCode: from });
  };

  const handleOpenFids = () => {
    requestFids(code, 'airport');
    openModal('fids', { airportCode: code, scope: 'airport' });
  };

  const handleOpenDossier = (rivalId: string, isPlayer: boolean) => {
    if (isPlayer) return;
    requestAirlineDossier(rivalId);
    openModal('airlineDossier', { rivalId });
  };

  const loungeCost = localData.loungeTier === 0 ? 1_200_000 : 2_100_000;

  const investmentRows: Array<{
    kind: StationInvestmentKind;
    title: string;
    levelLabel: string;
    benefitPill: string;
  }> = [
    {
      kind: 'checkIn',
      title: isTr ? 'Self Check-In' : 'Self Check-In',
      levelLabel: `T${stationInv.checkInTier}/2`,
      benefitPill:
        stationInv.checkInTier >= 2
          ? isTr ? '-14% İşlem · -4dk · +0.24★' : '-14% Fee · -4m · +0.24★'
          : stationInv.checkInTier === 1
            ? isTr ? 'Sıradaki: -14% İşlem · -4dk' : 'Next: -14% Fee · -4m'
            : isTr ? '-6% İşlem · -2dk · +0.10★' : '-6% Fee · -2m · +0.10★',
    },
    {
      kind: 'gse',
      title: isTr ? 'Hızlı GSE / De-Icing' : 'Fast GSE / De-Icing',
      levelLabel: `T${stationInv.gseTier}/2`,
      benefitPill:
        stationInv.gseTier >= 2
          ? isTr ? '-8dk · -28% Hava · -12% Ücret' : '-8m · -28% Weather · -12% Fee'
          : stationInv.gseTier === 1
            ? isTr ? 'Sıradaki: -8dk · -28% Hava' : 'Next: -8m · -28% Weather'
            : isTr ? '-4dk · -10% Hava · -5% Ücret' : '-4m · -10% Weather · -5% Fee',
    },
    {
      kind: 'cargoFacility',
      title: isTr ? 'Kargo & Soğuk Zincir' : 'Cargo & Cold-Chain',
      levelLabel: `T${stationInv.cargoFacilityTier}/2`,
      benefitPill:
        stationInv.cargoFacilityTier >= 2
          ? isTr ? '+40% Kargo · -22% Ücret' : '+40% Cargo · -22% Fee'
          : stationInv.cargoFacilityTier === 1
            ? isTr ? 'Sıradaki: +40% Kargo · -22%' : 'Next: +40% Cargo · -22%'
            : isTr ? '+18% Kargo · -10% Ücret' : '+18% Cargo · -10% Fee',
    },
    {
      kind: 'dedicatedGate',
      title: isTr ? 'Özel Körük Tahsisi' : 'Dedicated Contact Gate',
      levelLabel: `${stationInv.dedicatedGates}/${maxDedGates}`,
      benefitPill:
        isTr ? 'Açık parkı önler · +0.02★/körük' : 'Prevents remote bump · +0.02★',
    },
  ];

  // Unused import guard for catalog labels if needed for tooltips
  const getInvTooltip = (kind: StationInvestmentKind) => {
    if (kind === 'dedicatedGate') {
      return isTr
        ? 'Yoğun saatlerde körük (contact gate) garantisi sağlar.'
        : 'Guarantees contact-gate access during peak hours.';
    }
    const nextIdx = Math.min(2, stationInv[`${kind}Tier`] + 1);
    const spec = STATION_INVESTMENT_CATALOG[kind][nextIdx];
    return isTr ? spec.labelTr : spec.labelEn;
  };

  return (
    <section
      className="airport-card bottom-sheet"
      aria-label={`${code} ${ap.city}`}
      style={{ height: 'auto', width: 356, maxHeight: 'calc(100dvh - 110px)', overflowY: 'auto' }}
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
            {hasCurfew && (
              <span
                className="tag amber mono"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
                title={
                  isTr
                    ? curfewInfo?.labelTr ?? 'Gece Gürültü Kısıtı (23:00–05:30)'
                    : curfewInfo?.labelEn ?? 'Night Noise Curfew (23:00–05:30)'
                }
              >
                <Moon size={9} /> 23:00–05:30
              </span>
            )}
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

      {/* Slot Congestion, Level-3 Peak Market & Contact vs. Remote Gate Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div className="lf-row small">
          <span className="muted">{t('congestion')}</span>
          <span className="mono">
            <b>{congestionPct}%</b> · {totalDailyDeps} deps/d
          </span>
        </div>
        <div className="bar-track">
          <div className={`bar-fill ${congFillCls}`} style={{ width: `${congestionPct}%` }} />
        </div>

        {/* Contact Gate vs. Remote Stand Occupancy Bar */}
        <div className="lf-row small" style={{ marginTop: 2 }}>
          <span className="muted">
            {isTr ? 'Körük / Açık Park' : 'Contact Gate / Remote'}
          </span>
          <span className="mono">
            <b>{contactGatesTotal === 0 ? (isTr ? 'Sadece Açık' : 'Remote Only') : `${contactGatesUsed}/${contactGatesTotal} (${gateOccPct}%)`}</b>
            {extraPlayerGates > 0 ? ` +${extraPlayerGates}` : ''}
          </span>
        </div>
        {contactGatesTotal > 0 && (
          <div className="bar-track" style={{ height: 5 }}>
            <div className={`bar-fill ${gateFillCls}`} style={{ width: `${Math.min(100, gateOccPct)}%` }} />
          </div>
        )}
        {gateBreakdown?.bumpToRemoteActive && (
          <div className="warn-strip" style={{ fontSize: 9.8, padding: '3px 6px' }}>
            {isTr
              ? `Yoğunluk >90%: Açık Park / Otobüs (+${gateBreakdown.remoteTurnDeltaMin}dk · ${gateBreakdown.remoteSatDelta}★ · ${fmtCompactMoney(gateBreakdown.remoteFeeDeltaUsd)})`
              : `>90% full: Remote Stand / Bus (+${gateBreakdown.remoteTurnDeltaMin}m · ${gateBreakdown.remoteSatDelta}★ · ${fmtCompactMoney(gateBreakdown.remoteFeeDeltaUsd)})`}
          </div>
        )}

        {/* Level-3 Peak Slot Availability & Secondary Market */}
        {peakEntry && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              padding: '4px 6px',
              borderRadius: 4,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              fontSize: 10.2,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontWeight: 600 }}>
                {slotLevel === 3
                  ? isTr ? 'L3 Pik Slot Havuzu' : 'L3 Peak Slot Pool'
                  : isTr ? 'Pik Saat Slot' : 'Peak Hour Slots'}
              </span>
              <span className="mono muted" style={{ fontSize: 9.5 }}>
                {isTr ? `Boş: ${peakTotalFree}` : `Free: ${peakTotalFree}`} ·{' '}
                {peakEntry.freePoolRemaining > 0
                  ? isTr
                    ? `Havuz ${fmtCompactMoney(peakEntry.poolLeasePriceUsd)}`
                    : `Pool ${fmtCompactMoney(peakEntry.poolLeasePriceUsd)}`
                  : isTr
                    ? `İkincil ${fmtCompactMoney(peakEntry.secondaryPriceUsd)}`
                    : `2nd Mkt ${fmtCompactMoney(peakEntry.secondaryPriceUsd)}`}
              </span>
            </div>
            {localData.served && (
              confirmKey === 'secondarySlot' ? (
                <button
                  type="button"
                  className="btn xs warn"
                  onClick={() => {
                    leaseSlots(code, peakEntry.hour, 1, peakEntry.freePoolRemaining <= 0);
                    setConfirmKey(null);
                  }}
                  onBlur={() => setConfirmKey(null)}
                >
                  {isTr ? 'Onayla?' : 'Confirm?'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn xs ghost"
                  onClick={() => setConfirmKey('secondarySlot')}
                  title={
                    peakEntry.freePoolRemaining > 0
                      ? isTr ? `${String(peakEntry.hour).padStart(2, '0')}:00 havuz slotu kirala` : `Lease ${String(peakEntry.hour).padStart(2, '0')}:00 pool slot`
                      : isTr ? `${String(peakEntry.hour).padStart(2, '0')}:00 ikincil piyasadan satın al` : `Buy ${String(peakEntry.hour).padStart(2, '0')}:00 secondary slot`
                  }
                >
                  {peakEntry.freePoolRemaining > 0
                    ? `+1 ${String(peakEntry.hour).padStart(2, '0')}:00`
                    : `${isTr ? '2. El' : '2nd'} ${fmtCompactMoney(peakEntry.secondaryPriceUsd)}`}
                </button>
              )
            )}
          </div>
        )}

        <div className="ap-infra-grid mono">
          <div>
            <span>{t('carriersLbl')}</span>
            <b>{inspection?.carriersServing ?? carriers.length}</b>
          </div>
          <div>
            <span>{t('gatesLbl')}</span>
            <b>
              {contactGatesTotal === 0 ? '0' : `${contactGatesUsed}/${contactGatesTotal}`}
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

      {/* Operating Airlines — EVERY row clickable for AirlineDossierModal */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div className="lf-row small">
          <span className="muted" style={{ fontSize: 9.6, fontWeight: 700, textTransform: 'uppercase' }}>
            {isTr ? 'Hizmet Veren Havayolları & Pay' : 'Resident & Visiting Airlines'} ({carriers.length})
          </span>
          <span className="muted" style={{ fontSize: 9.2 }}>
            {isTr ? 'Detay için tıkla' : 'Click for dossier'}
          </span>
        </div>
        {carriers.length === 0 ? (
          <div className="sub" style={{ fontStyle: 'italic' }}>
            {isTr ? 'Aktif düzenli sefer yok' : 'No scheduled carriers yet'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 138, overflowY: 'auto' }}>
            {carriers.map((c) => {
              const clickable = !c.isPlayer;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={!clickable}
                  onClick={() => handleOpenDossier(c.id, c.isPlayer)}
                  title={
                    clickable
                      ? isTr
                        ? `${c.name} dosya istihbaratını aç`
                        : `Open ${c.name} intelligence dossier`
                      : undefined
                  }
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    padding: '4px 6px',
                    borderRadius: 3,
                    border: 'none',
                    textAlign: 'left',
                    width: '100%',
                    color: 'inherit',
                    cursor: clickable ? 'pointer' : 'default',
                    background: c.isPlayer ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.6 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <i style={{ width: 7, height: 7, borderRadius: 2, background: c.color, flexShrink: 0 }} />
                      <b className="mono">{c.iata}</b>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 134 }}>
                        {c.name}
                      </span>
                      <span className="tag mono" style={{ fontSize: 8.4, padding: '0 3px' }}>
                        {(c as { isCargoOnly?: boolean }).isCargoOnly ||
                        (c.isPlayer && gameState.airline.businessModel === 'cargo')
                          ? 'C'
                          : `T${c.tier}`}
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
                </button>
              );
            })}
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

      {/* Station Infrastructure Investments (Self Check-In, GSE, Cargo, Dedicated Gate + VIP Lounge) */}
      {localData.served && (
        <div className="ap-gate-box" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div className="lf-row small">
            <span style={{ fontWeight: 700, fontSize: 10, textTransform: 'uppercase' }}>
              {isTr ? 'İstasyon Altyapı Yatırımları' : 'Station Infrastructure Investments'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {investmentRows.map((row) => {
              const quote = getStationInvestmentQuote(airportRef, stationInv, row.kind);
              const isConfirming = confirmKey === row.kind;
              return (
                <div
                  key={row.kind}
                  title={getInvTooltip(row.kind)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    padding: '4px 6px',
                    borderRadius: 4,
                    background: 'var(--bg-panel, var(--surface))',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.6 }}>
                      <b>{row.title}</b>
                      <span className="tag mono" style={{ fontSize: 8.6, padding: '0 4px' }}>
                        {row.levelLabel}
                      </span>
                    </div>
                    <span className="tag green" style={{ fontSize: 8.8, width: 'fit-content', padding: '1px 4px' }}>
                      {row.benefitPill}
                    </span>
                  </div>

                  {quote.ok ? (
                    isConfirming ? (
                      <button
                        type="button"
                        className="btn xs warn"
                        style={{ flexShrink: 0 }}
                        onClick={() => {
                          upgradeStationInvestment(code, row.kind);
                          setConfirmKey(null);
                        }}
                        onBlur={() => setConfirmKey(null)}
                      >
                        {isTr ? 'Onayla?' : 'Confirm?'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn xs ghost"
                        style={{ flexShrink: 0 }}
                        onClick={() => setConfirmKey(row.kind)}
                      >
                        {fmtCompactMoney(quote.costUsd)}
                      </button>
                    )
                  ) : (
                    <span className="tag mono" style={{ fontSize: 8.8, flexShrink: 0 }}>
                      {quote.reason === 'noContactGates' ? (isTr ? 'Körük Yok' : 'No Gates') : 'MAX'}
                    </span>
                  )}
                </div>
              );
            })}

            {/* VIP Lounge row alongside station investments */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                padding: '4px 6px',
                borderRadius: 4,
                background: 'var(--bg-panel, var(--surface))',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.6 }}>
                  <b>{localData.loungeTier === 0 ? 'Lounge' : 'VIP Lounge'}</b>
                  <span className="tag mono" style={{ fontSize: 8.6, padding: '0 4px' }}>
                    T{localData.loungeTier}/2
                  </span>
                </div>
                <span className="tag green" style={{ fontSize: 8.8, width: 'fit-content', padding: '1px 4px' }}>
                  {isTr ? 'Business/First talep & marka' : 'Business/First demand & rating'}
                </span>
              </div>
              {localData.loungeTier < 2 ? (
                confirmKey === 'lounge' ? (
                  <button
                    type="button"
                    className="btn xs warn"
                    style={{ flexShrink: 0 }}
                    onClick={() => {
                      upgradeStation(code, 'lounge');
                      setConfirmKey(null);
                    }}
                    onBlur={() => setConfirmKey(null)}
                  >
                    {isTr ? 'Onayla?' : 'Confirm?'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn xs ghost"
                    style={{ flexShrink: 0 }}
                    onClick={() => setConfirmKey('lounge')}
                  >
                    {fmtCompactMoney(loungeCost)}
                  </button>
                )
              ) : (
                <span className="tag mono" style={{ fontSize: 8.8, flexShrink: 0 }}>
                  MAX
                </span>
              )}
            </div>
          </div>

          <div className="seg-switch compact full" style={{ marginTop: 2 }}>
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
      </div>
    </section>
  );
};
