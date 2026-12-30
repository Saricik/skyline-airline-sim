import { useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  GitBranch,
  SlidersHorizontal,
  TrainFront,
  Trash2,
  X,
} from 'lucide-react';
import { AIRPORT_MAP, getHsrCorridor } from '../../data';
import { computeRmPolicyEffects } from '../../sim/accounting';
import type {
  CorridorBreakdown,
  MarketLeakageBreakdown,
  OverbookingPct,
  RivalOnPair,
  RmPolicy,
  RouteDayStats,
} from '../../sim/types';
import { fmtCompactMoney, fmtDist, fmtMoney, fmtNum } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import { MarketLeakagePanel } from '../inspectors/MarketLeakagePanel';

export interface RouteAnalysisModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

interface WaterfallBar {
  label: string;
  value: number;
  kind: 'rev' | 'cost' | 'net';
}

function WaterfallChart({ bars }: { bars: WaterfallBar[] }) {
  const maxAbs = Math.max(1000, ...bars.map((b) => Math.abs(b.value)));
  const w = 520;
  const h = 230;
  const padL = 8;
  const padR = 8;
  const padT = 18;
  const padB = 56;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const zeroY = padT + plotH * 0.56;
  const scalePos = (plotH * 0.52) / maxAbs;
  const scaleNeg = (plotH * 0.42) / maxAbs;
  const step = plotW / Math.max(1, bars.length);
  const bw = Math.max(14, Math.min(34, step * 0.68));

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="wf-canvas"
      style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-subtle)' }}
      role="img"
      aria-label="Route profitability waterfall chart"
    >
      <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1} />
      {bars.map((b, i) => {
        const cx = padL + i * step + step / 2;
        const x = cx - bw / 2;
        const isPos = b.value >= 0;
        const barH = Math.max(2, Math.abs(b.value) * (isPos ? scalePos : scaleNeg));
        const y = isPos ? zeroY - barH : zeroY;

        let fill = 'var(--accent)';
        if (b.kind === 'rev') fill = 'var(--green)';
        else if (b.kind === 'cost') fill = 'var(--red)';
        else fill = isPos ? 'var(--green)' : 'var(--red)';

        const textY = isPos ? y - 4 : y + barH + 10;

        return (
          <g key={b.label}>
            {b.kind === 'net' && (
              <rect x={x - 3} y={padT - 6} width={bw + 6} height={plotH + 10} fill="var(--accent-soft)" rx={3} />
            )}
            <rect x={x} y={y} width={bw} height={barH} rx={2} fill={fill} opacity={b.kind === 'net' ? 1 : 0.88} />
            <text
              x={cx}
              y={Math.min(h - padB + 4, Math.max(11, textY))}
              textAnchor="middle"
              fill={isPos ? 'var(--green)' : 'var(--red)'}
              fontSize={8.5}
              fontWeight={700}
              fontFamily="Consolas, monospace"
            >
              {b.value >= 0 ? '+' : ''}
              {fmtCompactMoney(b.value)}
            </text>
            <text
              x={cx}
              y={h - padB + 20}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize={8}
              fontWeight={600}
              transform={`rotate(-22, ${cx}, ${h - padB + 20})`}
            >
              {b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function RouteAnalysisModal({ payload, onClose }: RouteAnalysisModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const routeAnalysis = useSimStore((s) => s.routeAnalysis);
  const routePreview = useSimStore((s) => s.routePreview);
  const requestRouteAnalysis = useSimStore((s) => s.requestRouteAnalysis);
  const previewRoute = useSimStore((s) => s.previewRoute);
  const setRmPolicy = useSimStore((s) => s.setRmPolicy);
  const openModal = useSimStore((s) => s.openModal);
  const closeRoute = useSimStore((s) => s.closeRoute);

  const routeId = (payload?.routeId as string) || '';
  const route = useMemo(
    () => gameState?.routes.find((r) => r.id === routeId) ?? null,
    [gameState?.routes, routeId],
  );

  useEffect(() => {
    if (!route) return;
    requestRouteAnalysis(route.id);
    previewRoute({
      fromCode: route.from,
      toCode: route.to,
      fares: route.fares,
    });
  }, [route?.id, route?.from, route?.to, requestRouteAnalysis, previewRoute]);

  if (!route) {
    return (
      <div className="modal-card">
        <div className="modal-head">
          <h3>{t('chartAnalysisTitle')}</h3>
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
  const hsr = getHsrCorridor(route.from, route.to);
  const st: Partial<RouteDayStats> = route.lastDayStats || {};
  const hasActive = (st.capacity || 0) > 0 || (st.cargoTonCap || 0) > 0;

  const freshEst =
    routePreview &&
    routePreview.fromCode === route.from &&
    routePreview.toCode === route.to
      ? routePreview.estimate
      : null;
  const estBd: Partial<CorridorBreakdown> = freshEst?.breakdown ?? {};
  const data = hasActive ? st : estBd;

  const actualLF = hasActive ? (st.loadFactor ?? 0) : (estBd.lf ?? 0);
  const breakEvenLF = hasActive ? (st.breakEvenLF ?? estBd.breakEvenLF ?? 0) : (estBd.breakEvenLF ?? 0);
  const lfGap = actualLF - breakEvenLF;

  const ecoRev = data.ecoRev ?? 0;
  const premRev = data.premRev ?? 0;
  const cargoRev = data.cargoRev ?? 0;
  const ancRev = (hasActive ? st.ancillaryRev : estBd.ancRev) ?? 0;
  const fuelCost = data.fuelCost ?? 0;
  const airportCost =
    (data.airportCost ?? 0) + (data.atcCost ?? 0) + (data.deicingCost ?? 0) + (data.curfewCost ?? 0);
  const crewCost = data.crewCost ?? 0;
  const maintCost = data.maintCost ?? 0;
  const amenityCost = data.amenityCost ?? 0;
  const leaseAlloc = data.leaseAlloc ?? 0;
  const delayComp = data.delayCompCost ?? 0;
  const netProfit = data.profit ?? 0;

  const rawWaterfallBars: WaterfallBar[] = [
    { label: t('wfEcoRev'), value: ecoRev, kind: 'rev' },
    { label: t('wfPremRev'), value: premRev, kind: 'rev' },
    { label: t('wfCargoRev'), value: cargoRev, kind: 'rev' },
    { label: t('wfAncRev'), value: ancRev, kind: 'rev' },
    { label: t('wfFuel'), value: -fuelCost, kind: 'cost' },
    { label: t('wfAirport'), value: -airportCost, kind: 'cost' },
    { label: t('wfCrew'), value: -crewCost, kind: 'cost' },
    { label: t('wfMaint'), value: -maintCost, kind: 'cost' },
    { label: t('wfAmenity'), value: -amenityCost, kind: 'cost' },
    { label: t('wfLease'), value: -leaseAlloc, kind: 'cost' },
    { label: t('wfDelay'), value: -delayComp, kind: 'cost' },
    { label: t('wfNet'), value: netProfit, kind: 'net' },
  ];
  const waterfallBars = rawWaterfallBars.filter(
    (b) => b.kind === 'net' || Math.abs(b.value) > 0 || [t('wfEcoRev'), t('wfFuel'), t('wfAirport')].includes(b.label),
  );

  const ecoPax = hasActive ? (st.ecoPax ?? 0) : (estBd.ecoPax ?? 0);
  const bizPax = hasActive ? (st.bizPax ?? 0) : (estBd.bizPax ?? 0);
  const firstPax = hasActive ? (st.firstPax ?? 0) : (estBd.firstPax ?? 0);
  const paxTotal = Math.max(0, ecoPax + bizPax + firstPax);

  const bP = st.bizSegPax ?? 0;
  const tP = st.tourSegPax ?? 0;
  const cP = st.connectPax ?? 0;
  const segTot = Math.max(1, bP + tP + cP);

  const analysisPayload =
    routeAnalysis && routeAnalysis.routeId === route.id ? routeAnalysis.analysis : null;
  const rivals: RivalOnPair[] =
    (Array.isArray(analysisPayload?.rivals) ? (analysisPayload.rivals as RivalOnPair[]) : null) ??
    freshEst?.rivals ??
    routePreview?.preview?.rivals ??
    [];
  const rawLeakage: MarketLeakageBreakdown | null =
    (analysisPayload?.leakage as MarketLeakageBreakdown | null | undefined) ??
    st.leakage ??
    null;
  const leakage: MarketLeakageBreakdown | null = (() => {
    if (!rawLeakage) return null;
    const carriedPax = Math.max(
      0,
      Math.round(st.directPax || (st.ecoPax ?? 0) + (st.bizPax ?? 0) + (st.firstPax ?? 0)),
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
  })();

  const rmPolicy: RmPolicy = route.rmPolicy ?? 'balanced';
  const overbookingPct: OverbookingPct = route.overbookingPct ?? 0;
  const rmEffects = computeRmPolicyEffects(
    rmPolicy,
    overbookingPct,
    st.capacity || 180,
    paxTotal || freshEst?.breakdown.pax || 140,
    route.fares.eco,
  );

  const hubTransfersFrom = gameState?.lastHubTransfers?.[route.from] ?? 0;
  const hubTransfersTo = gameState?.lastHubTransfers?.[route.to] ?? 0;

  const refFares = freshEst?.refFares;
  const playerPriceRatio = refFares
    ? Math.round((route.fares.eco / Math.max(1, refFares.eco)) * 100)
    : 100;

  const diags: Array<{ key: string; label: string; kind: string }> = [];
  if (netProfit < 0) {
    if (actualLF < breakEvenLF) diags.push({ key: 'lf', label: t('diagLowLF'), kind: 'amber' });
    if (fuelCost > (ecoRev + premRev) * 0.48) diags.push({ key: 'fuel', label: t('diagFuel'), kind: 'low' });
    if (airportCost > (ecoRev + premRev) * 0.28) diags.push({ key: 'ap', label: t('diagAirport'), kind: 'amber' });
    if (delayComp > 1000) diags.push({ key: 'dl', label: t('diagDelay'), kind: 'low' });
    if ((data.curfewCost ?? 0) > 0) diags.push({ key: 'cf', label: t('diagCurfew'), kind: 'amber' });
    if (rivals.some((rv) => rv.priceWar)) diags.push({ key: 'pw', label: t('diagPriceWar'), kind: 'low' });
  }

  return (
    <div className="modal-card cabin-modal">
      <div className="modal-head">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span>{t('chartAnalysisTitle')}:</span>
          <span className="mono">
            {route.from} ↔ {route.to}
          </span>
          {!hasActive && (
            <span className="tag amber">{lang === 'tr' ? 'Tahmini Model' : 'Projected'}</span>
          )}
          {hsr && (
            <span className="tag amber mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <TrainFront size={11} />
              HSR {Math.floor(hsr.railMinutes / 60)}h{hsr.railMinutes % 60}m
            </span>
          )}
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>

      {/* HSR Competition Warning */}
      {hsr && (
        <div className="warn-strip small" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <TrainFront size={14} style={{ flexShrink: 0 }} />
            <span>
              {lang === 'tr'
                ? `Hızlı Tren (YHT/HSR) Rekabeti aktif — tren ${Math.floor(hsr.railMinutes / 60)}sa ${hsr.railMinutes % 60}dk`
                : `High-Speed Rail competing on corridor — ${Math.floor(hsr.railMinutes / 60)}h ${hsr.railMinutes % 60}m`}
            </span>
          </span>
          <span className="row-gap mono">
            <span className="tag amber">${hsr.railFareUsd}</span>
            <span className="tag">{hsr.railFreqPerDay}x/{t('dayLabel')}</span>
          </span>
        </div>
      )}

      {/* Top KPI strip */}
      <div className="skip-kpi-grid mono">
        <div className="kpi">
          <span className="lbl">{t('distance')}</span>
          <b>{fmtDist(route.distKm, lang)}</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('actualLF')}</span>
          <b className={lfGap >= 0 ? 'pos' : 'neg'}>{actualLF}%</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('breakEvenLF')}</span>
          <b>{breakEvenLF}%</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('dailyProfit')}</span>
          <b className={netProfit >= 0 ? 'pos' : 'neg'}>
            {netProfit >= 0 ? '+' : ''}
            {fmtCompactMoney(netProfit)}
          </b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('marketShare')}</span>
          <b>{st.marketShare ?? freshEst?.marketSharePct ?? 0}%</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('otp')}</span>
          <b>{st.otpPct ?? 95}%</b>
        </div>
      </div>

      {/* Market Capture & Leakage Diagnostic Panel */}
      {leakage && <MarketLeakagePanel leakage={leakage} />}

      {/* Booking-Curve RM Policy & Overbooking Inline Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.35fr 1fr',
          gap: 8,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
          borderRadius: 5,
          padding: '7px 10px',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span className="cfg-lbl">
            {lang === 'tr' ? 'Rezervasyon Eğrisi (RM Politikası)' : 'Booking-Curve RM Policy'}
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
                onClick={() => setRmPolicy(route.id, p.id, overbookingPct)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span className="cfg-lbl">
            {lang === 'tr' ? 'Aşırı Satış (Overbooking)' : 'Overbooking'}
          </span>
          <div className="seg-switch compact full">
            {([0, 2, 5] as OverbookingPct[]).map((pct) => (
              <button
                key={pct}
                type="button"
                className={overbookingPct === pct ? 'active' : ''}
                onClick={() => setRmPolicy(route.id, rmPolicy, pct)}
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
            {lang === 'tr' ? 'Getiri' : 'Yield'} <b>×{rmEffects.yieldMult.toFixed(2)}</b> ·{' '}
            {lang === 'tr' ? 'Talep' : 'Demand'} <b>×{rmEffects.demandMult.toFixed(2)}</b>
          </span>
          <span className={rmEffects.deniedBoardingCompUsd > 0 ? 'amber-txt' : ''}>
            {lang === 'tr' ? 'DB Tazm. Riski' : 'DB Risk'}: <b>{fmtCompactMoney(rmEffects.deniedBoardingCompUsd)}/d</b>
          </span>
        </div>
      </div>

      {/* Break-Even vs Actual Load Factor Gauge */}
      <div
        style={{
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
          borderRadius: 5,
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div className="lf-row small">
          <span style={{ fontWeight: 700 }}>
            {t('actualLF')} vs. {t('breakEvenLF')}
          </span>
          <span className={`mono ${lfGap >= 0 ? 'pos' : 'neg'}`}>
            {lfGap >= 0 ? '+' : ''}
            {lfGap}% {lang === 'tr' ? 'marj' : 'margin'}
          </span>
        </div>
        <div style={{ position: 'relative', height: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 3 }}>
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, Math.max(0, actualLF))}%`,
              background: lfGap >= 0 ? 'var(--green)' : 'var(--amber)',
              borderRadius: 2,
              transition: 'width 0.25s',
            }}
          />
          {breakEvenLF > 0 && (
            <div
              title={`${t('breakEvenLF')}: ${breakEvenLF}%`}
              style={{
                position: 'absolute',
                top: -3,
                bottom: -3,
                left: `${Math.min(99, Math.max(1, breakEvenLF))}%`,
                width: 2.5,
                background: 'var(--red)',
              }}
            />
          )}
        </div>
        <div className="fare-mini mono" style={{ justifyContent: 'space-between' }}>
          <span>E: <b>{fmtNum(ecoPax)}</b></span>
          <span>B: <b>{fmtNum(bizPax)}</b></span>
          <span>F: <b>{fmtNum(firstPax)}</b></span>
          <span>{lang === 'tr' ? 'Toplam' : 'Total'}: <b>{fmtNum(paxTotal)} pax</b></span>
          {(st.cargoTonCarried ?? 0) > 0 && (
            <span className="tag cargo">{(st.cargoTonCarried ?? 0).toFixed(1)}t {t('catCargo')}</span>
          )}
        </div>
      </div>

      {diags.length > 0 && (
        <div className="diag-row">
          {diags.map((d) => (
            <span key={d.key} className={`tag ${d.kind}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <AlertTriangle size={11} />
              {d.label}
            </span>
          ))}
        </div>
      )}

      <div className="wf-wrap">
        <WaterfallChart bars={waterfallBars} />
      </div>

      <div className="skip-charts-grid">
        <div className="sc-box">
          <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{t('rivalsOnRoute')}</span>
            <span className="mono">{rivals.length}</span>
          </div>
          <div className="ops-subrow mono" style={{ borderLeft: '3px solid var(--accent)' }}>
            <b>{gameState?.airline.iata ?? 'YOU'}</b>
            <span>{lang === 'tr' ? 'Fiyat' : 'Price'}: <b>{playerPriceRatio}%</b></span>
            <span className="tag blue">{t('playerYou')}</span>
          </div>
          {rivals.length === 0 ? (
            <div className="muted small" style={{ padding: '6px 0' }}>
              {t('noRivals')}
            </div>
          ) : (
            rivals.map((rv) => (
              <div className="ops-subrow mono" key={rv.id} style={{ borderLeft: `3px solid ${rv.color}` }}>
                <span>
                  <b>{rv.iata}</b> <span className="muted">{rv.name}</span>
                </span>
                <span>
                  {Math.round(rv.priceIndex * 100)}% · {rv.freq}x
                </span>
                {rv.priceWar ? (
                  <span className="tag low">WAR -{Math.round(rv.priceWar.discount * 100)}%</span>
                ) : (
                  <span className="tag">{t(`strat_${rv.strategy}`)}</span>
                )}
              </div>
            ))
          )}
        </div>

        <div className="sc-box">
          <div className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <GitBranch size={12} />
            {t('segMixTitle')}
          </div>
          <div className="seg-mix" style={{ border: 'none', padding: 0 }}>
            <div className="seg-mix-head mono small">
              <span>{t('segBiz')} {Math.round((bP / segTot) * 100)}%</span>
              <span>{t('segTour')} {Math.round((tP / segTot) * 100)}%</span>
              <span>{t('segTrans')} {Math.round((cP / segTot) * 100)}%</span>
            </div>
            <div className="seg-bar">
              <i className="sb-biz" style={{ width: `${((bP / segTot) * 100).toFixed(1)}%` }} />
              <i className="sb-tour" style={{ width: `${((tP / segTot) * 100).toFixed(1)}%` }} />
              <i className="sb-trans" style={{ width: `${((cP / segTot) * 100).toFixed(1)}%` }} />
            </div>
          </div>
          <div className="ops-subrow mono">
            <span>{route.from} ({fromAp?.city ?? route.from})</span>
            <ArrowRight size={11} className="muted" />
            <span>{hubTransfersFrom} {lang === 'tr' ? 'aktarma' : 'conn'}</span>
          </div>
          <div className="ops-subrow mono">
            <span>{route.to} ({toAp?.city ?? route.to})</span>
            <ArrowRight size={11} className="muted" />
            <span>{hubTransfersTo} {lang === 'tr' ? 'aktarma' : 'conn'}</span>
          </div>
          <div className="muted small mono">
            {t('wfEcoRev')}: {fmtMoney(ecoRev)} · {t('wfPremRev')}: {fmtMoney(premRev)}
          </div>
        </div>
      </div>

      <div className="info-strip small">{t('formulaNote')}</div>

      <div className="modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn danger-ghost"
          onClick={() => {
            closeRoute(route.id);
            onClose();
          }}
        >
          <Trash2 size={13} />
          {t('closeRoute')}
        </button>
        <div className="row-gap" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn ghost"
            onClick={() => openModal('routeStudio', { editRouteId: route.id })}
          >
            <GitBranch size={13} />
            {lang === 'tr' ? 'Filo & Çizelge' : 'Fleet & Timetable'}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => openModal('fare', { routeId: route.id })}
          >
            <SlidersHorizontal size={13} />
            {t('editFares')}
          </button>
          <button type="button" className="btn primary" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteAnalysisModal;
