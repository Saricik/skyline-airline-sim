import { useEffect, useMemo, useRef, useState } from 'react';
import { Package, RotateCcw, TrendingDown, TrendingUp, X } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP } from '../../data';
import { getReferenceFares } from '../../sim/demand';
import { fmtCompactMoney, fmtDist, fmtMoney, fmtNum } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';

export interface FareModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

export function FareModal({ payload, onClose }: FareModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const routePreview = useSimStore((s) => s.routePreview);
  const previewRoute = useSimStore((s) => s.previewRoute);
  const updateFares = useSimStore((s) => s.updateFares);
  const toast = useSimStore((s) => s.toast);

  const routeId = (payload?.routeId as string) || '';
  const route = useMemo(
    () => gameState?.routes.find((r) => r.id === routeId) ?? null,
    [gameState?.routes, routeId],
  );

  // Detect primary aircraft assigned to this route for realistic preview
  const assignedMeta = useMemo(() => {
    if (!gameState || !route) return { typeId: 'a320neo', freq: 1, engineId: undefined as string | undefined };
    let totalFreq = 0;
    let firstTypeId = 'a320neo';
    let firstEngineId: string | undefined;
    for (const ac of gameState.fleet) {
      for (const asg of ac.assignments) {
        if (asg.routeId === route.id) {
          if (totalFreq === 0) {
            firstTypeId = ac.typeId;
            firstEngineId = ac.engineId;
          }
          totalFreq += asg.freqPerDay;
        }
      }
    }
    return {
      typeId: firstTypeId,
      freq: Math.max(0.5, totalFreq || 1),
      engineId: firstEngineId,
    };
  }, [gameState, route]);

  const ref = useMemo(
    () => (route ? getReferenceFares(route.distKm) : { eco: 120, biz: 310, first: 530 }),
    [route],
  );

  const [draft, setDraft] = useState(() => ({
    eco: route?.fares.eco ?? ref.eco,
    biz: route?.fares.biz ?? ref.biz,
    first: route?.fares.first ?? ref.first,
  }));

  // Cargo tariff multiplier (60% to 180% of baseline market cargo yield)
  const [cargoTariffPct, setCargoTariffPct] = useState<number>(100);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!route) return;
    setDraft({
      eco: route.fares.eco,
      biz: route.fares.biz,
      first: route.fares.first,
    });
    setCargoTariffPct(100);
  }, [route?.id]);

  // Unified logit profitability preview via Worker (matching simulateDay economics!)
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

  const isPreviewFresh =
    routePreview &&
    routePreview.fromCode === route.from &&
    routePreview.toCode === route.to;
  const preview = isPreviewFresh ? routePreview.preview : null;
  const estimate = isPreviewFresh ? routePreview.estimate : null;

  // Cargo tariff elasticity calculation relative to unified logit baseline
  const baseCargoRev = estimate?.breakdown.cargoRev ?? route.lastDayStats.cargoRev ?? 0;
  const baseCargoDemand = estimate?.cargoDemandTon ?? route.lastDayStats.cargoTonCarried ?? 0;
  const tariffMult = cargoTariffPct / 100;
  const refCargoPerKg = Math.round((0.85 + route.distKm * 0.00058) * 100) / 100;
  const effCargoPerKg = Math.round(refCargoPerKg * tariffMult * 100) / 100;
  // Mild logit elasticity: raising tariff lowers captured cargo tons smoothly
  const cargoDemandElasticity = Math.max(0.25, Math.min(1.4, Math.exp(-1.55 * (tariffMult - 1.0))));
  const estCargoRev = Math.round(baseCargoRev * tariffMult * cargoDemandElasticity);
  const cargoDeltaRev = estCargoRev - baseCargoRev;

  const baseProfit = estimate?.expected ?? route.lastDayStats.profit ?? 0;
  const adjustedProfit = baseProfit + cargoDeltaRev;
  const baseRev =
    preview?.estRev ??
    ((estimate?.breakdown.ecoRev ?? 0) +
      (estimate?.breakdown.premRev ?? 0) +
      (estimate?.breakdown.ancRev ?? 0) +
      baseCargoRev);
  const adjustedRev = baseRev + cargoDeltaRev;

  const estPaxTotal = preview?.estPax.total ?? estimate?.breakdown.pax ?? 0;
  const marketSharePct = preview?.marketSharePct ?? estimate?.marketSharePct ?? 0;
  const rivals = preview?.rivals ?? estimate?.rivals ?? [];

  const handleReset = () => {
    setDraft({ eco: ref.eco, biz: ref.biz, first: ref.first });
    setCargoTariffPct(100);
  };

  const handleSave = () => {
    updateFares(route.id, draft);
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
    <div className="modal-card wide-modal">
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

      {!isCargoOnly && (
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
              {t('refFare')}: ${ref.eco} · {lang === 'tr' ? 'Tahmini' : 'Est.'} {fmtNum(preview?.estPax.eco ?? estimate?.breakdown.ecoPax ?? 0)} pax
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
              {t('refFare')}: ${ref.biz} · {lang === 'tr' ? 'Tahmini' : 'Est.'} {fmtNum(preview?.estPax.biz ?? estimate?.breakdown.bizPax ?? 0)} pax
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
              {t('refFare')}: ${ref.first} · {lang === 'tr' ? 'Tahmini' : 'Est.'} {fmtNum(preview?.estPax.first ?? estimate?.breakdown.firstPax ?? 0)} pax
            </div>
          </div>
        </div>
      )}

      {/* Cargo Tariff Slider */}
      <div
        style={{
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
          borderRadius: 5,
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
        }}
      >
        <div className="lf-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: 11.2 }}>
            <Package size={13} />
            {lang === 'tr' ? 'Kargo Tarife Çarpanı' : 'Cargo Tariff Slider'}
            <span className="tag cargo mono">{cargoTariffPct}%</span>
          </span>
          <span className="mono small">
            <b>${effCargoPerKg.toFixed(2)}/kg</b>{' '}
            <span className="muted">(Ref ${refCargoPerKg.toFixed(2)})</span>
          </span>
        </div>
        <input
          type="range"
          min={60}
          max={180}
          step={5}
          value={cargoTariffPct}
          onChange={(e) => setCargoTariffPct(Number(e.target.value))}
          aria-label="Cargo Tariff"
        />
        <div className="lf-row small mono muted">
          <span>
            {lang === 'tr' ? 'Talep' : 'Demand'}:{' '}
            <b>{(baseCargoDemand * cargoDemandElasticity).toFixed(1)}t</b>
          </span>
          <span className={cargoDeltaRev >= 0 ? 'pos' : 'neg'}>
            {lang === 'tr' ? 'Kargo Geliri' : 'Cargo Rev'}: <b>{fmtMoney(estCargoRev)}</b>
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
            <b>{isCargoOnly ? `${(baseCargoDemand * cargoDemandElasticity).toFixed(1)}t` : `${fmtNum(estPaxTotal)} pax`}</b>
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
          <div className={(estimate?.pessimistic ?? 0) + cargoDeltaRev >= 0 ? 'pos' : 'neg'}>
            <small>{t('pessimistic')}</small>
            <b>{fmtCompactMoney((estimate?.pessimistic ?? 0) + cargoDeltaRev)}</b>
          </div>
          <div className={`mid ${adjustedProfit >= 0 ? 'pos' : 'neg'}`}>
            <small>{t('expected')}</small>
            <b style={{ display: 'inline-flex', alignItems: 'center', gap: 3, justifyContent: 'center' }}>
              {adjustedProfit >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {adjustedProfit >= 0 ? '+' : ''}
              {fmtCompactMoney(adjustedProfit)}
            </b>
          </div>
          <div className={(estimate?.optimistic ?? 0) + cargoDeltaRev >= 0 ? 'pos' : 'neg'}>
            <small>{t('optimistic')}</small>
            <b>{fmtCompactMoney((estimate?.optimistic ?? 0) + cargoDeltaRev)}</b>
          </div>
        </div>
      </div>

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
