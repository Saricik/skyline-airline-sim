import React, { useMemo, useState } from 'react';
import { FastForward, ShieldCheck, Wallet } from 'lucide-react';
import { CURRENCIES } from '../../data';
import { fmtCompactMoney, fmtMoney, fmtNum } from '../../i18n/i18n';
import type { HistoryEntry } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';

type ChartMode = 'fin' | 'ops' | 'seg';

const CREDIT_LIMIT_BY_RATING: Record<string, number> = {
  AAA: 120_000_000,
  AA: 80_000_000,
  A: 50_000_000,
  BBB: 28_000_000,
  BB: 12_000_000,
};

const FinanceHistoryChart: React.FC<{
  history: HistoryEntry[];
  mode: ChartMode;
  segBizLabel: string;
  segTourLabel: string;
  segTransLabel: string;
  emptyLabel: string;
}> = ({ history, mode, segBizLabel, segTourLabel, segTransLabel, emptyLabel }) => {
  const W = 340;
  const H = 148;
  const padX = 10;
  const padY = 20;

  if (!history.length) {
    return (
      <div
        style={{
          height: H,
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
          borderRadius: 4,
          color: 'var(--text-muted)',
          fontSize: 11.5,
        }}
      >
        {emptyLabel}
      </div>
    );
  }

  const slice = history.slice(-60);
  const step = (W - padX * 2) / Math.max(1, slice.length);
  const barW = Math.max(2, step * 0.64);

  if (mode === 'ops') {
    let minC = Infinity;
    let maxC = -Infinity;
    for (const d of slice) {
      if (d.cash < minC) minC = d.cash;
      if (d.cash > maxC) maxC = d.cash;
    }
    const cSpan = Math.max(100_000, maxC - minC);
    const lfPts = slice
      .map((d, i) => {
        const x = padX + i * step + step / 2;
        const y = H - 14 - (Math.min(100, Math.max(0, d.avgLF || 0)) / 100) * (H - padY - 18);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const cashPts = slice
      .map((d, i) => {
        const x = padX + i * step + step / 2;
        const y = H - 14 - ((d.cash - minC) / cSpan) * (H - padY - 18);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const last = slice[slice.length - 1];
    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="fin-canvas"
        style={{ background: 'var(--bg-subtle)' }}
        role="img"
        aria-label="Load Factor and Cash trend"
      >
        <line x1={padX} y1={H - 14} x2={W - padX} y2={H - 14} stroke="var(--border)" strokeWidth="1" />
        <polyline fill="none" stroke="var(--green)" strokeWidth="2" points={lfPts} />
        <polyline fill="none" stroke="var(--accent)" strokeWidth="2" points={cashPts} />
        <text x={padX} y={13} fill="var(--green)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          LF% {last.avgLF || 0}%
        </text>
        <text x={96} y={13} fill="var(--accent)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          CASH {fmtCompactMoney(last.cash || 0)}
        </text>
      </svg>
    );
  }

  if (mode === 'seg') {
    const maxP = Math.max(
      10,
      ...slice.map((d) => (d.bizPax || 0) + (d.tourPax || 0) + (d.transferPax || 0)),
    );
    const chartH = H - 30;
    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="fin-canvas"
        style={{ background: 'var(--bg-subtle)' }}
        role="img"
        aria-label="Passenger segment mix"
      >
        {slice.map((d, i) => {
          const x = padX + i * step + (step - barW) / 2;
          const bH = ((d.bizPax || 0) / maxP) * chartH;
          const tH = ((d.tourPax || 0) / maxP) * chartH;
          const cH = ((d.transferPax || 0) / maxP) * chartH;
          const base = H - 10;
          return (
            <g key={d.day}>
              <rect x={x} y={base - bH} width={barW} height={bH} fill="var(--accent)" />
              <rect x={x} y={base - bH - tH} width={barW} height={tH} fill="var(--amber)" />
              <rect x={x} y={base - bH - tH - cH} width={barW} height={cH} fill="var(--green)" />
            </g>
          );
        })}
        <text x={padX} y={13} fill="var(--accent)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          {segBizLabel}
        </text>
        <text x={74} y={13} fill="var(--amber)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          {segTourLabel}
        </text>
        <text x={144} y={13} fill="var(--green)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          {segTransLabel}
        </text>
      </svg>
    );
  }

  // Default: Revenue & Net Profit bar chart
  const maxAbs = Math.max(10_000, ...slice.map((d) => Math.max(Math.abs(d.rev), Math.abs(d.profit))));
  const zeroY = 22 + (H - 36) * 0.66;
  const scale = ((H - 36) * 0.62) / maxAbs;
  const last = slice[slice.length - 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="fin-canvas"
      style={{ background: 'var(--bg-subtle)' }}
      role="img"
      aria-label="Revenue and net profit history"
    >
      <line x1={padX} y1={zeroY} x2={W - padX} y2={zeroY} stroke="var(--border-strong)" strokeWidth="1" />
      {slice.map((d, i) => {
        const x = padX + i * step + (step - barW) / 2;
        const rH = Math.max(0, d.rev * scale);
        const pH = Math.abs(d.profit * scale);
        return (
          <g key={d.day}>
            <rect
              x={x}
              y={zeroY - rH}
              width={barW}
              height={rH}
              fill="var(--accent)"
              opacity="0.22"
            />
            {d.profit >= 0 ? (
              <rect x={x} y={zeroY - pH} width={barW} height={pH} fill="var(--green)" rx="1" />
            ) : (
              <rect
                x={x}
                y={zeroY}
                width={barW}
                height={Math.min(H - 8 - zeroY, pH)}
                fill="var(--red)"
                rx="1"
              />
            )}
          </g>
        );
      })}
      <text x={padX} y={13} fill="var(--text-muted)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
        REV {fmtCompactMoney(last.rev)}
      </text>
      <text
        x={124}
        y={13}
        fill={last.profit >= 0 ? 'var(--green)' : 'var(--red)'}
        fontSize="9.5"
        fontWeight="700"
        fontFamily="monospace"
      >
        NET {last.profit >= 0 ? '+' : ''}
        {fmtCompactMoney(last.profit)}
      </text>
    </svg>
  );
};

export const FinanceDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const takeLoan = useSimStore((s) => s.takeLoan);
  const repayLoan = useSimStore((s) => s.repayLoan);
  const fuelHedge = useSimStore((s) => s.fuelHedge);
  const updateBrand = useSimStore((s) => s.updateBrand);
  const setCrewPolicy = useSimStore((s) => s.setCrewPolicy);
  const openModal = useSimStore((s) => s.openModal);

  const [chartMode, setChartMode] = useState<ChartMode>('fin');

  const pl = gameState?.lastPL ?? {
    day: 0,
    ticketRev: 0,
    cargoRev: 0,
    ancillaryRev: 0,
    ffpRev: 0,
    hedgeDelta: 0,
    fxDelta: 0,
    fuelCost: 0,
    airportCost: 0,
    atcCost: 0,
    deicingCost: 0,
    curfewCost: 0,
    crewMaintCost: 0,
    amenityCost: 0,
    delayCompCost: 0,
    leaseCost: 0,
    loanCost: 0,
    ffpCost: 0,
    directorCost: 0,
    totalCost: 0,
    totalRev: 0,
    netProfit: 0,
    totalPax: 0,
    bizPax: 0,
    tourPax: 0,
    transferPax: 0,
    totalCap: 0,
    totalASK: 0,
    totalRPK: 0,
    avgLF: 0,
    otpPct: 0,
    macroIndex: 1,
  };

  const creditLimit = useMemo(() => {
    const rating = gameState?.airline.creditRating || 'A';
    return CREDIT_LIMIT_BY_RATING[rating] ?? 50_000_000;
  }, [gameState?.airline.creditRating]);

  if (!gameState) return null;

  const auto = gameState.airline.automation;
  const mac = gameState.macro || { demandIndex: 1.0, phase: 'steady' };
  const macLbl = t(mac.phase === 'boom' ? 'macroBoom' : mac.phase === 'soft' ? 'macroSoft' : 'macroSteady');
  const totRev = pl.totalRev || pl.ticketRev + pl.cargoRev + pl.ancillaryRev + pl.ffpRev;
  const totCost =
    pl.totalCost ||
    pl.fuelCost +
      pl.airportCost +
      pl.atcCost +
      pl.deicingCost +
      pl.crewMaintCost +
      pl.amenityCost +
      pl.delayCompCost +
      pl.leaseCost +
      pl.loanCost +
      pl.ffpCost +
      pl.directorCost;
  const ffpNet = (pl.ffpRev || 0) - (pl.ffpCost || 0);
  const debtUsed = (gameState.loans || []).reduce((acc, ln) => acc + ln.remaining, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Cash header + Skip Weeks trigger */}
      <div className="card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <div className="small muted" style={{ display: 'flex', alignItems: 'center', gap: 4, textTransform: 'uppercase', fontWeight: 700, fontSize: 9.5 }}>
            <Wallet size={12} />
            <span>Cash Balance</span>
          </div>
          <div className={`mono ${gameState.airline.cash >= 0 ? 'pos' : 'neg'}`} style={{ fontSize: 18, fontWeight: 800 }}>
            {fmtCompactMoney(gameState.airline.cash)}
          </div>
          <div className="small muted mono">
            {t('creditRatingLbl')}: <b>{gameState.airline.creditRating || 'A'}</b> · Debt {fmtCompactMoney(debtUsed)}
          </div>
        </div>
        <button
          type="button"
          className="btn primary"
          onClick={() => openModal('skipWeeks')}
        >
          <FastForward size={13} />
          <span>{t('skipWeeks')}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi">
          <span className="lbl">{t('totalPax')}</span>
          <b className="mono">{fmtNum(pl.totalPax)}</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('avgLF')}</span>
          <b className="mono">{pl.avgLF}%</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('macroIndex')}</span>
          <b className={`mono ${mac.demandIndex >= 1.02 ? 'pos' : mac.demandIndex <= 0.96 ? 'neg' : ''}`}>
            {Math.round(mac.demandIndex * 100)} ({macLbl})
          </b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('kpiRask')}</span>
          <b className="mono">{pl.totalASK > 0 ? ((totRev / pl.totalASK) * 100).toFixed(1) : '0.0'}¢</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('kpiCask')}</span>
          <b className="mono">{pl.totalASK > 0 ? ((totCost / pl.totalASK) * 100).toFixed(1) : '0.0'}¢</b>
        </div>
        <div className="kpi">
          <span className="lbl">{t('kpiYield')}</span>
          <b className="mono">${pl.totalRPK > 0 ? (pl.ticketRev / pl.totalRPK).toFixed(2) : '0.00'}</b>
        </div>
      </div>

      {/* Multi-day SVG chart */}
      <div className="card">
        <div className="fin-chart-head">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="card-title">{t('chartTitle')}</div>
            <div className="seg-switch compact">
              <button type="button" className={chartMode === 'fin' ? 'active' : ''} onClick={() => setChartMode('fin')}>
                {t('chartModeFin')}
              </button>
              <button type="button" className={chartMode === 'ops' ? 'active' : ''} onClick={() => setChartMode('ops')}>
                {t('chartModeOps')}
              </button>
              <button type="button" className={chartMode === 'seg' ? 'active' : ''} onClick={() => setChartMode('seg')}>
                {t('chartModeSeg')}
              </button>
            </div>
          </div>
        </div>
        <FinanceHistoryChart
          history={gameState.history || []}
          mode={chartMode}
          segBizLabel={t('segBiz')}
          segTourLabel={t('segTour')}
          segTransLabel={t('segTrans')}
          emptyLabel={t('noHistoryYet')}
        />
      </div>

      {/* Daily P&L */}
      <div className="card">
        <div className="card-title">{t('plToday')}</div>
        <div className="pl-row pos"><span>{t('revTicket')}</span><b className="mono">+{fmtMoney(pl.ticketRev)}</b></div>
        <div className="pl-row pos"><span>{t('revCargo')}</span><b className="mono">+{fmtMoney(pl.cargoRev || 0)}</b></div>
        <div className="pl-row pos"><span>{t('revAncillary')}</span><b className="mono">+{fmtMoney(pl.ancillaryRev)}</b></div>
        <div className={`pl-row ${ffpNet >= 0 ? 'pos' : 'neg'}`}>
          <span>{t('revFfp')}</span>
          <b className="mono">{ffpNet >= 0 ? '+' : ''}{fmtMoney(ffpNet)}</b>
        </div>
        <div className={`pl-row ${pl.hedgeDelta >= 0 ? 'pos' : 'neg'}`}>
          <span>{t('revHedge')}</span>
          <b className="mono">{pl.hedgeDelta >= 0 ? '+' : ''}{fmtMoney(pl.hedgeDelta)}</b>
        </div>
        <div className={`pl-row ${pl.fxDelta >= 0 ? 'pos' : 'neg'}`}>
          <span>{t('revFx')}</span>
          <b className="mono">{pl.fxDelta >= 0 ? '+' : ''}{fmtMoney(pl.fxDelta)}</b>
        </div>
        <div className="pl-row neg"><span>{t('costFuel')}</span><b className="mono">-{fmtMoney(pl.fuelCost)}</b></div>
        <div className="pl-row neg"><span>{t('costAirport')}</span><b className="mono">-{fmtMoney(pl.airportCost)}</b></div>
        <div className="pl-row neg"><span>{t('costAtc')}</span><b className="mono">-{fmtMoney(pl.atcCost || 0)}</b></div>
        <div className="pl-row neg"><span>{t('costDeicing')}</span><b className="mono">-{fmtMoney(pl.deicingCost || 0)}</b></div>
        <div className="pl-row neg"><span>{t('costCrewMaint')}</span><b className="mono">-{fmtMoney(pl.crewMaintCost)}</b></div>
        <div className="pl-row neg"><span>{t('wfAmenity')}</span><b className="mono">-{fmtMoney(pl.amenityCost || 0)}</b></div>
        <div className="pl-row neg"><span>{t('costDelayComp')}</span><b className="mono">-{fmtMoney(pl.delayCompCost)}</b></div>
        <div className="pl-row neg"><span>{t('costLease')}</span><b className="mono">-{fmtMoney(pl.leaseCost)}</b></div>
        {(pl.loanCost || 0) > 0 && (
          <div className="pl-row neg"><span>{t('costInterest')}</span><b className="mono">-{fmtMoney(pl.loanCost)}</b></div>
        )}
        <div className="pl-row neg"><span>{t('costDirectors')}</span><b className="mono">-{fmtMoney(pl.directorCost || 0)}</b></div>
        <div className={`pl-row total ${pl.netProfit >= 0 ? 'pos' : 'neg'}`}>
          <span>{t('netProfit')}</span>
          <b className="mono">{pl.netProfit >= 0 ? '+' : ''}{fmtMoney(pl.netProfit)}</b>
        </div>
      </div>

      {/* Loans */}
      <div className="card">
        <div className="card-head">
          <div className="card-title">
            {t('loansTitle')} ({gameState.loans?.length ?? 0}/3)
          </div>
          <span className="tag blue mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <ShieldCheck size={11} />
            {gameState.airline.creditRating || 'A'} · {fmtCompactMoney(creditLimit)}
          </span>
        </div>
        <div className="loan-btns">
          <button type="button" className="btn xs primary" onClick={() => takeLoan(2_000_000, 90)}>
            $2M / 90{t('dayShort')}
          </button>
          <button type="button" className="btn xs primary" onClick={() => takeLoan(5_000_000, 180)}>
            $5M / 180{t('dayShort')}
          </button>
          <button type="button" className="btn xs primary" onClick={() => takeLoan(15_000_000, 360)}>
            $15M / 360{t('dayShort')}
          </button>
        </div>
        {(gameState.loans || []).length === 0 ? (
          <div className="muted small">{t('noLoans')}</div>
        ) : (
          gameState.loans.map((ln) => (
            <div key={ln.id} className="asg-row mono">
              <span>
                {t('loanRemaining')}: <b>{fmtCompactMoney(ln.remaining)}</b> · {fmtCompactMoney(ln.dailyPayment)}/d ·{' '}
                {t('loanDaysLeft', { d: ln.daysLeft })}
              </span>
              <button type="button" className="btn xs ghost" onClick={() => repayLoan(ln.id)}>
                {t('payOff')}
              </button>
            </div>
          ))
        )}
      </div>

      {/* Fuel Hedging */}
      <div className="card">
        <div className="card-title">
          {t('hedgeTitle')} <span className="mono muted small">(Spot ${gameState.fuelPrice.toFixed(2)}/L)</span>
        </div>
        <div className="loan-btns">
          <button type="button" className="btn xs primary" onClick={() => fuelHedge(25, 8)}>
            25% / 8{t('weekShort')}
          </button>
          <button type="button" className="btn xs primary" onClick={() => fuelHedge(50, 12)}>
            50% / 12{t('weekShort')}
          </button>
          <button type="button" className="btn xs primary" onClick={() => fuelHedge(30, 24)}>
            30% / 24{t('weekShort')}
          </button>
        </div>
        {(gameState.fuelHedges || []).length === 0 ? (
          <div className="muted small">{t('hedgeNone')}</div>
        ) : (
          gameState.fuelHedges.map((h) => (
            <div key={h.id} className="asg-row mono">
              <span>
                <b>{h.pct}%</b> @ ${h.lockedPrice.toFixed(2)}/L
              </span>
              <span className="muted">
                {h.daysLeft}
                {t('dayShort')}
              </span>
            </div>
          ))
        )}
      </div>

      {/* FX Rates */}
      <div className="card">
        <div className="card-title">{t('fxTitle')}</div>
        <div className="fx-grid">
          {CURRENCIES.slice(0, 6).map((c) => {
            const r = gameState.fxRates?.[c.code] ?? c.base;
            const p = gameState.fxPrev?.[c.code] ?? r;
            return (
              <div key={c.code} className="fx-pill mono">
                <b>{c.code}</b>
                <span className={r > p ? 'pos' : r < p ? 'neg' : ''}>
                  {r.toFixed(r > 20 ? 1 : 2)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Automation */}
      <div className="card">
        <div className="card-title">{t('autoTitle')}</div>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={Boolean(auto.autoMaint)}
            onChange={(e) => updateBrand({ automation: { autoMaint: e.target.checked } })}
          />
          <span>{t('autoMaint')}</span>
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={Boolean(auto.autoPricing)}
            onChange={(e) => updateBrand({ automation: { autoPricing: e.target.checked } })}
          />
          <span>{t('autoPricing')}</span>
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={Boolean(auto.autoHedge)}
            onChange={(e) => updateBrand({ automation: { autoHedge: e.target.checked } })}
          />
          <span>{t('autoHedge')}</span>
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={Boolean(gameState.crew?.autoHire && auto.autoCrew)}
            onChange={(e) => setCrewPolicy(undefined, e.target.checked)}
          />
          <span>{t('autoCrew')}</span>
        </label>
      </div>
    </div>
  );
};
