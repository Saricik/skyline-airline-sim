import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Layers,
  ShieldAlert,
  Users,
  Wrench,
} from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, CRISES, DIRECTORS, getAirportSlotLevel } from '../../data';
import { formatFamilyName } from '../../data/search';
import { computeAircraftCrewPlan, getCrewRequirements } from '../../sim/crew';
import {
  CRISIS_POLICY_LABELS,
  getCrisisPolicyChoice,
  type CrisisLogEntry,
  type CrisisPolicyChoiceIndex,
} from '../../sim/crisisPolicy';
import { SimIndexes } from '../../sim/indexes';
import {
  A_CHECK_INTERVAL_FH,
  C_CHECK_INTERVAL_FH,
  D_CHECK_INTERVAL_FH,
  computeFleetCommonality,
  computeHangarBuildQuote,
  hasEligibleMroHangar,
} from '../../sim/mro';
import { evaluateSlotCompliance8020, getHourlySlotAvailability } from '../../sim/slots';
import {
  createDefaultStationInvestment,
  getStationInvestmentQuote,
  type StationInvestmentKind,
  type StationInvestmentState,
} from '../../sim/stationInvestments';
import {
  computeGateAssignmentOutcome,
  getAirportTraffic,
  getStationGateMode,
} from '../../sim/turnaround';
import type { AircraftTypeRef, AirportRef, SlotPortfolio } from '../../sim/types';
import { fmtCompactMoney } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';

type OpsSubTab = 'crew' | 'mro' | 'stations' | 'crisis';

const POLICY_MODES: readonly CrisisPolicyChoiceIndex[] = [0, 1, 2];
const STATION_INVESTMENT_KINDS: Array<{
  kind: StationInvestmentKind;
  tr: string;
  en: string;
}> = [
  { kind: 'checkIn', tr: 'Check-In', en: 'Check-In' },
  { kind: 'gse', tr: 'GSE', en: 'GSE' },
  { kind: 'cargoFacility', tr: 'Kargo Deposu', en: 'Cargo Facility' },
  { kind: 'dedicatedGate', tr: 'Özel Körük', en: 'Dedicated Gate' },
];

