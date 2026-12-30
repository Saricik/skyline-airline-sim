import React, { useMemo, useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Clock, Layers, Users, Wrench } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, DIRECTORS, getAirportSlotLevel } from '../../data';
import { formatFamilyName } from '../../data/search';
import { computeAircraftCrewPlan, getCrewRequirements } from '../../sim/crew';
import { SimIndexes } from '../../sim/indexes';
import {
  A_CHECK_INTERVAL_FH,
  C_CHECK_INTERVAL_FH,
  D_CHECK_INTERVAL_FH,
  computeFleetCommonality,
  computeHangarBuildQuote,
  hasEligibleMroHangar,
} from '../../sim/mro';
import { evaluateSlotCompliance8020 } from '../../sim/slots';
import { getAirportTraffic, getStationGateMode } from '../../sim/turnaround';
import type { AircraftTypeRef, AirportRef, SlotPortfolio } from '../../sim/types';
import { fmtCompactMoney } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';

type OpsSubTab = 'crew' | 'mro' | 'stations';

/**
 * Operations drawer split into 3 clean segmented sub-tabs:
 * - Crew & Directors
 * - MRO & Checks (Fleet Commonality & CCQ dashboard, Hangar Bays narrow/wide, A/C/D-Checks, refit groundedDays)
 * - Stations & Gates (ground tiers, gate modes, 24h Hourly Slot Portfolio & 80/20 compliance)
 */
