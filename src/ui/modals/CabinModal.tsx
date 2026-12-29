import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Layers,
  Save,
  Snowflake,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, ENGINE_MAP } from '../../data';
import { renderSeatMap } from '../../art/aircraftArt';
import type { CabinConfig as ArtCabinConfig } from '../../data/types';
import {
  CABIN_OPTS,
  EURO_BIZ_UNITS,
  PREM_ECO_UNITS,
  cabinUsedUnits,
  computeRefitCost,
  computeRefitGroundedDays,
  distanceTemplate,
  effectiveCabinUnits,
  evaluateCabinSpec,
  getDistanceTier,
  lavatoryUnitsDelta,
  normalizeCabin,
} from '../../sim/cabin';
import { getColdChainKitQuote } from '../../sim/cargo';
import { computeAircraftCrewPlan } from '../../sim/crew';
import { computeTakeoffPerformance } from '../../sim/performance';
import {
  computeTurnaroundBreakdown,
  getRouteGateMode,
  getRouteGroundTier,
  roundTripHours,
} from '../../sim/turnaround';
import { SimIndexes } from '../../sim/indexes';
import type {
  AircraftTypeRef,
  CabinConfig,
  CabinTemplate,
  DistanceTier,
  GameState,
  Route,
} from '../../sim/types';
import { fmtCompactMoney, fmtDist, fmtNum } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import type { CabinPayload } from '../../worker/protocol';

export interface CabinModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

type CabinMode = 'inspect' | 'auto_distance' | 'preserve_old';

function toCabinPayload(c: CabinConfig): CabinPayload {
  return {
    eco: c.eco,
    premEco: c.premEco ?? 0,
    biz: c.biz,
    first: c.first,
    euroBiz: !!c.euroBiz,
    lavatories: c.lavatories,
    comfort: c.comfort,
    pitch: c.pitch,
    wifi: c.wifi,
    ife: c.ife,
    power: c.power,
    catering: c.catering,
    baggage: c.baggage,
    templateName: c.templateName,
  };
}

function getMaxAddFreq(
  state: GameState,
  acId: string,
  route: Route,
  replaceRouteId: string | null,
  draft: CabinConfig,
): number {
  const ac = state.fleet.find((x) => x.id === acId);
  const tp = ac ? (AIRCRAFT_MAP[ac.typeId] as unknown as AircraftTypeRef | undefined) : undefined;
  if (!ac || !tp) return 0;

  const indexes = new SimIndexes();
  indexes.rebuild(state);

  const ghTier = getRouteGroundTier(state, route);
  const gateMode = getRouteGateMode(state, indexes, AIRPORT_MAP, route);
  const rtH = roundTripHours(route.distKm, tp, draft, ghTier, gateMode);
  if (rtH <= 0) return 0;

  let usedOther = 0;
  for (const asg of ac.assignments) {
    if (replaceRouteId && asg.routeId === replaceRouteId) continue;
    const r = indexes.getRoute(asg.routeId);
    if (!r) continue;
    const rGh = getRouteGroundTier(state, r);
    const rGate = getRouteGateMode(state, indexes, AIRPORT_MAP, r);
    usedOther += roundTripHours(r.distKm, tp, draft, rGh, rGate) * asg.freqPerDay;
  }

  const avail = 23.6 - usedOther;
  if (avail >= rtH) {
    return Math.min(6, Math.floor(avail / rtH));
  }
  if (usedOther < 0.1 && rtH <= 47.6) {
    return 0.5;
  }
  return 0;
}

