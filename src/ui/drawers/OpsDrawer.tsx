import React, { useMemo, useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Users, Wrench } from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, DIRECTORS } from '../../data';
import { computeAircraftCrewPlan, getCrewRequirements } from '../../sim/crew';
import { SimIndexes } from '../../sim/indexes';
import { getAirportTraffic, getStationGateMode } from '../../sim/turnaround';
import type { AircraftTypeRef, AirportRef } from '../../sim/types';
import { fmtCompactMoney } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';

type OpsSubTab = 'crew' | 'mro' | 'stations';

/**
 * Operations drawer split into 3 clean segmented sub-tabs:
 * - Crew & Directors
 * - MRO & Checks (defaulting to actionable checks due, showing refit groundedDays)
 * - Stations & Gates (ground tiers & gate modes per station)
 */
export const OpsDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const hireDirector = useSimStore((s) => s.hireDirector);
  const hireCrew = useSimStore((s) => s.hireCrew);
  const autoFillCrew = useSimStore((s) => s.autoFillCrew);
  const setCrewPolicy = useSimStore((s) => s.setCrewPolicy);
  const runCheck = useSimStore((s) => s.runCheck);
  const runMaintenance = useSimStore((s) => s.runMaintenance);
  const upgradeStation = useSimStore((s) => s.upgradeStation);
  const setMaintBudget = useSimStore((s) => s.setMaintBudget);

  const [subTab, setSubTab] = useState<OpsSubTab>('crew');
  const [showAllMro, setShowAllMro] = useState(false);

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

  const mroItems = useMemo(() => {
    if (!gameState) return [];
    return (gameState.fleet || [])
      .filter((ac) => ac.ownership !== 'wet')
      .map((ac) => {
        const aPct = Math.min(100, Math.round(((ac.fhSinceA || 0) / 500) * 100));
        const cPct = Math.min(100, Math.round(((ac.fhSinceC || 0) / 3500) * 100));
        const aLeft = Math.max(0, Math.round(500 - (ac.fhSinceA || 0)));
        const cLeft = Math.max(0, Math.round(3500 - (ac.fhSinceC || 0)));
        const actionable =
          (ac.groundedDays || 0) > 0 || aPct >= 75 || cPct >= 75 || ac.condition < 82;
        return { ac, aPct, cPct, aLeft, cLeft, actionable };
      })
      .sort(
        (a, b) =>
          Number(b.ac.groundedDays > 0) - Number(a.ac.groundedDays > 0) ||
          Math.max(b.aPct, b.cPct) - Math.max(a.aPct, a.cPct),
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="seg-switch full">
        <button
          type="button"
          className={subTab === 'crew' ? 'active' : ''}
          onClick={() => setSubTab('crew')}
        >
          <Users size={12} />
          <span>Crew &amp; Directors</span>
          {crewReq.shortage > 0 && <span className="tag low">{crewReq.shortage}</span>}
        </button>
        <button
          type="button"
          className={subTab === 'mro' ? 'active' : ''}
          onClick={() => setSubTab('mro')}
        >
          <Wrench size={12} />
          <span>MRO &amp; Checks</span>
          {dueCount > 0 && <span className="tag amber">{dueCount}</span>}
        </button>
        <button
          type="button"
          className={subTab === 'stations' ? 'active' : ''}
          onClick={() => setSubTab('stations')}
        >
          <Building2 size={12} />
          <span>Stations &amp; Gates</span>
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
                    <button
                      type="button"
                      className="btn xs ghost"
                      onClick={() => hireCrew(cr.role, 1)}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      className="btn xs ghost"
                      onClick={() => hireCrew(cr.role, 5)}
                    >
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
                    <span>
                      <b>{ac.reg}</b>
                    </span>
                    <span>
                      {cp.setsNeeded}× {t('crewSetsLbl')}
                    </span>
                    <span>
                      {cp.dutyPerSetH}h / {cp.restRequiredH}h {t('restLbl')}
                    </span>
                    {cp.reliefNeeded && <span className="tag blue">E1→E{cp.setsNeeded}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Sub-tab 2: MRO & Checks */}
      {subTab === 'mro' && (
        <>
          <div className="card">
            <div className="card-head">
              <div className="card-title">{t('opsMaintTitle')}</div>
              <div className="seg-switch compact">
                <button
                  type="button"
                  className={!showAllMro ? 'active' : ''}
                  onClick={() => setShowAllMro(false)}
                >
                  Due ({dueCount})
                </button>
                <button
                  type="button"
                  className={showAllMro ? 'active' : ''}
                  onClick={() => setShowAllMro(true)}
                >
                  All ({mroItems.length})
                </button>
              </div>
            </div>

            <div className="slider-one small">
              <div className="lf-row">
                <span className="muted">Maintenance Budget Policy</span>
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
              <div
                className="info-strip"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <CheckCircle2 size={14} />
                <span>All aircraft checks are healthy. Switch to &ldquo;All&rdquo; to inspect full fleet.</span>
              </div>
            ) : (
              visibleMro.map(({ ac, aPct, cPct, aLeft, cLeft }) => (
                <div key={ac.id} className="ops-maint-item">
                  <div className="lf-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <b className="mono">{ac.reg}</b>
                      <span className="small muted mono">{Math.round(ac.condition)}%</span>
                      {(ac.groundedDays || 0) > 0 && (
                        <span className="tag amber">Grounded / Refit: {ac.groundedDays}d</span>
                      )}
                    </div>
                    <span className="asg-btns">
                      <button
                        type="button"
                        className="btn xs ghost"
                        onClick={() => runMaintenance(ac.id)}
                      >
                        Repair
                      </button>
                      <button
                        type="button"
                        className={`btn xs ${aPct >= 80 ? 'primary' : 'ghost'}`}
                        onClick={() => runCheck(ac.id, 'A')}
                      >
                        {t('aCheckBtn')}
                      </button>
                      <button
                        type="button"
                        className={`btn xs ${cPct >= 80 ? 'primary' : 'ghost'}`}
                        onClick={() => runCheck(ac.id, 'C')}
                      >
                        {t('cCheckBtn')}
                      </button>
                    </span>
                  </div>
                  <div className="lf-row small muted">
                    <span>
                      A-Check ({aLeft} FH {t('fhRemaining')})
                    </span>
                    <span className="mono">{aPct}%</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${aPct >= 95 ? 'low' : aPct >= 75 ? 'mid' : 'good'}`}
                      style={{ width: `${aPct}%` }}
                    />
                  </div>
                  <div className="lf-row small muted">
                    <span>
                      C-Check ({cLeft} FH {t('fhRemaining')})
                    </span>
                    <span className="mono">{cPct}%</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${cPct >= 90 ? 'low' : cPct >= 75 ? 'mid' : 'good'}`}
                      style={{ width: `${cPct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Sub-tab 3: Stations & Gates */}
      {subTab === 'stations' && (
        <div className="card">
          <div className="card-title">
            {t('opsGroundTitle')} <span className="muted small">({t('ghSetupCost')})</span>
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
            const noGates = tr.contactGatesTotal === 0;
            return (
              <div key={code} className="ops-st-block">
                <div className="ops-st-head">
                  <span>
                    <b className="mono">{code}</b>{' '}
                    <span className="muted small">{ap?.city}</span>
                    {code === gameState.airline.hubCode && (
                      <span className="tag blue" style={{ marginLeft: 4 }}>
                        HUB
                      </span>
                    )}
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
