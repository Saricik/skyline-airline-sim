import { useEffect, useMemo, useRef, useState } from 'react';
import { Package, RotateCcw, Snowflake, TrainFront, TrendingDown, TrendingUp, X, Zap } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, getHsrCorridor } from '../../data';
import { getReferenceFares } from '../../sim/demand';
import { computeRmPolicyEffects } from '../../sim/accounting';
import {
  evaluateMultiClassCargo,
  getReferenceCargoTariffs,
  segmentCargoDemand,
} from '../../sim/cargo';
import type { MarketLeakageBreakdown, OverbookingPct, RmPolicy } from '../../sim/types';
import { fmtCompactMoney, fmtDist, fmtMoney, fmtNum } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import type { CargoTariffsPayload } from '../../worker/protocol';
import { MarketLeakagePanel } from '../inspectors/MarketLeakagePanel';

export interface FareModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

export function FareModal({ payload, onClose }: FareModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const routePreview = useSimStore((s) => s.routePreview);
  const routeAnalysis = useSimStore((s) => s.routeAnalysis);
  const worldIntel = useSimStore((s) => s.worldIntel);
  const previewRoute = useSimStore((s) => s.previewRoute);
  const requestRouteAnalysis = useSimStore((s) => s.requestRouteAnalysis);
  const requestWorldIntel = useSimStore((s) => s.requestWorldIntel);
  const updateFares = useSimStore((s) => s.updateFares);
  const setRmPolicy = useSimStore((s) => s.setRmPolicy);
  const setCargoTariffs = useSimStore((s) => s.setCargoTariffs);
  const toast = useSimStore((s) => s.toast);

  const routeId = (payload?.routeId as string) || '';
  const route = useMemo(
    () => gameState?.routes.find((r) => r.id === routeId) ?? null,
    [gameState?.routes, routeId],
  );

  const assignedMeta = useMemo(() => {
    if (!gameState || !route) {
      return {
        typeId: 'a320neo',
        freq: 1,
        engineId: undefined as string | undefined,
        aircraftIds: [] as string[],
      };
    }
    let totalFreq = 0;
    let firstTypeId = 'a320neo';
    let firstEngineId: string | undefined;
    const aircraftIds: string[] = [];
    for (const ac of gameState.fleet) {
      for (const asg of ac.assignments) {
        if (asg.routeId === route.id) {
          if (totalFreq === 0) {
            firstTypeId = ac.typeId;
            firstEngineId = ac.engineId;
          }
          totalFreq += asg.freqPerDay;
          if (!aircraftIds.includes(ac.id)) aircraftIds.push(ac.id);
        }
      }
    }
    return {
      typeId: firstTypeId,
      freq: Math.max(0.5, totalFreq || 1),
      engineId: firstEngineId,
      aircraftIds,
    };
  }, [gameState, route]);

  const ref = useMemo(
    () => (route ? getReferenceFares(route.distKm) : { eco: 120, biz: 310, first: 530 }),
    [route],
  );
  const refCargoTariffs = useMemo<CargoTariffsPayload>(
    () => (route ? getReferenceCargoTariffs(route.distKm) : { general: 1.0, express: 1.72, cold_chain: 2.15 }),
    [route],
  );

  const savedCargoTariffs = useMemo<CargoTariffsPayload | null>(() => {
    const map = worldIntel?.intel?.cargoTariffs as Record<string, Partial<CargoTariffsPayload>> | undefined;
    const saved = route ? map?.[route.id] : undefined;
    if (!saved) return null;
    return {
      general: saved.general ?? refCargoTariffs.general,
      express: saved.express ?? refCargoTariffs.express,
      cold_chain: saved.cold_chain ?? refCargoTariffs.cold_chain,
    };
  }, [worldIntel?.intel, route, refCargoTariffs]);

  const [draft, setDraft] = useState(() => ({
    eco: route?.fares.eco ?? ref.eco,
    biz: route?.fares.biz ?? ref.biz,
    first: route?.fares.first ?? ref.first,
  }));

  const [rmPolicy, setLocalRmPolicy] = useState<RmPolicy>(route?.rmPolicy ?? 'balanced');
  const [overbookingPct, setLocalOverbooking] = useState<OverbookingPct>(route?.overbookingPct ?? 0);
  const [cargoTariffs, setLocalCargoTariffs] = useState<CargoTariffsPayload>(
    () => savedCargoTariffs ?? refCargoTariffs,
  );
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!worldIntel?.intel) requestWorldIntel();
  }, [worldIntel?.intel, requestWorldIntel]);

  useEffect(() => {
    if (!route) return;
    setDraft({
      eco: route.fares.eco,
      biz: route.fares.biz,
      first: route.fares.first,
    });
    setLocalRmPolicy(route.rmPolicy ?? 'balanced');
    setLocalOverbooking(route.overbookingPct ?? 0);
    setLocalCargoTariffs(savedCargoTariffs ?? refCargoTariffs);
    requestRouteAnalysis(route.id);
  }, [route?.id, savedCargoTariffs, refCargoTariffs, requestRouteAnalysis]);

  useEffect(() => {
    if (!route) return;
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      previewRoute({
        fromCode: route.from,
        toCode: route.to,
        typeId: assignedMeta.typeId,
        freq: assignedMeta.freq,
        engineId: assignedMeta.engineId,
        fares: draft,
      });
    }, 60);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [route, draft, assignedMeta, previewRoute]);

  if (!route) {
    return (
      <div className="modal-card">
        <div className="modal-head">
          <h3>{t('editFares')}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={15} />
          </button>
        </div>
        <div className="muted small">{lang === 'tr' ? 'Rota bulunamadı.' : 'Route not found.'}</div>
        <div className="modal-foot">
          <button type="button" className="btn primary" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    );
  }

  const fromAp = AIRPORT_MAP[route.from];
  const toAp = AIRPORT_MAP[route.to];
  const acType = AIRCRAFT_MAP[assignedMeta.typeId];
  const isCargoOnly = !!acType?.isFreighter;
  const hsr = getHsrCorridor(route.from, route.to);

  const isPreviewFresh =
    routePreview &&
    routePreview.fromCode === route.from &&
    routePreview.toCode === route.to;
  const preview = isPreviewFresh ? routePreview.preview : null;
  const estimate = isPreviewFresh ? routePreview.estimate : null;

  const analysisPayload =
    routeAnalysis && routeAnalysis.routeId === route.id ? routeAnalysis.analysis : null;
  const rawLeakage: MarketLeakageBreakdown | null =
    (analysisPayload?.leakage as MarketLeakageBreakdown | null | undefined) ??
    route.lastDayStats.leakage ??
    null;
  const leakage: MarketLeakageBreakdown | null = useMemo(() => {
    if (!rawLeakage) return null;
    const carriedPax = Math.max(
      0,
      Math.round(
        route.lastDayStats.directPax ||
          (route.lastDayStats.ecoPax ?? 0) + (route.lastDayStats.bizPax ?? 0) + (route.lastDayStats.firstPax ?? 0),
      ),
    );
    const capSum =
      rawLeakage.captured.directLocal +
      rawLeakage.captured.ownHubFeed +
      rawLeakage.captured.allianceFeed +
      rawLeakage.captured.contractBlock;
    if (capSum > 0 || carriedPax <= 0) return rawLeakage;
    const tam = Math.max(carriedPax, rawLeakage.totalAddressableMarket || carriedPax);
    const direct = Math.min(tam, carriedPax);
    const remain = Math.max(0, tam - direct);
    const origLeakedSum =
      rawLeakage.leaked.nonstopRivals +
      rawLeakage.leaked.oneStopRivalHubs +
      rawLeakage.leaked.siblingCatchment +
      rawLeakage.leaked.highSpeedRail +
      rawLeakage.leaked.pricedOutOrSpilled;
    const scale = origLeakedSum > 0 ? remain / origLeakedSum : 0;
    const nonstopRivals = origLeakedSum > 0 ? Math.round(rawLeakage.leaked.nonstopRivals * scale) : 0;
    const oneStopRivalHubs = origLeakedSum > 0 ? Math.round(rawLeakage.leaked.oneStopRivalHubs * scale) : 0;
    const siblingCatchment = origLeakedSum > 0 ? Math.round(rawLeakage.leaked.siblingCatchment * scale) : 0;
    const highSpeedRail = origLeakedSum > 0 ? Math.round(rawLeakage.leaked.highSpeedRail * scale) : 0;
    const pricedOutOrSpilled = Math.max(
      0,
      remain - (nonstopRivals + oneStopRivalHubs + siblingCatchment + highSpeedRail),
    );
    return {
      ...rawLeakage,
      totalAddressableMarket: tam,
      captured: {
        ...rawLeakage.captured,
        directLocal: direct,
      },
      leaked: {
        nonstopRivals,
        oneStopRivalHubs,
        siblingCatchment,
        highSpeedRail,
        pricedOutOrSpilled,
      },
    };
  }, [rawLeakage, route.lastDayStats]);

  // Booking-curve RM policy preview effect
  const rmEffects = computeRmPolicyEffects(
    rmPolicy,
    overbookingPct,
    route.lastDayStats.capacity || acType?.maxSeats || 180,
    preview?.estPax.total ?? estimate?.breakdown.pax ?? Math.round((acType?.maxSeats || 180) * 0.78),
    Math.round(draft.eco || ref.eco),
  );

  // Multi-class cargo tariff elasticity evaluation ($/kg)
  const coldChainIds = useMemo(
    () => (Array.isArray(worldIntel?.intel?.coldChainAircraftIds) ? (worldIntel.intel.coldChainAircraftIds as string[]) : []),
    [worldIntel?.intel],
  );
  const routeHasColdChainKit = assignedMeta.aircraftIds.some((id) => coldChainIds.includes(id));

  const baseCargoRev = estimate?.breakdown.cargoRev ?? route.lastDayStats.cargoRev ?? 0;
  const baseCargoDemand = estimate?.cargoDemandTon ?? route.lastDayStats.cargoTonCarried ?? 20;
  const cargoCapTon = route.lastDayStats.cargoTonCap || (acType?.cargoTon ?? 8) * assignedMeta.freq;

  const cargoSplit = useMemo(() => {
    if (!fromAp || !toAp) {
      return { generalTon: baseCargoDemand * 0.55, expressTon: baseCargoDemand * 0.3, coldChainTon: baseCargoDemand * 0.15, totalTon: baseCargoDemand };
    }
    return segmentCargoDemand(
      baseCargoDemand,
      fromAp as unknown as Parameters<typeof segmentCargoDemand>[1],
      toAp as unknown as Parameters<typeof segmentCargoDemand>[2],
      route.distKm,
    );
  }, [baseCargoDemand, fromAp, toAp, route.distKm]);

  const rivalsCount = (preview?.rivals ?? estimate?.rivals ?? []).length;
  const multiCargoEval = useMemo(
    () =>
      evaluateMultiClassCargo({
        demand: cargoSplit,
        capacityTon: cargoCapTon,
        distKm: route.distKm,
        freq: assignedMeta.freq,
        tariffs: cargoTariffs,
        hasColdChainKit: routeHasColdChainKit,
        rivalsCount,
      }),
    [cargoSplit, cargoCapTon, route.distKm, assignedMeta.freq, cargoTariffs, routeHasColdChainKit, rivalsCount],
  );

  const cargoDeltaRev = multiCargoEval.revenueUsd.total - baseCargoRev;

  const baseProfit = estimate?.expected ?? route.lastDayStats.profit ?? 0;
  const rmRevAdj = isCargoOnly
    ? 0
    : Math.round(
        ((estimate?.breakdown.ecoRev ?? 0) + (estimate?.breakdown.premRev ?? 0)) *
          (rmEffects.yieldMult * rmEffects.demandMult - 1) -
          rmEffects.deniedBoardingCompUsd,
      );
  const adjustedProfit = baseProfit + cargoDeltaRev + rmRevAdj;
  const baseRev =
    preview?.estRev ??
    ((estimate?.breakdown.ecoRev ?? 0) +
      (estimate?.breakdown.premRev ?? 0) +
      (estimate?.breakdown.ancRev ?? 0) +
      baseCargoRev);
  const adjustedRev = baseRev + cargoDeltaRev + rmRevAdj;

  const estPaxTotal = preview?.estPax.total ?? estimate?.breakdown.pax ?? 0;
  const marketSharePct = preview?.marketSharePct ?? estimate?.marketSharePct ?? 0;
  const rivals = preview?.rivals ?? estimate?.rivals ?? [];

  const handleReset = () => {
    setDraft({ eco: ref.eco, biz: ref.biz, first: ref.first });
    setLocalRmPolicy('balanced');
    setLocalOverbooking(0);
    setLocalCargoTariffs(refCargoTariffs);
  };

  const handleSave = () => {
    updateFares(route.id, draft);
    if (!isCargoOnly) {
      setRmPolicy(route.id, rmPolicy, overbookingPct);
    }
    setCargoTariffs(route.id, cargoTariffs);
    toast(t('fareUpdated'), 'ok');
    onClose();
  };

  const fareRatioBadge = (val: number, refVal: number) => {
    const diff = Math.round(((val - refVal) / Math.max(1, refVal)) * 100);
    if (diff === 0) return <span className="tag mono">REF</span>;
    return (
      <span className={`tag mono ${diff > 15 ? 'low' : diff < -10 ? 'green' : 'blue'}`}>
        {diff > 0 ? '+' : ''}
        {diff}%
      </span>
    );
  };

  return (
    <div className="modal-card cabin-modal" style={{ maxWidth: 680 }}>
      <div className="modal-head">
        <h3>
          {t('editFares')}: <span className="mono">{route.from} ↔ {route.to}</span>
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>

      <p className="muted small mono" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <span>
          {fromAp?.city ?? route.from} – {toAp?.city ?? route.to} · {fmtDist(route.distKm, lang)}
        </span>
        <span className="tag">{acType?.name ?? assignedMeta.typeId}</span>
        <span className="tag blue">{assignedMeta.freq}x/{t('dayLabel')}</span>
      </p>

      {/* High-Speed Rail Competition Warning Badge */}
      {hsr && (
        <div
          className="warn-strip small"
          data-testid="hsr-warning-badge"
          style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <TrainFront size={14} style={{ flexShrink: 0 }} />
            <span>
              {lang === 'tr'
                ? `Hızlı Tren (YHT/HSR) Rekabeti: ${Math.floor(hsr.railMinutes / 60)}sa ${hsr.railMinutes % 60}dk`
                : `High-Speed Rail Competition: ${Math.floor(hsr.railMinutes / 60)}h ${hsr.railMinutes % 60}m door-to-door`}
            </span>
          </span>
          <span className="row-gap mono">
            <span className="tag amber">${hsr.railFareUsd}</span>
            <span className="tag">{hsr.railFreqPerDay}x/{t('dayLabel')}</span>
          </span>
        </div>
      )}

      {!isCargoOnly && (
        <>
          <div className="slider-group">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ gridTemplateColumns: '122px 64px 1fr 48px' }}>
                <span>{t('ecoFare')}</span>
                <b className="mono">${draft.eco}</b>
                <input
                  type="range"
                  min={Math.round(ref.eco * 0.4)}
                  max={Math.round(ref.eco * 2.0)}
                  value={draft.eco}
                  onChange={(e) => setDraft((p) => ({ ...p, eco: Number(e.target.value) }))}
                />
                {fareRatioBadge(draft.eco, ref.eco)}
              </label>
              <div className="muted mono" style={{ fontSize: 10 }}>
                {t('refFare')}: ${ref.eco} · {lang === 'tr' ? 'Tahmini' : 'Est.'}{' '}
                {fmtNum(preview?.estPax.eco ?? estimate?.breakdown.ecoPax ?? 0)} pax
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ gridTemplateColumns: '122px 64px 1fr 48px' }}>
                <span>{t('bizFare')}</span>
                <b className="mono">${draft.biz}</b>
                <input
                  type="range"
                  min={Math.round(ref.biz * 0.45)}
                  max={Math.round(ref.biz * 2.0)}
                  value={draft.biz}
                  onChange={(e) => setDraft((p) => ({ ...p, biz: Number(e.target.value) }))}
                />
                {fareRatioBadge(draft.biz, ref.biz)}
              </label>
              <div className="muted mono" style={{ fontSize: 10 }}>
                {t('refFare')}: ${ref.biz} · {lang === 'tr' ? 'Tahmini' : 'Est.'}{' '}
                {fmtNum(preview?.estPax.biz ?? estimate?.breakdown.bizPax ?? 0)} pax
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ gridTemplateColumns: '122px 64px 1fr 48px' }}>
                <span>{t('firstFare')}</span>
                <b className="mono">${draft.first}</b>
                <input
                  type="range"
                  min={Math.round(ref.first * 0.45)}
                  max={Math.round(ref.first * 2.0)}
                  value={draft.first}
                  onChange={(e) => setDraft((p) => ({ ...p, first: Number(e.target.value) }))}
                />
                {fareRatioBadge(draft.first, ref.first)}
              </label>
              <div className="muted mono" style={{ fontSize: 10 }}>
                {t('refFare')}: ${ref.first} · {lang === 'tr' ? 'Tahmini' : 'Est.'}{' '}
                {fmtNum(preview?.estPax.first ?? estimate?.breakdown.firstPax ?? 0)} pax
              </div>
            </div>
          </div>

          {/* Booking-Curve RM Policy & Overbooking Controls */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.35fr 1fr',
              gap: 8,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              borderRadius: 5,
              padding: '8px 10px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="cfg-lbl">
                {lang === 'tr' ? 'Rezervasyon Eğrisi (RM)' : 'Booking-Curve RM Policy'}
              </span>
              <div className="seg-switch compact full">
                {(
                  [
                    { id: 'yield', label: lang === 'tr' ? 'Getiri' : 'Yield' },
                    { id: 'balanced', label: lang === 'tr' ? 'Dengeli' : 'Balanced' },
                    { id: 'load', label: lang === 'tr' ? 'Doluluk' : 'Load' },
                  ] as Array<{ id: RmPolicy; label: string }>
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={rmPolicy === p.id ? 'active' : ''}
                    onClick={() => setLocalRmPolicy(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="cfg-lbl">
                {lang === 'tr' ? 'Aşırı Satış (Overbook)' : 'Overbooking'}
              </span>
              <div className="seg-switch compact full">
                {([0, 2, 5] as OverbookingPct[]).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={overbookingPct === pct ? 'active' : ''}
                    onClick={() => setLocalOverbooking(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div
              className="mono small muted"
              style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}
            >
              <span>
                {lang === 'tr' ? 'Getiri' : 'Yield'}: <b>×{rmEffects.yieldMult.toFixed(2)}</b> ·{' '}
                {lang === 'tr' ? 'Talep' : 'Demand'}: <b>×{rmEffects.demandMult.toFixed(2)}</b>
              </span>
              <span className={rmEffects.deniedBoardingCompUsd > 0 ? 'amber-txt' : ''}>
                {lang === 'tr' ? 'DB Tazm. Riski' : 'Denied Boarding Risk'}:{' '}
                <b>{fmtCompactMoney(rmEffects.deniedBoardingCompUsd)}/d</b>
              </span>
            </div>
          </div>
        </>
      )}

      {/* Multi-Class Cargo Tariff Sliders ($/kg) */}
      <div
        style={{
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
          borderRadius: 5,
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div className="lf-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: 11.2 }}>
            <Package size={13} />
            {lang === 'tr' ? 'Çok Sınıflı Kargo Tarifeleri ($/kg)' : 'Multi-Class Cargo Tariffs ($/kg)'}
          </span>
          <span className={`tag mono ${routeHasColdChainKit ? 'green' : 'amber'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Snowflake size={10} />
            {routeHasColdChainKit
              ? lang === 'tr' ? 'Cold-Chain ULD Hazır' : 'Cold-Chain Ready'
              : lang === 'tr' ? 'Soğuk Zincir Kiti Yok' : 'No Cold-Chain Kit'}
          </span>
        </div>

        {/* General Freight */}
        <div className="slider-group" style={{ gap: 5 }}>
          <label style={{ gridTemplateColumns: '126px 68px 1fr 70px', fontSize: 11 }}>
            <span>{lang === 'tr' ? 'Genel Kargo' : 'General Freight'}</span>
            <b className="mono">${cargoTariffs.general.toFixed(2)}/kg</b>
            <input
              type="range"
              min={Math.max(0.1, Math.round(refCargoTariffs.general * 50) / 100)}
              max={Math.round(refCargoTariffs.general * 200) / 100}
              step={0.02}
              value={cargoTariffs.general}
              onChange={(e) => setLocalCargoTariffs((p) => ({ ...p, general: Number(e.target.value) }))}
              aria-label="General Freight Tariff"
            />
            <span className="muted mono" style={{ textAlign: 'right', fontSize: 10 }}>
              {multiCargoEval.carried.generalTon.toFixed(1)}t · {fmtCompactMoney(multiCargoEval.revenueUsd.general)}
            </span>
          </label>

          {/* Express / E-Commerce */}
          <label style={{ gridTemplateColumns: '126px 68px 1fr 70px', fontSize: 11 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Zap size={11} />
              {lang === 'tr' ? 'Ekspres / E-Tic.' : 'Express / E-Com'}
            </span>
            <b className="mono">${cargoTariffs.express.toFixed(2)}/kg</b>
            <input
              type="range"
              min={Math.max(0.15, Math.round(refCargoTariffs.express * 50) / 100)}
              max={Math.round(refCargoTariffs.express * 200) / 100}
              step={0.02}
              value={cargoTariffs.express}
              onChange={(e) => setLocalCargoTariffs((p) => ({ ...p, express: Number(e.target.value) }))}
              aria-label="Express Cargo Tariff"
            />
            <span className="muted mono" style={{ textAlign: 'right', fontSize: 10 }}>
              {multiCargoEval.carried.expressTon.toFixed(1)}t · {fmtCompactMoney(multiCargoEval.revenueUsd.express)}
            </span>
          </label>

          {/* Cold-Chain Pharma / Perishables */}
          <label style={{ gridTemplateColumns: '126px 68px 1fr 70px', fontSize: 11, opacity: routeHasColdChainKit ? 1 : 0.65 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Snowflake size={11} />
              {lang === 'tr' ? 'Soğuk Zincir' : 'Cold-Chain'}
            </span>
            <b className="mono">${cargoTariffs.cold_chain.toFixed(2)}/kg</b>
            <input
              type="range"
              min={Math.max(0.2, Math.round(refCargoTariffs.cold_chain * 50) / 100)}
              max={Math.round(refCargoTariffs.cold_chain * 200) / 100}
              step={0.02}
              value={cargoTariffs.cold_chain}
              onChange={(e) => setLocalCargoTariffs((p) => ({ ...p, cold_chain: Number(e.target.value) }))}
              aria-label="Cold-Chain Tariff"
            />
            <span className="muted mono" style={{ textAlign: 'right', fontSize: 10 }}>
              {multiCargoEval.carried.coldChainTon.toFixed(1)}t · {fmtCompactMoney(multiCargoEval.revenueUsd.cold_chain)}
            </span>
          </label>
        </div>

        <div className="lf-row small mono muted">
          <span>
            {lang === 'tr' ? 'Taşınan' : 'Carried'}:{' '}
            <b>{multiCargoEval.carried.totalTon.toFixed(1)} / {cargoCapTon.toFixed(1)}t</b>{' '}
            ({multiCargoEval.loadPct}%)
          </span>
          <span className={cargoDeltaRev >= 0 ? 'pos' : 'neg'}>
            {lang === 'tr' ? 'Toplam Kargo' : 'Cargo Rev'}: <b>{fmtMoney(multiCargoEval.revenueUsd.total)}</b>
            {cargoDeltaRev !== 0 && ` (${cargoDeltaRev > 0 ? '+' : ''}${fmtCompactMoney(cargoDeltaRev)})`}
          </span>
        </div>
      </div>

      {/* Live Unified Logit Preview */}
      <div className="range-gauge">
        <div className="rg-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>
            {lang === 'tr'
              ? 'CANLI LOGİT KÂRLILIK ÖNİZLEMESİ'
              : 'LIVE UNIFIED LOGIT PREVIEW'}
          </span>
          {routePreview?.loading && <span className="tag blue mono">…</span>}
        </div>
        <div className="kpi-grid mono" style={{ marginBottom: 6 }}>
          <div className="kpi">
            <span className="lbl">{t('estDemand')}</span>
            <b>
              {isCargoOnly
                ? `${multiCargoEval.carried.totalTon.toFixed(1)}t`
                : `${fmtNum(estPaxTotal)} pax`}
            </b>
          </div>
          <div className="kpi">
            <span className="lbl">{t('dailyRev')}</span>
            <b>{fmtCompactMoney(adjustedRev)}</b>
          </div>
          <div className="kpi">
            <span className="lbl">{t('marketShare')}</span>
            <b>{marketSharePct.toFixed(0)}%</b>
          </div>
        </div>

        <div className="rg-cols mono">
          <div className={(estimate?.pessimistic ?? 0) + cargoDeltaRev + rmRevAdj >= 0 ? 'pos' : 'neg'}>
            <small>{t('pessimistic')}</small>
            <b>{fmtCompactMoney((estimate?.pessimistic ?? 0) + cargoDeltaRev + rmRevAdj)}</b>
          </div>
          <div className={`mid ${adjustedProfit >= 0 ? 'pos' : 'neg'}`}>
            <small>{t('expected')}</small>
            <b style={{ display: 'inline-flex', alignItems: 'center', gap: 3, justifyContent: 'center' }}>
              {adjustedProfit >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {adjustedProfit >= 0 ? '+' : ''}
              {fmtCompactMoney(adjustedProfit)}
            </b>
          </div>
          <div className={(estimate?.optimistic ?? 0) + cargoDeltaRev + rmRevAdj >= 0 ? 'pos' : 'neg'}>
            <small>{t('optimistic')}</small>
            <b>{fmtCompactMoney((estimate?.optimistic ?? 0) + cargoDeltaRev + rmRevAdj)}</b>
          </div>
        </div>
      </div>

      {/* Compact Market Capture & Leakage Bar */}
      {leakage && <MarketLeakagePanel leakage={leakage} compact />}

      {/* Rival Price Context */}
      {rivals.length > 0 && (
        <div className="rb-sub">
          <span>{t('rivalsOnRoute')}:</span>
          {rivals.map((rv) => (
            <span
              key={rv.id}
              className="tag mono"
              style={{ borderColor: rv.color, color: rv.color }}
            >
              {rv.iata} {Math.round(rv.priceIndex * 100)}%
              {rv.priceWar ? ` · WAR -${Math.round(rv.priceWar.discount * 100)}%` : ''}
            </span>
          ))}
        </div>
      )}

      <div className="modal-foot">
        <button type="button" className="btn ghost" onClick={handleReset}>
          <RotateCcw size={13} />
          {t('autoPrice')}
        </button>
        <button type="button" className="btn ghost" onClick={onClose}>
          {t('close')}
        </button>
        <button type="button" className="btn primary" onClick={handleSave}>
          {t('applyFares')}
        </button>
      </div>
    </div>
  );
}

export default FareModal;