/**
 * Operations drawer split into 4 clean segmented sub-tabs:
 * - Crew & Directors
 * - MRO & Checks (Fleet Commonality & CCQ dashboard, Hangar Bays narrow/wide, A/C/D-Checks, refit groundedDays)
 * - Stations & Gates (ground tiers, Contact/Remote gates, Level-3 Peak Slot Scarcity + Secondary Market, Station Investments)
 * - Crisis Playbook (standing policies executed cleanly in the background + Crisis History log)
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
  const upgradeStationInvestment = useSimStore((s) => s.upgradeStationInvestment);
  const setMaintBudget = useSimStore((s) => s.setMaintBudget);
  const leaseSlots = useSimStore((s) => s.leaseSlots);
  const releaseSlots = useSimStore((s) => s.releaseSlots);
  const setCrisisPolicy = useSimStore((s) => s.setCrisisPolicy);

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
        <button
          type="button"
          className={subTab === 'crisis' ? 'active' : ''}
          onClick={() => setSubTab('crisis')}
        >
          <ShieldAlert size={12} />
          <span>{isTr ? 'Kriz Yönetimi' : 'Crisis Playbook'}</span>
          {(gameState.crisisHistory?.length ?? 0) > 0 && (
            <span className="tag blue">{gameState.crisisHistory?.length}</span>
          )}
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

      {/* Sub-tab 3: Stations, Gates, Level-3 Peak Slot Scarcity & Station Investments */}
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

            const inv: StationInvestmentState =
              (gameState.stationInvestments?.[code] as StationInvestmentState | undefined) ??
              createDefaultStationInvestment(code);
            const gateOutcome = ap
              ? computeGateAssignmentOutcome(
                  ap as unknown as AirportRef,
                  slotHour,
                  Math.max(1, Math.round(tr.totalDailyDeps / 14)),
                  inv.dedicatedGates,
                  gMode === 'remote',
                )
              : null;
            const slotAvail =
              ap && slotLvl >= 2
                ? getHourlySlotAvailability(
                    ap as unknown as AirportRef,
                    slotHour,
                    undefined,
                    ownedAtHour,
                  )
                : null;

            return (
              <div key={code} className="ops-st-block" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div className="ops-st-head">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                    <b className="mono">{code}</b>
                    <span className="muted small">{ap?.city}</span>
                    {code === gameState.airline.hubCode && (
                      <span className="tag blue">{isTr ? 'MERKEZ' : 'HUB'}</span>
                    )}
                    <span className={`tag mono${slotLvl === 3 ? ' low' : slotLvl === 2 ? ' amber' : ' green'}`}>
                      L{slotLvl}
                    </span>
                  </span>
                  <span className="muted small mono">
                    {noGates
                      ? t('gateNoJetbridge')
                      : `${t('contactGate')} ${tr.contactGatesUsed}/${tr.contactGatesTotal + inv.dedicatedGates} (${tr.gateOccupancyPct}%)`}
                  </span>
                </div>

                {/* Contact Gate vs Remote Stand occupancy breakdown */}
                {gateOutcome && (
                  <div className="ops-subrow mono" style={{ fontSize: 10 }}>
                    <span>
                      {t('contactGate')}: <b>{tr.contactGatesTotal + inv.dedicatedGates}</b>
                      {inv.dedicatedGates > 0 ? ` (+${inv.dedicatedGates} ${isTr ? 'özel' : 'ded.'})` : ''} ·{' '}
                      {t('remoteStand')}: <b>{tr.remoteStandsTotal}</b>
                    </span>
                    <span className={`tag ${gateOutcome.gateType === 'remote' ? 'amber' : 'green'}`}>
                      {gateOutcome.gateType === 'remote'
                        ? isTr ? 'Açık Park (+14dk)' : 'Remote (+14m)'
                        : isTr ? 'Körük' : 'Contact'}
                    </span>
                  </div>
                )}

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
                      {t('contactGate')}
                    </button>
                    <button
                      type="button"
                      className={gMode === 'remote' ? 'active' : ''}
                      onClick={() => upgradeStation(code, 'gate', 'remote')}
                    >
                      {t('remoteStand')}
                    </button>
                  </div>
                </div>

                {/* Realistic Level-2/3 Hourly Slot Scarcity + Secondary Market */}
                {slotLvl >= 2 && slotAvail && (
                  <div
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      borderRadius: 5,
                      padding: '5px 7px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div className="ops-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                      <span className="small mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        <b>{String(slotHour).padStart(2, '0')}:00</b>
                        <span className={`tag ${slotAvail.isPeakHour ? 'low' : 'green'}`}>
                          {slotAvail.isPeakHour ? t('peakHourBadge') : t('offPeakBadge')}
                        </span>
                        <span>
                          {t('incumbentLoad')}: <b>{slotAvail.incumbentUsed}/{slotAvail.capacity}</b>
                        </span>
                        <span className={slotAvail.freePoolRemaining === 0 ? 'neg' : 'pos'}>
                          {t('freePoolRemaining')}: <b>{slotAvail.freePoolRemaining}</b>
                        </span>
                      </span>
                    </div>

                    <div className="ops-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                      <span className="small muted mono">
                        {isTr ? 'Sahip:' : 'Owned:'} <b>{usedAtHour}/{ownedAtHour}</b>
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
                        {slotAvail.freePoolRemaining > 0 ? (
                          <button
                            type="button"
                            className="btn xs primary"
                            onClick={() => leaseSlots(code, slotHour, 1, false)}
                            title={fmtCompactMoney(slotAvail.poolLeasePriceUsd)}
                          >
                            +{isTr ? 'Havuz' : 'Pool'} ({fmtCompactMoney(slotAvail.poolLeasePriceUsd)})
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn xs ok"
                            disabled={slotAvail.secondaryMarketAvailable <= 0}
                            onClick={() => leaseSlots(code, slotHour, 1, true)}
                            title={t('buySecondarySlot')}
                          >
                            {t('secondaryMarket')} ({fmtCompactMoney(slotAvail.secondaryPriceUsd)})
                          </button>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                {/* Station Investments: Check-In, GSE, Cargo Facility, Dedicated Gates */}
                {ap && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingTop: 2 }}>
                    <span className="small muted" style={{ fontWeight: 700, fontSize: 9.5 }}>
                      {t('stationInvestmentsTitle')}
                    </span>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gap: 4,
                      }}
                    >
                      {STATION_INVESTMENT_KINDS.map((sk) => {
                        const q = getStationInvestmentQuote(
                          ap as unknown as AirportRef,
                          inv,
                          sk.kind,
                        );
                        const curLvl =
                          sk.kind === 'checkIn'
                            ? inv.checkInTier
                            : sk.kind === 'gse'
                              ? inv.gseTier
                              : sk.kind === 'cargoFacility'
                                ? inv.cargoFacilityTier
                                : inv.dedicatedGates;
                        const label = isTr ? sk.tr : sk.en;
                        return (
                          <button
                            key={sk.kind}
                            type="button"
                            className={`btn xs ${q.ok ? 'ghost' : 'primary'}`}
                            disabled={!q.ok}
                            onClick={() => upgradeStationInvestment(code, sk.kind)}
                            style={{
                              justifyContent: 'space-between',
                              fontSize: 9.6,
                              padding: '3px 6px',
                            }}
                            title={
                              q.ok
                                ? `${label} → ${q.nextLevel} (${fmtCompactMoney(q.costUsd)})`
                                : `${label} Max (${curLvl})`
                            }
                          >
                            <span>
                              {label} <b>L{curLvl}</b>
                            </span>
                            <span className="mono muted">
                              {q.ok ? fmtCompactMoney(q.costUsd) : 'MAX'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tab 4: Background Crisis Management Playbook */}
      {subTab === 'crisis' && (
        <>
          <div className="card" style={{ gap: 8 }}>
            <div className="card-head">
              <div className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldAlert size={13} />
                <span>{t('crisisMgmtTitle')}</span>
              </div>
              <span className="tag green">{isTr ? 'Arka Plan Otomatik' : 'Auto Background'}</span>
            </div>
            <div className="small muted">
              {isTr
                ? 'Krizler artık oyunu veya Hafta Atla akışını durdurmaz; aşağıdaki kalıcı politikalara göre arka planda anında uygulanır.'
                : 'Crises never pause the game or Skip Weeks; they execute automatically in the background per your standing policies below.'}
            </div>

            {CRISES.map((crisis) => {
              const selectedIdx: CrisisPolicyChoiceIndex =
                gameState.crisisPolicies?.[crisis.id] !== undefined
                  ? (gameState.crisisPolicies[crisis.id] as CrisisPolicyChoiceIndex)
                  : 1;
              return (
                <div
                  key={crisis.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '8px 9px',
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <b style={{ fontSize: 11.5 }}>{isTr ? crisis.trTitle : crisis.enTitle}</b>
                      {crisis.region && <span className="tag mono">{crisis.region}</span>}
                    </div>
                    <div className="small muted" style={{ fontSize: 10.2, marginTop: 2 }}>
                      {isTr ? crisis.trDesc : crisis.enDesc}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
                    {POLICY_MODES.map((idx) => {
                      const resolved = getCrisisPolicyChoice(crisis, { [crisis.id]: idx });
                      const ch = resolved.choice;
                      const lbl = CRISIS_POLICY_LABELS[idx];
                      const active = selectedIdx === idx;
                      const cashStr = ch.cash === 0 ? '$0' : fmtCompactMoney(ch.cash);
                      const repPct = ch.rep ? `${ch.rep > 0 ? '+' : ''}${ch.rep.toFixed(2)}★` : '0★';
                      const otpImpact = ch.delayBoost
                        ? `OTP ${ch.delayBoost > 0 ? '-' : '+'}${Math.round(Math.abs(ch.delayBoost) * 100)}%`
                        : 'OTP 0%';
                      const demImpact =
                        ch.demandMult && ch.demandMult !== 1
                          ? `${isTr ? 'Talep' : 'Dem'} ${ch.demandMult > 1 ? '+' : ''}${Math.round((ch.demandMult - 1) * 100)}%`
                          : `${isTr ? 'Talep' : 'Dem'} 0%`;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCrisisPolicy(crisis.id, idx)}
                          style={{
                            border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                            background: active ? 'var(--accent-soft)' : 'var(--bg-card)',
                            borderRadius: 6,
                            padding: '6px 5px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                            color: 'var(--text)',
                          }}
                        >
                          <span style={{ fontSize: 10, fontWeight: 800 }}>
                            {isTr ? lbl.tr : lbl.en}
                            {idx === 1 ? (isTr ? ' ★' : ' ★') : ''}
                          </span>
                          <span className="mono" style={{ fontSize: 9.2, color: ch.cash < 0 ? 'var(--red)' : 'var(--green)' }}>
                            {cashStr}
                          </span>
                          <span className="mono muted" style={{ fontSize: 8.8 }}>
                            {otpImpact} · {repPct}
                          </span>
                          <span className="mono muted" style={{ fontSize: 8.8 }}>
                            {demImpact}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card" style={{ gap: 6 }}>
            <div className="card-head">
              <div className="card-title">{t('crisisHistoryTitle')}</div>
              <span className="tag mono">{gameState.crisisHistory?.length ?? 0}</span>
            </div>
            {!gameState.crisisHistory || gameState.crisisHistory.length === 0 ? (
              <div className="small muted">{t('noCrisisHistory')}</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 240, overflowY: 'auto' }}>
                {([...gameState.crisisHistory] as CrisisLogEntry[])
                  .reverse()
                  .slice(0, 30)
                  .map((entry, idx) => {
                    const pLbl = CRISIS_POLICY_LABELS[entry.choiceIndex] ?? CRISIS_POLICY_LABELS[1];
                    return (
                    <div key={`${entry.day}_${entry.crisisId}_${idx}`} className="ops-subrow" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '5px 7px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 6 }}>
                        <span className="mono" style={{ fontSize: 10 }}>
                          <b>{t('dayLabel')} {entry.day}</b> · {isTr ? entry.titleTr : entry.titleEn}
                        </span>
                        <span className="tag blue" style={{ fontSize: 8.5 }}>
                          {isTr ? pLbl.tr : pLbl.en}
                        </span>
                      </div>
                      <div className="small muted" style={{ fontSize: 9.8 }}>
                        {isTr ? entry.choiceTr : entry.choiceEn}
                      </div>
                      <div className="mono small" style={{ fontSize: 9.2 }}>
                        <span className={entry.cashDelta < 0 ? 'neg' : 'pos'}>
                          {entry.cashDelta === 0 ? '$0' : fmtCompactMoney(entry.cashDelta)}
                        </span>
                        {' · '}
                        <span className={entry.repDelta < 0 ? 'neg' : 'pos'}>
                          {entry.repDelta > 0 ? '+' : ''}{entry.repDelta.toFixed(2)}★
                        </span>
                      </div>
                    </div>
                    );
                  })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