export const OpsDrawer: React.FC = () => {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const isTr = lang === 'tr';
  const gameState = useSimStore((s) => s.gameState);
  const hireDirector = useSimStore((s) => s.hireDirector);
  const hireCrew = useSimStore((s) => s.hireCrew);
  const autoFillCrew = useSimStore((s) => s.autoFillCrew);
  const setCrewPolicy = useSimStore((s) => s.setCrewPolicy);
  const runCheck = useSimStore((s) => s.runCheck);
  const runDCheck = useSimStore((s) => s.runDCheck);
  const runMaintenance = useSimStore((s) => s.runMaintenance);
  const buildMroHangar = useSimStore((s) => s.buildMroHangar);
  const upgradeStation = useSimStore((s) => s.upgradeStation);
  const setMaintBudget = useSimStore((s) => s.setMaintBudget);
  const leaseSlots = useSimStore((s) => s.leaseSlots);
  const releaseSlots = useSimStore((s) => s.releaseSlots);

  const [subTab, setSubTab] = useState<OpsSubTab>('crew');
  const [showAllMro, setShowAllMro] = useState(false);
  const [hangarAirport, setHangarAirport] = useState<string>('');
  const [slotHour, setSlotHour] = useState<number>(8);

  const indexes = useMemo(() => {
    const idx = new SimIndexes();
    if (gameState) idx.rebuild(gameState);
    return idx;
  }, [gameState]);

  const crewReq = useMemo(() => {
    if (!gameState) return { regional: 0, narrow: 0, wide: 0, cabin: 0, shortage: 0 };
    return getCrewRequirements(
      gameState,
      indexes,
      AIRPORT_MAP as unknown as Record<string, AirportRef>,
      AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
    );
  }, [gameState, indexes]);

  const commonality = useMemo(() => {
    if (!gameState) return null;
    return computeFleetCommonality(
      gameState,
      AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
    );
  }, [gameState]);

  const mroItems = useMemo(() => {
    if (!gameState) return [];
    return (gameState.fleet || [])
      .filter((ac) => ac.ownership !== 'wet')
      .map((ac) => {
        const tp = AIRCRAFT_MAP[ac.typeId];
        const aPct = Math.min(100, Math.round(((ac.fhSinceA || 0) / A_CHECK_INTERVAL_FH) * 100));
        const cPct = Math.min(100, Math.round(((ac.fhSinceC || 0) / C_CHECK_INTERVAL_FH) * 100));
        const dHours = ac.fhSinceD ?? ac.flightHours ?? 0;
        const dPct = Math.min(100, Math.round((dHours / D_CHECK_INTERVAL_FH) * 100));
        const aLeft = Math.max(0, Math.round(A_CHECK_INTERVAL_FH - (ac.fhSinceA || 0)));
        const cLeft = Math.max(0, Math.round(C_CHECK_INTERVAL_FH - (ac.fhSinceC || 0)));
        const dLeft = Math.max(0, Math.round(D_CHECK_INTERVAL_FH - dHours));
        const hasHangar = tp
          ? Boolean(
              hasEligibleMroHangar(
                gameState,
                { baseCode: ac.baseCode || gameState.airline.hubCode },
                tp as unknown as AircraftTypeRef,
              ),
            )
          : false;
        const actionable =
          (ac.groundedDays || 0) > 0 || aPct >= 75 || cPct >= 75 || dPct >= 85 || ac.condition < 82;
        return { ac, aPct, cPct, dPct, aLeft, cLeft, dLeft, hasHangar, actionable };
      })
      .sort(
        (a, b) =>
          Number(b.ac.groundedDays > 0) - Number(a.ac.groundedDays > 0) ||
          Math.max(b.aPct, b.cPct, b.dPct) - Math.max(a.aPct, a.cPct, a.dPct),
      );
  }, [gameState]);

  const stationCodes = useMemo(() => {
    if (!gameState) return [];
    const set = new Set<string>();
    set.add(gameState.airline.hubCode);
    for (const r of gameState.routes || []) {
      set.add(r.from);
      set.add(r.to);
    }
    const hub = gameState.airline.hubCode;
    return Array.from(set).sort((a, b) => {
      if (a === hub) return -1;
      if (b === hub) return 1;
      return indexes.getAirportRouteCount(b) - indexes.getAirportRouteCount(a);
    });
  }, [gameState, indexes]);

  if (!gameState) return null;

  const crew = gameState.crew;
  const visibleMro = showAllMro ? mroItems : mroItems.filter((x) => x.actionable);
  const dueCount = mroItems.filter((x) => x.actionable).length;
  const hangars = Object.values(gameState.mroHangars ?? {});
  const activeHangarCode = hangarAirport || gameState.airline.hubCode;
  const activeHangarAirport = (AIRPORT_MAP[activeHangarCode] ?? AIRPORT_MAP[gameState.airline.hubCode]) as unknown as AirportRef;
  const commPct = commonality ? Math.round((commonality.maintCostMult - 1) * 100) : 0;

  const narrowHangarQuote = computeHangarBuildQuote(activeHangarAirport, 'narrow', 1);
  const wideHangarQuote = computeHangarBuildQuote(activeHangarAirport, 'wide', 1);

  const crewRows: Array<{
    key: string;
    role: 'regional' | 'narrow' | 'wide' | 'cabin';
    hired: number;
    needed: number;
  }> = [
    { key: 'pilotsRegional', role: 'regional', hired: crew.pilots.regional || 0, needed: crewReq.regional },
    { key: 'pilotsNarrow', role: 'narrow', hired: crew.pilots.narrow || 0, needed: crewReq.narrow },
    { key: 'pilotsWide', role: 'wide', hired: crew.pilots.wide || 0, needed: crewReq.wide },
    { key: 'cabinCrewLbl', role: 'cabin', hired: crew.cabin || 0, needed: crewReq.cabin },
  ];

  const fhUnit = isTr ? 'us' : 'FH';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="seg-switch full">
        <button
          type="button"
          className={subTab === 'crew' ? 'active' : ''}
          onClick={() => setSubTab('crew')}
        >
          <Users size={12} />
          <span>{isTr ? 'Mürettebat' : 'Crew & Dir'}</span>
          {crewReq.shortage > 0 && <span className="tag low">{crewReq.shortage}</span>}
        </button>
        <button
          type="button"
          className={subTab === 'mro' ? 'active' : ''}
          onClick={() => setSubTab('mro')}
        >
          <Wrench size={12} />
          <span>{isTr ? 'Bakım & CCQ' : 'MRO & CCQ'}</span>
          {dueCount > 0 && <span className="tag amber">{dueCount}</span>}
        </button>
        <button
          type="button"
          className={subTab === 'stations' ? 'active' : ''}
          onClick={() => setSubTab('stations')}
        >
          <Building2 size={12} />
          <span>{isTr ? 'İstasyon & Slot' : 'Stations & Slots'}</span>
        </button>
      </div>

      {/* Sub-tab 1: Crew & Directors */}
      {subTab === 'crew' && (
        <>
          <div className="card">
            <div className="card-title">{t('directorsTitle')}</div>
            <div className="dir-grid">
              {DIRECTORS.map((d) => {
                const hired = Boolean(gameState.directors?.[d.id]);
                return (
                  <div key={d.id} className={`dir-card${hired ? ' hired' : ''}`}>
                    <div>
                      <b>{t(d.key)}</b>
                      <div className="sub">{t(`${d.key}Desc`)}</div>
                    </div>
                    <div className="lf-row small">
                      <span className="mono muted">
                        {fmtCompactMoney(d.monthlySalary)}
                        {t('perMonth')}
                      </span>
                      <button
                        type="button"
                        className={`btn xs ${hired ? 'danger-ghost' : 'primary'}`}
                        onClick={() => hireDirector(d.id)}
                      >
                        {hired ? t('fireDirBtn') : t('hireDirBtn')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title">{t('opsCrewTitle')}</div>
              {crewReq.shortage > 0 ? (
                <button type="button" className="btn xs ok" onClick={() => autoFillCrew()}>
                  {t('crewFillBtn')}
                </button>
              ) : (
                <span className="tag green">
                  {t('crewMorale')}: {crew.morale || 82}%
                </span>
              )}
            </div>

            {crewReq.shortage > 0 && (
              <div className="warn-strip small">
                <AlertTriangle size={12} />
                <span>{t('crewShortageWarn', { n: crewReq.shortage })}</span>
              </div>
            )}

            {crewRows.map((cr) => {
              const short = cr.hired < cr.needed;
              return (
                <div key={cr.role} className="ops-row">
                  <span>{t(cr.key)}</span>
                  <span className={`mono ${short ? 'neg' : 'pos'}`}>
                    <b>{cr.hired}</b> / {cr.needed}
                  </span>
                  <span className="asg-btns">
                    <button type="button" className="btn xs ghost" onClick={() => hireCrew(cr.role, 1)}>
                      +1
                    </button>
                    <button type="button" className="btn xs ghost" onClick={() => hireCrew(cr.role, 5)}>
                      +5
                    </button>
                  </span>
                </div>
              );
            })}

            <div className="cfg-row">
              <span className="cfg-lbl">{t('crewSalary')}</span>
              <div className="seg-switch compact full">
                {(['low', 'market', 'high'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={crew.salaryTier === tier ? 'active' : ''}
                    onClick={() => setCrewPolicy(tier, undefined)}
                  >
                    {t(tier === 'low' ? 'salLow' : tier === 'high' ? 'salHigh' : 'salMarket')}
                  </button>
                ))}
              </div>
            </div>

            <label className="toggle-row small">
              <input
                type="checkbox"
                checked={Boolean(crew.autoHire && gameState.airline.automation?.autoCrew)}
                onChange={(e) => setCrewPolicy(undefined, e.target.checked)}
              />
              <span>{t('crewAutoHire')}</span>
            </label>

            <div className="ops-roster">
              {(gameState.fleet || []).slice(0, 24).map((ac) => {
                const cp = computeAircraftCrewPlan(
                  ac,
                  gameState,
                  indexes,
                  AIRPORT_MAP as unknown as Record<string, AirportRef>,
                  AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
                );
                if (cp.setsNeeded === 0) return null;
                return (
                  <div key={ac.id} className="ops-subrow mono">
                    <span><b>{ac.reg}</b></span>
                    <span>{cp.setsNeeded}× {t('crewSetsLbl')}</span>
                    <span>{cp.dutyPerSetH}{isTr ? 'sa' : 'h'} / {cp.restRequiredH}{isTr ? 'sa' : 'h'} {t('restLbl')}</span>
                    {cp.reliefNeeded && <span className="tag blue">E1→E{cp.setsNeeded}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Sub-tab 2: MRO & Checks + Fleet Commonality + Hangars */}
      {subTab === 'mro' && (
        <>
          {/* Fleet Commonality & CCQ Dashboard */}
          {commonality && (
            <div className="card">
              <div className="card-head">
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Layers size={13} />
                  <span>{isTr ? 'Filo Ortaklığı & CCQ' : 'Fleet Commonality & CCQ'}</span>
                </div>
                <span className={`tag mono ${commPct <= 0 ? 'green' : 'amber'}`}>
                  {isTr ? 'Bakım' : 'Maint'} {commPct > 0 ? `+${commPct}%` : `${commPct}%`}
                </span>
              </div>
              <div className="spec-grid mono small">
                <span>{isTr ? 'Aile:' : 'Families:'} <b>{commonality.uniqueFamilies}</b></span>
                <span>{isTr ? 'Yedek Ekip:' : 'Reserve Crew:'} <b>{Math.round(commonality.reserveCrewRatio * 100)}%</b></span>
                <span>{isTr ? 'Parça İnd.:' : 'Spares Disc:'} <b>{commonality.sparesDiscountPct}%</b></span>
              </div>
              <div className="chip-row" style={{ flexWrap: 'wrap' }}>
                {Object.entries(commonality.familyCounts).map(([fam, cnt]) => (
                  <span
                    key={fam}
                    className={`tag mono${cnt < 3 && commonality.uniqueFamilies > 1 ? ' amber' : ' blue'}`}
                  >
                    {formatFamilyName(fam, lang)}: {cnt}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* MRO Hangar Bays builder */}
          <div className="card">
            <div className="card-title">
              {isTr
                ? 'MRO Hangar Üsleri (−%30 Maliyet, −%40 Yerde Kalma)'
                : 'MRO Hangar Bases (−30% Cost, −40% Downtime)'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 6, alignItems: 'center' }}>
              <select
                value={activeHangarCode}
                onChange={(e) => setHangarAirport(e.target.value)}
                style={{ padding: '4px 6px', fontSize: 11 }}
              >
                {stationCodes.map((code) => (
                  <option key={code} value={code}>
                    {code} — {AIRPORT_MAP[code]?.city ?? code}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn xs primary"
                title={
                  isTr
                    ? `1 Dar Gövde Hangar Bölmesi inşa et (${fmtCompactMoney(narrowHangarQuote.cost)})`
                    : `Build 1 Narrowbody Hangar Bay (${fmtCompactMoney(narrowHangarQuote.cost)})`
                }
                onClick={() => buildMroHangar(activeHangarCode, 'narrow', 1)}
              >
                +{isTr ? 'DG' : 'NB'} ({fmtCompactMoney(narrowHangarQuote.cost)})
              </button>
              <button
                type="button"
                className="btn xs ok"
                title={
                  isTr
                    ? `1 Geniş Gövde Hangar Bölmesi inşa et (${fmtCompactMoney(wideHangarQuote.cost)})`
                    : `Build 1 Widebody Hangar Bay (${fmtCompactMoney(wideHangarQuote.cost)})`
                }
                onClick={() => buildMroHangar(activeHangarCode, 'wide', 1)}
              >
                +{isTr ? 'GG' : 'WB'} ({fmtCompactMoney(wideHangarQuote.cost)})
              </button>
            </div>
            {hangars.length === 0 ? (
              <div className="small muted">
                {isTr
                  ? 'Henüz sahip olunan hangar yok — tüm bakımlar dış MRO fiyatlarıyla yapılır.'
                  : 'No owned hangars yet — all checks use third-party MRO rates.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {hangars.map((h) => (
                  <div key={h.airportCode} className="ops-subrow mono">
                    <span><b>{h.airportCode}</b></span>
                    <span>
                      {isTr ? 'DG' : 'NB'}:{h.narrowBays} · {isTr ? 'GG' : 'WB'}:{h.wideBays}
                    </span>
                    <span className="tag green">{isTr ? '−%30 maliyet' : '−30% cost'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* A / C / D Checks */}
          <div className="card">
            <div className="card-head">
              <div className="card-title">{t('opsMaintTitle')}</div>
              <div className="seg-switch compact">
                <button
                  type="button"
                  className={!showAllMro ? 'active' : ''}
                  onClick={() => setShowAllMro(false)}
                >
                  {isTr ? `Gerekli (${dueCount})` : `Due (${dueCount})`}
                </button>
                <button
                  type="button"
                  className={showAllMro ? 'active' : ''}
                  onClick={() => setShowAllMro(true)}
                >
                  {isTr ? `Tümü (${mroItems.length})` : `All (${mroItems.length})`}
                </button>
              </div>
            </div>

            <div className="slider-one small">
              <div className="lf-row">
                <span className="muted">{isTr ? 'Bakım Bütçe Politikası' : 'Maintenance Budget Policy'}</span>
                <b className="mono">{gameState.airline.maintBudgetPct ?? 100}%</b>
              </div>
              <input
                type="range"
                min={70}
                max={130}
                step={5}
                value={gameState.airline.maintBudgetPct ?? 100}
                onChange={(e) => setMaintBudget(Number(e.target.value))}
              />
            </div>

            {visibleMro.length === 0 ? (
              <div className="info-strip" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={14} />
                <span>
                  {isTr
                    ? 'Tüm uçak bakımları iyi durumda. Planlı bakım veya D-Bakım için "Tümü" görünümüne geçin.'
                    : 'All aircraft checks are healthy. Switch to "All" to schedule checks or D-Check.'}
                </span>
              </div>
            ) : (
              visibleMro.map(({ ac, aPct, cPct, dPct, aLeft, cLeft, dLeft, hasHangar }) => (
                <div key={ac.id} className="ops-maint-item">
                  <div className="lf-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <b className="mono">{ac.reg}</b>
                      <span className="small muted mono">{Math.round(ac.condition)}%</span>
                      {hasHangar && <span className="tag green">Hangar</span>}
                      {(ac.groundedDays || 0) > 0 && (
                        <span className="tag amber">
                          {isTr
                            ? `Yerde / Yenileme: ${ac.groundedDays}g`
                            : `Grounded / Refit: ${ac.groundedDays}d`}
                        </span>
                      )}
                    </div>
                    <span className="asg-btns">
                      <button type="button" className="btn xs ghost" onClick={() => runMaintenance(ac.id)}>
                        {isTr ? 'Onar' : 'Fix'}
                      </button>
                      <button
                        type="button"
                        className={`btn xs ${aPct >= 80 ? 'primary' : 'ghost'}`}
                        onClick={() => runCheck(ac.id, 'A')}
                      >
                        A
                      </button>
                      <button
                        type="button"
                        className={`btn xs ${cPct >= 80 ? 'primary' : 'ghost'}`}
                        onClick={() => runCheck(ac.id, 'C')}
                      >
                        C
                      </button>
                      <button
                        type="button"
                        className={`btn xs ${dPct >= 85 ? 'primary' : 'ghost'}`}
                        title={
                          isTr
                            ? 'Ağır Yapısal D-Bakım (her 22.000 uçuş saatinde)'
                            : 'Heavy Structural D-Check (every 22,000 FH)'
                        }
                        onClick={() => runDCheck(ac.id)}
                      >
                        D
                      </button>
                    </span>
                  </div>
                  <div className="lf-row small muted">
                    <span>{isTr ? 'A-Bakım' : 'A-Check'} ({aLeft} {fhUnit})</span>
                    <span className="mono">{aPct}%</span>
                  </div>
                  <div className="bar-track">
                    <div className={`bar-fill ${aPct >= 95 ? 'low' : aPct >= 75 ? 'mid' : 'good'}`} style={{ width: `${aPct}%` }} />
                  </div>
                  <div className="lf-row small muted">
                    <span>{isTr ? 'C-Bakım' : 'C-Check'} ({cLeft} {fhUnit})</span>
                    <span className="mono">{cPct}%</span>
                  </div>
                  <div className="bar-track">
                    <div className={`bar-fill ${cPct >= 90 ? 'low' : cPct >= 75 ? 'mid' : 'good'}`} style={{ width: `${cPct}%` }} />
                  </div>
                  <div className="lf-row small muted">
                    <span>{isTr ? 'D-Bakım' : 'D-Check'} ({dLeft} {fhUnit} / {isTr ? '22b' : '22k'})</span>
                    <span className="mono">{dPct}%</span>
                  </div>
                  <div className="bar-track">
                    <div className={`bar-fill ${dPct >= 90 ? 'low' : dPct >= 75 ? 'mid' : 'good'}`} style={{ width: `${dPct}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Sub-tab 3: Stations, Gates & 24h Hourly Slot Portfolio */}
      {subTab === 'stations' && (
        <div className="card">
          <div className="card-head">
            <div className="card-title">
              {t('opsGroundTitle')} &amp; {isTr ? 'Slot Portföyü' : 'Slot Portfolio'}
            </div>
            <label className="small muted mono" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock size={11} />
              <select
                value={slotHour}
                onChange={(e) => setSlotHour(Number(e.target.value))}
                style={{ width: 72, padding: '2px 4px', fontSize: 10.5 }}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>
          </div>

          {stationCodes.map((code) => {
            const ap = AIRPORT_MAP[code];
            const cur = gameState.groundHandling?.[code] || 'standard';
            const gMode = getStationGateMode(
              gameState,
              indexes,
              AIRPORT_MAP as unknown as Record<string, AirportRef>,
              code,
            );
            const tr = getAirportTraffic(
              gameState,
              indexes,
              AIRPORT_MAP as unknown as Record<string, AirportRef>,
              code,
            );
            const slotLvl = ap ? getAirportSlotLevel(ap) : 1;
            const rawPortfolio: SlotPortfolio | undefined = gameState.slotPortfolios?.[code];
            const portfolio = rawPortfolio ? evaluateSlotCompliance8020(rawPortfolio) : undefined;
            const ownedAtHour = portfolio?.ownedHourly?.[slotHour] ?? 0;
            const usedAtHour = portfolio?.usedHourly?.[slotHour] ?? 0;
            const noGates = tr.contactGatesTotal === 0;

            return (
              <div key={code} className="ops-st-block">
                <div className="ops-st-head">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <b className="mono">{code}</b>
                    <span className="muted small">{ap?.city}</span>
                    {code === gameState.airline.hubCode && (
                      <span className="tag blue">{isTr ? 'MERKEZ' : 'HUB'}</span>
                    )}
                    <span className={`tag mono${slotLvl === 3 ? ' amber' : ''}`}>L{slotLvl}</span>
                  </span>
                  <span className="muted small mono">
                    {noGates
                      ? t('gateNoJetbridge')
                      : `${t('gatesLbl')} ${tr.contactGatesUsed}/${tr.contactGatesTotal} (${tr.gateOccupancyPct}%)`}
                  </span>
                </div>

                <div className="ops-row">
                  <span className="muted small">{t('groundLbl')}</span>
                  <div className="seg-switch compact">
                    {(['economy', 'standard', 'self'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        className={cur === tier ? 'active' : ''}
                        onClick={() => upgradeStation(code, 'ground', tier)}
                      >
                        {t(tier === 'economy' ? 'ghEconomy' : tier === 'self' ? 'ghSelf' : 'ghStandard')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ops-row">
                  <span className="muted small">{t('gatesLbl')}</span>
                  <div className="seg-switch compact">
                    <button
                      type="button"
                      className={gMode === 'contact' ? 'active' : ''}
                      disabled={noGates}
                      onClick={() => upgradeStation(code, 'gate', 'contact')}
                    >
                      {t('gateContact')}
                    </button>
                    <button
                      type="button"
                      className={gMode === 'remote' ? 'active' : ''}
                      onClick={() => upgradeStation(code, 'gate', 'remote')}
                    >
                      {t('gateRemote')}
                    </button>
                  </div>
                </div>

                {slotLvl >= 2 && (
                  <div className="ops-row">
                    <span className="small muted mono">
                      Slot {String(slotHour).padStart(2, '0')}Z: <b>{usedAtHour}/{ownedAtHour}</b>
                      {portfolio && (
                        <span
                          className={`tag ${portfolio.compliant8020 ? 'green' : 'low'}`}
                          style={{ marginLeft: 5 }}
                        >
                          80/20 {Math.round(portfolio.weeklyUtilization * 100)}%
                        </span>
                      )}
                    </span>
                    <span className="asg-btns">
                      <button
                        type="button"
                        className="btn xs ghost"
                        disabled={ownedAtHour <= 0}
                        onClick={() => releaseSlots(code, slotHour, 1)}
                      >
                        −Slot
                      </button>
                      <button
                        type="button"
                        className="btn xs primary"
                        onClick={() => leaseSlots(code, slotHour, 1)}
                      >
                        +Slot
                      </button>
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