export function CabinModal({ payload, onClose }: CabinModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const routePreview = useSimStore((s) => s.routePreview);
  const worldIntel = useSimStore((s) => s.worldIntel);
  const requestWorldIntel = useSimStore((s) => s.requestWorldIntel);
  const installColdChainKit = useSimStore((s) => s.installColdChainKit);
  const updateCabin = useSimStore((s) => s.updateCabin);
  const assignAircraft = useSimStore((s) => s.assignAircraft);
  const moveAircraftRoute = useSimStore((s) => s.moveAircraftRoute);
  const saveCabinTemplate = useSimStore((s) => s.saveCabinTemplate);
  const deleteCabinTemplate = useSimStore((s) => s.deleteCabinTemplate);
  const applyCabinTemplate = useSimStore((s) => s.applyCabinTemplate);
  const previewRoute = useSimStore((s) => s.previewRoute);
  const toast = useSimStore((s) => s.toast);

  const aircraftId = (payload?.aircraftId as string) || '';
  const routeId = (payload?.routeId as string) || null;
  const replaceRouteId = (payload?.replaceRouteId as string) || null;
  const mode: CabinMode = (payload?.mode as CabinMode) || 'inspect';

  const ac = useMemo(
    () => gameState?.fleet.find((x) => x.id === aircraftId) ?? null,
    [gameState?.fleet, aircraftId],
  );
  const tp: AircraftTypeRef | null = ac
    ? ((AIRCRAFT_MAP[ac.typeId] as unknown as AircraftTypeRef) ?? null)
    : null;
  const route = useMemo(
    () => (routeId ? gameState?.routes.find((r) => r.id === routeId) ?? null : null),
    [gameState?.routes, routeId],
  );
  const isFreighter = !!tp?.isFreighter;
  const autoTier: DistanceTier = route ? getDistanceTier(route.distKm) : 'medium';

  const [draft, setDraft] = useState<CabinConfig>(() => {
    if (!tp) {
      return {
        eco: 0,
        biz: 0,
        first: 0,
        lavatories: 2,
        comfort: 'std',
        pitch: 'standard',
        wifi: 'messaging',
        ife: 'byod',
        power: 'usb',
        catering: 'snack',
        baggage: 'standard',
        templateName: '',
      };
    }
    if (mode === 'auto_distance' && route) {
      return distanceTemplate(tp, getDistanceTier(route.distKm));
    }
    return normalizeCabin(ac?.cabin, tp);
  });

  const [selFreq, setSelFreq] = useState<number>(1);
  const [tplName, setTplName] = useState<string>('');
  const [bulkConfirm, setBulkConfirm] = useState<boolean>(false);
  const previewTimerRef = useRef<number | null>(null);

  // Sync draft when switching aircraft/route modal target
  useEffect(() => {
    if (!tp || !ac) return;
    if (mode === 'auto_distance' && route) {
      setDraft(distanceTemplate(tp, getDistanceTier(route.distKm)));
    } else {
      setDraft(normalizeCabin(ac.cabin, tp));
    }
    setBulkConfirm(false);
  }, [ac?.id, route?.id, mode, tp]);

  const maxFreq = useMemo(() => {
    if (!gameState || !ac || !route) return 1;
    return getMaxAddFreq(gameState, ac.id, route, replaceRouteId, draft);
  }, [gameState, ac, route, replaceRouteId, draft]);

  useEffect(() => {
    if (!route) return;
    if (maxFreq === 0.5) {
      setSelFreq(0.5);
    } else if (maxFreq >= 1) {
      setSelFreq((prev) => {
        if (prev < 1) return 1;
        if (prev > Math.floor(maxFreq)) return Math.floor(maxFreq);
        return prev;
      });
    } else {
      setSelFreq(1);
    }
  }, [route, maxFreq]);

  // Debounced live logit route preview when in route-assignment mode
  useEffect(() => {
    if (!route || !tp || !ac) return;
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    previewTimerRef.current = window.setTimeout(() => {
      previewRoute({
        fromCode: route.from,
        toCode: route.to,
        typeId: tp.id,
        freq: selFreq,
        engineId: ac.engineId,
        fares: route.fares,
        cabin: toCabinPayload(draft),
      });
    }, 90);
    return () => {
      if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    };
  }, [route, tp, ac, selFreq, draft, previewRoute]);

  const simIndexes = useMemo(() => {
    if (!gameState) return null;
    const idx = new SimIndexes();
    idx.rebuild(gameState);
    return idx;
  }, [gameState]);

  const distKm = route ? route.distKm : 1800;
  const ev = useMemo(() => (tp ? evaluateCabinSpec(tp, draft, distKm) : null), [tp, draft, distKm]);

  const capU = tp && !isFreighter ? effectiveCabinUnits(tp, draft.pitch) : 1;
  const usedU = tp && !isFreighter ? cabinUsedUnits(draft, tp) : 0;
  const usedPct = isFreighter ? 100 : Math.min(100, Math.round((usedU / Math.max(1, capU)) * 100));
  const lavDelta = tp && !isFreighter ? lavatoryUnitsDelta(draft, tp) : 0;
  const availU = Math.max(1, capU - lavDelta);

  const lavMax = tp ? Math.min(14, Math.max(4, (tp.defaultLavs || 2) + 4)) : 6;
  const lavVal = draft.lavatories ?? tp?.defaultLavs ?? 2;

  const canEuroBiz = !!tp && !isFreighter && tp.category !== 'wide';
  const bizW = canEuroBiz && draft.euroBiz ? EURO_BIZ_UNITS : 2.2;
  const premEcoVal = draft.premEco ?? 0;

  const ecoMax = Math.max(
    draft.eco,
    Math.floor(availU - premEcoVal * PREM_ECO_UNITS - draft.biz * bizW - draft.first * 4.0),
  );
  const premEcoMax = Math.max(
    premEcoVal,
    Math.floor((availU - draft.eco - draft.biz * bizW - draft.first * 4.0) / PREM_ECO_UNITS),
  );
  const bizMax = Math.max(
    draft.biz,
    Math.floor((availU - draft.eco - premEcoVal * PREM_ECO_UNITS - draft.first * 4.0) / bizW),
  );
  const firstMax = Math.max(
    draft.first,
    Math.floor((availU - draft.eco - premEcoVal * PREM_ECO_UNITS - draft.biz * bizW) / 4.0),
  );

  // Refit cost AND Point-of-Decision hangar downtime (1d Euro-Biz curtain move, 2–5d hardware refit)
  const isInitialSetup = !ac?.configured;
  const refitCost =
    !tp || isFreighter || isInitialSetup ? 0 : computeRefitCost(tp, ac?.cabin, draft);
  const groundedDays =
    !tp || isFreighter || isInitialSetup ? 0 : computeRefitGroundedDays(tp, ac?.cabin, draft);

  // Takeoff Runway / Hot-and-High Payload Cap Point-of-Decision check
  const takeoffPerf = useMemo(() => {
    if (!tp || !ac) return null;
    const airportCode = route ? route.from : ac.baseCode || gameState?.airline.hubCode || 'IST';
    const ap = AIRPORT_MAP[airportCode];
    if (!ap) return null;
    const eng = ENGINE_MAP[ac.engineId] ?? null;
    const sectorKm = route ? route.distKm : Math.min(tp.rangeKm * 0.65, 2200);
    return computeTakeoffPerformance(tp, eng, ap, sectorKm);
  }, [tp, ac, route, gameState?.airline.hubCode]);

  const taBreak = useMemo(() => {
    if (!tp || !gameState) return null;
    const ghTier = route ? getRouteGroundTier(gameState, route) : 'standard';
    const gateMode =
      route && simIndexes ? getRouteGateMode(gameState, simIndexes, AIRPORT_MAP, route) : 'contact';
    return computeTurnaroundBreakdown(tp, draft, distKm, ghTier, gateMode);
  }, [tp, gameState, route, simIndexes, draft, distKm]);

  const crewPlan = useMemo(() => {
    if (!ac || !tp || !gameState || !simIndexes) return null;
    const tempAc = { ...ac, cabin: draft };
    return computeAircraftCrewPlan(
      tempAc,
      gameState,
      simIndexes,
      AIRPORT_MAP,
      { [tp.id]: tp },
      route ?? undefined,
      route ? selFreq : 0,
      replaceRouteId ?? undefined,
    );
  }, [ac, tp, gameState, simIndexes, draft, route, selFreq, replaceRouteId]);

  const seatMapHtml = useMemo(() => {
    if (!ac) return '';
    const artCab: ArtCabinConfig = {
      eco: draft.eco,
      premEco: draft.premEco ?? 0,
      biz: draft.biz,
      first: draft.first,
      euroBiz: draft.euroBiz ? draft.biz : 0,
      lavatories: draft.lavatories,
    };
    return renderSeatMap(ac.typeId, artCab, { lang });
  }, [ac, draft, lang]);

  const userTemplates: CabinTemplate[] = useMemo(() => {
    if (!gameState || !tp) return [];
    return (gameState.cabinTemplates || []).filter((u) => u.typeId === tp.id);
  }, [gameState, tp]);

  const sameModelFleet = useMemo(() => {
    if (!gameState || !tp) return [];
    return gameState.fleet.filter((x) => x.typeId === tp.id);
  }, [gameState, tp]);

  const bulkInfo = useMemo(() => {
    if (!tp || isFreighter || sameModelFleet.length < 2) return null;
    let totalCost = 0;
    let maxDays = 0;
    let count = 0;
    for (const item of sameModelFleet) {
      if (!item.configured) continue;
      const c = computeRefitCost(tp, item.cabin, draft);
      const d = computeRefitGroundedDays(tp, item.cabin, draft);
      totalCost += c;
      if (d > maxDays) maxDays = d;
      count += 1;
    }
    return {
      count: sameModelFleet.length,
      configuredCount: count,
      totalCost,
      maxDays,
    };
  }, [tp, isFreighter, sameModelFleet, draft]);

  if (!ac || !tp || !ev) {
    return (
      <div className="modal-card">
        <div className="modal-head">
          <h3>{t('cabinConfig')}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={15} />
          </button>
        </div>
        <div className="muted small">{lang === 'tr' ? 'Uçak bulunamadı.' : 'Aircraft not found.'}</div>
        <div className="modal-foot">
          <button type="button" className="btn primary" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    );
  }

  const estProfit =
    route &&
    routePreview &&
    routePreview.fromCode === route.from &&
    routePreview.toCode === route.to
      ? routePreview.estimate
      : null;

  const oneRouteH =
    route && gameState && simIndexes
      ? roundTripHours(
          route.distKm,
          tp,
          draft,
          getRouteGroundTier(gameState, route),
          getRouteGateMode(gameState, simIndexes, AIRPORT_MAP, route),
        )
      : 0;
  const totalH = crewPlan ? crewPlan.totalFlightH + crewPlan.totalTurnMin / 60 : 0;
  const newRouteH = route ? oneRouteH * selFreq : totalH;
  const usedOtherH = route ? Math.max(0, totalH - newRouteH) : 0;
  const idleRemainH = Math.max(0, Math.round((24 - usedOtherH - newRouteH) * 10) / 10);

  const handleSeatChange = (field: 'eco' | 'premEco' | 'biz' | 'first', raw: number) => {
    setDraft((prev) => {
      const next: CabinConfig = { ...prev, [field]: Math.max(0, Math.floor(raw)), templateName: '' };
      if (next.eco + (next.premEco ?? 0) + next.biz + next.first < 1) {
        next[field] = 1;
        toast(t('minOneSeatWarn'), 'warn');
      }
      return normalizeCabin(next, tp);
    });
  };

  const handleOptionChange = <K extends keyof CabinConfig>(field: K, value: CabinConfig[K]) => {
    setDraft((prev) => normalizeCabin({ ...prev, [field]: value, templateName: '' }, tp));
  };

  const handlePreset = (tier: DistanceTier) => {
    setDraft(distanceTemplate(tp, tier));
  };

  const handleSaveTemplate = () => {
    const clean = tplName.trim();
    if (!clean) return;
    saveCabinTemplate(clean, tp.id, toCabinPayload(draft));
    setDraft((prev) => ({ ...prev, templateName: clean }));
    setTplName('');
    toast(t('templateSaved', { name: clean }), 'ok');
  };

  const handleBulkApply = () => {
    if (!bulkInfo) return;
    if (!bulkConfirm) {
      setBulkConfirm(true);
      return;
    }
    applyCabinTemplate(tp.id, toCabinPayload(draft));
    toast(
      t('bulkApplyTplDone', {
        n: bulkInfo.count,
        model: tp.name,
        cost: fmtCompactMoney(bulkInfo.totalCost),
      }),
      'ok',
    );
    setBulkConfirm(false);
  };

  const handleSave = () => {
    if (isFreighter && !route) {
      onClose();
      return;
    }
    if (!isFreighter && draft.eco + draft.biz + draft.first < 1) {
      toast(t('minOneSeatWarn'), 'warn');
      return;
    }
    if (!isFreighter) {
      updateCabin(ac.id, toCabinPayload(draft), true);
    }
    if (route) {
      if (replaceRouteId) {
        moveAircraftRoute(ac.id, replaceRouteId, route.id, selFreq);
      } else {
        assignAircraft(ac.id, route.id, selFreq);
      }
    } else if (groundedDays > 0) {
      toast(
        lang === 'tr'
          ? `${ac.reg} kabin refiti başladı — ${groundedDays} gün hangar bakımı.`
          : `${ac.reg} cabin refit started — ${groundedDays}d hangar downtime.`,
        'info',
      );
    }
    onClose();
  };

  const saveBtnLabel = route
    ? mode === 'preserve_old' && !isFreighter
      ? t('keepAndAssign')
      : t('confirmAndAssign')
    : isFreighter
      ? t('close')
      : t('saveCabin');

  const renderOptionRow = (
    labelKey: string,
    field: 'pitch' | 'wifi' | 'ife' | 'power' | 'catering' | 'baggage',
    values: readonly string[],
  ) => (
    <div className="cfg-row" key={field}>
      <span className="cfg-lbl">{t(labelKey)}</span>
      <div className="seg-switch compact full">
        {values.map((v) => (
          <button
            key={v}
            type="button"
            className={draft[field] === v ? 'active' : ''}
            onClick={() => handleOptionChange(field, v as CabinConfig[typeof field])}
          >
            {t(`${field}_${v}`)}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`modal-card ${isFreighter ? 'wide-modal' : 'cabin-modal'}`}>
      <div className="modal-head">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span>
            {isFreighter ? t('cargoDeckTitle') : t('cabinConfig')}: {tp.name}
          </span>
          <span className="tag blue mono">{ac.reg}</span>
          {tp.cabinLayout?.doubleDeck && (
            <span className="tag amber mono">
              {tp.cabinLayout.doubleDeck === 'hump' ? '747 HUMP' : 'DUAL-DECK'}
            </span>
          )}
          {isFreighter && <span className="tag cargo">{t('freighterBadge')}</span>}
          {route && (
            <span className="tag green mono">
              {route.from} ↔ {route.to} ({Math.round(route.distKm)} km)
            </span>
          )}
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>

      {!isFreighter && mode === 'auto_distance' && route && (
        <div className="info-strip small">
          {t('autoTplBanner', {
            from: route.from,
            to: route.to,
            dist: Math.round(route.distKm),
            tier: t(autoTier === 'short' ? 'tplShort' : autoTier === 'long' ? 'tplLong' : 'tplMedium'),
          })}
        </div>
      )}

      {!isFreighter && mode === 'preserve_old' && (
        <div className="warn-strip small">
          <AlertTriangle size={14} style={{ flexShrink: 0 }} />
          <span>{t('preserveConfigBanner')}</span>
        </div>
      )}

      {/* Point-of-Decision Takeoff Runway / Hot-and-High Payload Cap Badge */}
      {takeoffPerf && (!takeoffPerf.allowed || takeoffPerf.payloadCapPct < 98 || takeoffPerf.densityAltM > 900) && (
        <div
          className={takeoffPerf.allowed ? 'warn-strip small' : 'warn-strip'}
          data-testid="takeoff-perf-badge"
          style={{
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            borderColor: takeoffPerf.allowed ? 'var(--amber)' : 'var(--red)',
            color: takeoffPerf.allowed ? 'var(--amber)' : 'var(--red)',
            background: takeoffPerf.allowed ? 'var(--amber-soft)' : 'var(--red-soft)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>
              {!takeoffPerf.allowed
                ? lang === 'tr'
                  ? `Kalkış / Pist Kısıtı: ${takeoffPerf.reason || 'runwayTooShort'}`
                  : `Takeoff Limit: ${takeoffPerf.reason || 'runwayTooShort'}`
                : lang === 'tr'
                  ? `Yüksek İrtifa / Pist Yük Sınırı (${takeoffPerf.airportElevM}m / DA ${takeoffPerf.densityAltM}m)`
                  : `Runway / Hot-and-High Payload Cap (${takeoffPerf.airportElevM}m / DA ${takeoffPerf.densityAltM}m)`}
            </span>
          </span>
          <span className="row-gap mono">
            <span className="tag">
              RWY {takeoffPerf.requiredRunwayM}/{takeoffPerf.availableRunwayM}m
            </span>
            <span className={`tag ${takeoffPerf.payloadCapPct < 85 ? 'low' : 'amber'}`}>
              {takeoffPerf.payloadCapPct}% MAX{!isFreighter ? ` (${takeoffPerf.maxPaxCapped} pax)` : ''}
            </span>
          </span>
        </div>
      )}

      {/* Point-of-Decision Refit Downtime Banner (1d Euro-Biz curtain, 2–5d hardware refit) */}
      {!isFreighter && groundedDays > 0 && (
        <div
          className="warn-strip"
          data-testid="refit-downtime-badge"
          style={{
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            padding: '7px 10px',
            fontWeight: 600,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Wrench size={14} style={{ flexShrink: 0 }} />
            <span>
              {lang === 'tr'
                ? `Hangar Refit Süresi: ${groundedDays} gün yerde kalacak`
                : `Hangar Refit Downtime: ${groundedDays}-day grounding before return to service`}
            </span>
          </span>
          <span className="row-gap mono">
            <span className="tag amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={11} />
              {groundedDays}d
            </span>
            {refitCost > 0 && <span className="tag low">{fmtCompactMoney(refitCost)}</span>}
          </span>
        </div>
      )}

      {!isFreighter && !isInitialSetup && groundedDays === 0 && (
        <div
          className="info-strip small"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Check size={13} />
            {lang === 'tr'
              ? 'Fiziksel kabin değişikliği yok — 0 gün hangar süresi.'
              : 'No physical cabin hardware changes — 0 days hangar downtime.'}
          </span>
          <span className="tag green mono">0d</span>
        </div>
      )}

      {/* Phase 3.4 Cold-Chain Climate-Controlled ULD Kit Refit Toggle */}
      {(() => {
        const kitQuote = getColdChainKitQuote(tp.category === 'wide');
        const coldChainIds = Array.isArray(worldIntel?.intel?.coldChainAircraftIds)
          ? (worldIntel.intel.coldChainAircraftIds as string[])
          : [];
        const hasColdKit = coldChainIds.includes(ac.id);
        return (
          <div
            className="lf-row"
            data-testid="cold-chain-kit-card"
            style={{
              background: hasColdKit ? 'var(--green-soft)' : 'var(--bg-subtle)',
              border: `1px solid ${hasColdKit ? 'var(--green)' : 'var(--border)'}`,
              borderRadius: 5,
              padding: '6px 10px',
              flexWrap: 'wrap',
              gap: 6,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.2 }}>
              <Snowflake size={14} style={{ color: hasColdKit ? 'var(--green)' : 'var(--accent)', flexShrink: 0 }} />
              <span>
                <b>{lang === 'tr' ? 'Soğuk Zincir ULD Kiti' : 'Cold-Chain ULD Kit'}</b>{' '}
                <span className="muted mono small">
                  ({fmtCompactMoney(kitQuote.cost)} · {kitQuote.downtimeDays}d · +{kitQuote.weightPenaltyKg}kg)
                </span>
              </span>
            </span>
            {hasColdKit ? (
              <span className="tag green mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Check size={11} />
                {lang === 'tr' ? 'KURULU' : 'INSTALLED'}
              </span>
            ) : (
              <button
                type="button"
                className="btn xs primary"
                onClick={() => {
                  if (!worldIntel?.intel) requestWorldIntel();
                  installColdChainKit(ac.id);
                  toast(
                    lang === 'tr'
                      ? `${ac.reg}: Soğuk Zincir ULD kiti kurulumu başlatıldı (${kitQuote.downtimeDays}g).`
                      : `${ac.reg}: Cold-Chain ULD Kit refit started (${kitQuote.downtimeDays}d downtime).`,
                    'ok',
                  );
                }}
              >
                <Snowflake size={11} />
                {lang === 'tr' ? 'Kiti Kur' : 'Install Kit'} ({fmtCompactMoney(kitQuote.cost)})
              </button>
            )}
          </div>
        );
      })()}

      {route && taBreak && crewPlan && (
        <div className="assign-freq-box">
          <div className="af-head">
            <span>{t('assignFreqLbl')}</span>
            <span className="row-gap">
              {maxFreq === 0.5 ? (
                <button type="button" className="chip-btn active" onClick={() => setSelFreq(0.5)}>
                  0.5x
                </button>
              ) : maxFreq >= 1 ? (
                Array.from({ length: Math.min(6, Math.floor(maxFreq)) }, (_, i) => i + 1).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`chip-btn${selFreq === f ? ' active' : ''}`}
                    onClick={() => setSelFreq(f)}
                  >
                    {f}x
                  </button>
                ))
              ) : (
                <span className="tag low">{t('maxUtilReached')}</span>
              )}
            </span>
          </div>
          <div className="util-bar">
            <i className="ub-old" style={{ width: `${Math.min(100, (usedOtherH / 24) * 100).toFixed(1)}%` }} />
            <i className="ub-new" style={{ width: `${Math.min(100, (newRouteH / 24) * 100).toFixed(1)}%` }} />
          </div>
          <div className="lf-row small mono">
            <span>
              {t('utilAfterAssign')}: <b>{(usedOtherH + newRouteH).toFixed(1)}h / 24h</b>
            </span>
            <span className={usedOtherH + newRouteH > (selFreq < 1 ? 23.8 : 23.6) ? 'neg' : 'pos'}>
              {t('idleRemainLbl')}: <b>{idleRemainH.toFixed(1)}h</b>
            </span>
          </div>
          <div className="ta-chips mono">
            <span className="tag">
              {t('turnaroundTitle')}: <b>{taBreak.totalMin}m</b>
            </span>
            <span className="tag">
              {t('taClean')} {taBreak.deboardCleanMin}m
            </span>
            <span className="tag">
              {t('taCater')} {taBreak.cateringMin}m
            </span>
            <span className="tag">
              {t('taRefuel')} {taBreak.refuelTechMin}m
            </span>
            <span className="tag">
              {t('taBoard')} {taBreak.boardingBagMin}m
            </span>
            {taBreak.busMin > 0 && <span className="tag mid">{t('gateBusTurnNote', { m: taBreak.busMin })}</span>}
            <span className="tag">
              {t('taBrief')} {taBreak.crewPrepMin}m
            </span>
          </div>
          <div className="crew-plan-strip mono">
            <span>
              <b>
                {t('crewSetsLbl')}: {crewPlan.setsNeeded}
              </b>{' '}
              · {t('crewDutyLbl')} {crewPlan.dutyPerSetH}h / {t('crewRestLbl')} {crewPlan.restRequiredH}h
            </span>
            {crewPlan.reliefNeeded && (
              <span className="tag blue">
                {t('crewReliefInfo', { n: crewPlan.setsNeeded, r: crewPlan.restRequiredH })}
              </span>
            )}
          </div>
        </div>
      )}

      {isFreighter ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div dangerouslySetInnerHTML={{ __html: seatMapHtml }} />
          {estProfit && (
            <div className="range-gauge">
              <div className="rg-head">
                {t('profitProbTitle')} · {selFreq}x/{t('dayLabel')} · BE {estProfit.breakdown.breakEvenLF}%
              </div>
              <div className="rg-cols mono">
                <div className={estProfit.pessimistic >= 0 ? 'pos' : 'neg'}>
                  <small>{t('pessimistic')}</small>
                  <b>{fmtCompactMoney(estProfit.pessimistic)}</b>
                </div>
                <div className={`mid ${estProfit.expected >= 0 ? 'pos' : 'neg'}`}>
                  <small>{t('expected')}</small>
                  <b>{fmtCompactMoney(estProfit.expected)}</b>
                </div>
                <div className={estProfit.optimistic >= 0 ? 'pos' : 'neg'}>
                  <small>{t('optimistic')}</small>
                  <b>{fmtCompactMoney(estProfit.optimistic)}</b>
                </div>
              </div>
            </div>
          )}
          <div className="cfg-metrics mono">
            <div>
              <span>{t('cargoPayloadLbl')}</span>
              <b>{tp.cargoTon} ton</b>
            </div>
            <div>
              <span>{t('range')}</span>
              <b>{fmtDist(tp.rangeKm, lang)}</b>
            </div>
            <div>
              <span>{t('speed')}</span>
              <b>{tp.speedKmh} km/h</b>
            </div>
            <div>
              <span>{t('crewSetsLbl')}</span>
              <b>{crewPlan?.setsNeeded ?? 1}</b>
            </div>
          </div>
        </div>
      ) : (
        <div className="cabin-grid">
          <div className="cabin-left">
            <div dangerouslySetInnerHTML={{ __html: seatMapHtml }} />

            {estProfit && (
              <div className="range-gauge">
                <div className="rg-head">
                  {t('profitProbTitle')} · {selFreq}x/{t('dayLabel')} · BE {estProfit.breakdown.breakEvenLF}% ·{' '}
                  {t('wfCargoRev')} +{fmtCompactMoney(estProfit.breakdown.cargoRev || 0)}
                </div>
                <div className="rg-cols mono">
                  <div className={estProfit.pessimistic >= 0 ? 'pos' : 'neg'}>
                    <small>{t('pessimistic')}</small>
                    <b>{fmtCompactMoney(estProfit.pessimistic)}</b>
                  </div>
                  <div className={`mid ${estProfit.expected >= 0 ? 'pos' : 'neg'}`}>
                    <small>{t('expected')}</small>
                    <b>{fmtCompactMoney(estProfit.expected)}</b>
                  </div>
                  <div className={estProfit.optimistic >= 0 ? 'pos' : 'neg'}>
                    <small>{t('optimistic')}</small>
                    <b>{fmtCompactMoney(estProfit.optimistic)}</b>
                  </div>
                </div>
              </div>
            )}

            <div className="cfg-metrics mono">
              <div>
                <span>{t('cfgComfort')}</span>
                <b className={ev.comfortScore >= 70 ? 'pos' : ev.comfortScore < 48 ? 'neg' : ''}>
                  {ev.comfortScore}/100
                </b>
              </div>
              <div>
                <span>{t('cfgWeightFuel')}</span>
                <b>+{((ev.fuelWeightMult - 1) * 100).toFixed(1)}%</b>
              </div>
              <div>
                <span>{t('cfgDailyCost')}</span>
                <b>${fmtNum(ev.dailyAmenityCost)}</b>
              </div>
              <div>
                <span>{t('refitCostLbl')}</span>
                <b className={refitCost > 0 ? 'amber-txt' : 'pos'}>
                  {refitCost > 0 ? fmtCompactMoney(refitCost) : t('refitFree')}
                </b>
              </div>
              <div className="span-2">
                <span>{lang === 'tr' ? 'HANGAR REFİT SÜRESİ' : 'HANGAR REFIT DOWNTIME'}</span>
                <b className={groundedDays > 0 ? 'amber-txt' : 'pos'}>
                  {groundedDays > 0
                    ? `${groundedDays} ${lang === 'tr' ? 'gün' : groundedDays === 1 ? 'day' : 'days'}`
                    : `0 ${lang === 'tr' ? 'gün' : 'days'}`}
                </b>
              </div>
            </div>

            {bulkInfo && (
              <div>
                <button
                  type="button"
                  className={`btn xs full mt-6 ${bulkConfirm ? 'ok' : 'ghost'}`}
                  onClick={handleBulkApply}
                >
                  <Layers size={12} />
                  {bulkConfirm
                    ? lang === 'tr'
                      ? `Onayla: ${bulkInfo.count} uçak · ${fmtCompactMoney(bulkInfo.totalCost)} (${bulkInfo.maxDays}g refit)`
                      : `Confirm: ${bulkInfo.count} aircraft · ${fmtCompactMoney(bulkInfo.totalCost)} (${bulkInfo.maxDays}d refit)`
                    : `${t('bulkApplyTplBtn', { model: tp.name })} (${
                        bulkInfo.totalCost > 0 ? fmtCompactMoney(bulkInfo.totalCost) : t('refitFree')
                      })`}
                </button>
              </div>
            )}
          </div>

          <div className="cabin-right">
            <div className="tpl-section">
              <div className="card-title">
                {t('tplShortS')} / {t('tplMediumS')} / {t('tplLongS')}
              </div>
              <div className="diff-row">
                <button
                  type="button"
                  className={`diff-btn${draft.templateName === 'short' ? ' active' : ''}`}
                  onClick={() => handlePreset('short')}
                >
                  {t('tplShortS')} &lt;1.5K
                </button>
                <button
                  type="button"
                  className={`diff-btn${draft.templateName === 'medium' ? ' active' : ''}`}
                  onClick={() => handlePreset('medium')}
                >
                  {t('tplMediumS')} 1.5–4.5K
                </button>
                <button
                  type="button"
                  className={`diff-btn${draft.templateName === 'long' ? ' active' : ''}`}
                  onClick={() => handlePreset('long')}
                >
                  {t('tplLongS')} &gt;4.5K
                </button>
              </div>
            </div>

            <div className="tpl-section">
              <div className="card-title">{t('savedTemplates')}</div>
              <div className="tpl-bar">
                {userTemplates.length === 0 ? (
                  <span className="muted small">{t('noSavedTemplates')}</span>
                ) : (
                  userTemplates.map((u) => (
                    <span className="tpl-chip" key={u.id}>
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() => setDraft(normalizeCabin(u.cabin, tp))}
                      >
                        {u.name}
                      </button>
                      <button
                        type="button"
                        className="tpl-del"
                        aria-label="Delete template"
                        onClick={() => deleteCabinTemplate(u.id)}
                      >
                        <Trash2 size={11} />
                      </button>
                    </span>
                  ))
                )}
              </div>
              <div className="tpl-save-row">
                <input
                  type="text"
                  maxLength={24}
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder={t('templateNamePh')}
                />
                <button type="button" className="btn xs ghost" onClick={handleSaveTemplate} disabled={!tplName.trim()}>
                  <Save size={12} />
                  {t('saveTemplate')}
                </button>
              </div>
            </div>

            <div className="slider-group">
              <label>
                <span>{t('seatsEco')}</span>
                <b className="mono">{draft.eco}</b>
                <input
                  type="range"
                  min={0}
                  max={ecoMax}
                  value={draft.eco}
                  onChange={(e) => handleSeatChange('eco', Number(e.target.value))}
                />
              </label>
              <label>
                <span>
                  {lang === 'tr' ? 'Prem. Eko' : 'Prem. Eco'}{' '}
                  <small className="muted mono">(1.35u)</small>
                </span>
                <b className="mono">{premEcoVal}</b>
                <input
                  type="range"
                  min={0}
                  max={premEcoMax}
                  value={premEcoVal}
                  onChange={(e) => handleSeatChange('premEco', Number(e.target.value))}
                />
              </label>
              <label>
                <span>
                  {t('seatsBiz')}{' '}
                  <small className="muted mono">({canEuroBiz && draft.euroBiz ? '1.5u' : '2.2u'})</small>
                </span>
                <b className="mono">{draft.biz}</b>
                <input
                  type="range"
                  min={0}
                  max={bizMax}
                  value={draft.biz}
                  onChange={(e) => handleSeatChange('biz', Number(e.target.value))}
                />
              </label>
              <label>
                <span>{t('seatsFirst')}</span>
                <b className="mono">{draft.first}</b>
                <input
                  type="range"
                  min={0}
                  max={firstMax}
                  value={draft.first}
                  onChange={(e) => handleSeatChange('first', Number(e.target.value))}
                />
              </label>
            </div>

            {canEuroBiz && (
              <label
                className="toggle-row"
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  padding: '6px 8px',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={!!draft.euroBiz}
                    onChange={(e) => handleOptionChange('euroBiz', e.target.checked)}
                  />
                  <span>
                    <b>Euro-Business</b>{' '}
                    <span className="muted small">
                      {lang === 'tr'
                        ? '(Orta koltuk boş, hareketli perde · 1.5u)'
                        : '(Blocked-middle movable curtain · 1.5u)'}
                    </span>
                  </span>
                </span>
                <span className="tag blue mono">
                  {lang === 'tr' ? '1g perde' : '1d refit'}
                </span>
              </label>
            )}

            <div className="lav-row">
              <span>
                {t('lavatoriesLbl')}: <b className="mono">{lavVal}</b>
              </span>
              <input
                type="range"
                min={1}
                max={lavMax}
                value={lavVal}
                style={{ flex: 1, minWidth: 80 }}
                onChange={(e) => handleOptionChange('lavatories', Number(e.target.value))}
              />
              <span className="mono">
                {t('paxPerLavLbl')}: <b>{ev.paxPerLav || 0}</b>
              </span>
              {ev.lavCrowded && <span className="tag low">{t('lavCrowdedWarn')}</span>}
            </div>

            <div className="lf-row">
              <span>{t('cabinUsed')}</span>
              <b className="mono">
                {usedU.toFixed(1)} / {capU} ({usedPct}%)
              </b>
            </div>
            <div className="bar-track">
              <div
                className={`bar-fill ${usedPct > 98 ? 'low' : 'good'}`}
                style={{ width: `${usedPct}%` }}
              />
            </div>

            <div className="cfg-grid">
              {renderOptionRow('cfgPitch', 'pitch', CABIN_OPTS.pitch)}
              {renderOptionRow('cfgWifi', 'wifi', CABIN_OPTS.wifi)}
              {renderOptionRow('cfgIfe', 'ife', CABIN_OPTS.ife)}
              {renderOptionRow('cfgPower', 'power', CABIN_OPTS.power)}
              {renderOptionRow('cfgCatering', 'catering', CABIN_OPTS.catering)}
              {renderOptionRow('cfgBaggage', 'baggage', CABIN_OPTS.baggage)}
            </div>
          </div>
        </div>
      )}

      <div className="modal-foot" style={{ alignItems: 'center' }}>
        {!isFreighter && groundedDays > 0 && (
          <span
            className="tag amber mono mr-auto"
            style={{ marginRight: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <Clock size={11} />
            {lang === 'tr' ? `Refit: ${groundedDays}g yerde` : `Refit: ${groundedDays}d grounded`}
          </span>
        )}
        <button type="button" className="btn ghost" onClick={onClose}>
          {t('close')}
        </button>
        <button type="button" className="btn primary" onClick={handleSave}>
          {saveBtnLabel}
        </button>
      </div>
    </div>
  );
}

export default CabinModal;
