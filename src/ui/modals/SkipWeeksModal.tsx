import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FastForward, Play, Square, X } from 'lucide-react';
import { fmtCompactMoney, fmtNum, t as tFn } from '../../i18n/i18n';
import type { Lang } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import type { SkipWeekSummary, StructuredNewsPayload } from '../../worker/protocol';

export function formatStructuredNews(
  item: { key?: string; params?: Record<string, string | number | boolean>; tr?: string; en?: string },
  lang: Lang,
): string {
  const buildParams = (params?: Record<string, string | number | boolean>): Record<string, string | number> | undefined => {
    if (!params) return undefined;
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(params)) {
      out[k] = typeof v === 'boolean' ? String(v) : v;
    }
    if (out.milestoneKey && !out.name) {
      const mKey = String(out.milestoneKey);
      const mLabel = tFn(lang, mKey);
      out.name = mLabel !== mKey ? mLabel : mKey;
    }
    if (typeof out.reward === 'number') {
      out.reward = fmtCompactMoney(out.reward);
    }
    return out;
  };

  const resolvedParams = buildParams(item.params);

  if (item.key) {
    const translated = tFn(lang, item.key, resolvedParams);
    if (translated && translated !== item.key) return translated;
  }

  const fallback = lang === 'en' ? item.en || item.tr : item.tr || item.en;
  if (fallback) {
    const trimmed = fallback.trim();
    const asKey = tFn(lang, trimmed, resolvedParams);
    if (asKey && asKey !== trimmed) return asKey;
    return fallback;
  }

  return item.key ? tFn(lang, item.key, resolvedParams) : '';
}

export interface SkipWeeksModalProps {
  onClose: () => void;
  onLockChange?: (locked: boolean) => void;
}

type WeekRow = SkipWeekSummary;

function CashTrendChart({ rows, lang }: { rows: WeekRow[]; lang: Lang }) {
  const w = 360;
  const h = 132;
  const padL = 8;
  const padR = 8;
  const padT = 18;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const minC = Math.min(...rows.map((r) => r.cash));
  const maxC = Math.max(...rows.map((r) => r.cash));
  const span = Math.max(100000, maxC - minC);

  const pts = rows.map((r, i) => {
    const x = rows.length > 1 ? padL + (i / (rows.length - 1)) * plotW : w / 2;
    const y = padT + plotH - ((r.cash - minC) / span) * plotH;
    return { x, y, cash: r.cash, week: r.week };
  });

  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD =
    pts.length > 1
      ? `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const last = rows[rows.length - 1];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="fin-canvas"
      style={{ width: '100%', height: 132, background: 'var(--bg-subtle)' }}
      role="img"
      aria-label={lang === 'tr' ? 'Haftalık nakit trend grafiği' : 'Weekly cash trend chart'}
    >
      <text x={10} y={12} fill="var(--accent)" fontSize={9.5} fontWeight={700} fontFamily="Consolas, monospace">
        {lang === 'tr' ? 'NAKİT' : 'CASH'} {fmtCompactMoney(last.cash)}
      </text>
      <text x={w - 10} y={12} textAnchor="end" fill="var(--text-muted)" fontSize={8.5} fontFamily="Consolas, monospace">
        {fmtCompactMoney(minC)} – {fmtCompactMoney(maxC)}
      </text>
      {areaD && <path d={areaD} fill="var(--accent-soft)" />}
      {pts.length > 1 && (
        <path d={lineD} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
      )}
      {pts.map((p) => (
        <circle key={p.week} cx={p.x} cy={p.y} r={2.4} fill="var(--accent)" />
      ))}
    </svg>
  );
}

function ProfitTrendChart({ rows, lang }: { rows: WeekRow[]; lang: Lang }) {
  const w = 360;
  const h = 132;
  const padL = 8;
  const padR = 8;
  const padT = 18;
  const padB = 14;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const zeroY = padT + plotH * 0.65;

  const maxAbs = Math.max(
    10000,
    ...rows.map((r) => Math.max(Math.abs(r.rev), Math.abs(r.profit))),
  );
  const scalePos = (plotH * 0.6) / maxAbs;
  const scaleNeg = (plotH * 0.3) / maxAbs;
  const step = plotW / Math.max(1, rows.length);
  const bw = Math.max(3, Math.min(14, step * 0.36));

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="fin-canvas"
      style={{ width: '100%', height: 132, background: 'var(--bg-subtle)' }}
      role="img"
      aria-label={lang === 'tr' ? 'Haftalık gelir ve kâr grafiği' : 'Weekly revenue and profit chart'}
    >
      <text x={10} y={12} fill="var(--accent)" fontSize={9.2} fontWeight={700} fontFamily="Consolas, monospace">
        {lang === 'tr' ? 'GELİR' : 'REV'}
      </text>
      <text x={lang === 'tr' ? 50 : 42} y={12} fill="var(--green)" fontSize={9.2} fontWeight={700} fontFamily="Consolas, monospace">
        {lang === 'tr' ? 'KÂR' : 'PROFIT'}
      </text>
      <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1} />
      {rows.map((r, i) => {
        const x = padL + i * step + step * 0.14;
        const revH = Math.max(1, r.rev * scalePos);
        const isPos = r.profit >= 0;
        const profH = Math.max(1.5, Math.abs(r.profit) * (isPos ? scalePos : scaleNeg));
        return (
          <g key={r.week}>
            <rect
              x={x}
              y={zeroY - revH}
              width={bw}
              height={revH}
              fill="var(--accent)"
              opacity={0.35}
              rx={1}
            />
            <rect
              x={x + bw + 1.5}
              y={isPos ? zeroY - profH : zeroY}
              width={bw}
              height={profH}
              fill={isPos ? 'var(--green)' : 'var(--red)'}
              rx={1}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function SkipWeeksModal({ onClose, onLockChange }: SkipWeeksModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const globalRank = useSimStore((s) => s.globalRank);
  const skipProgress = useSimStore((s) => s.skipProgress);
  const pendingCrisis = useSimStore((s) => s.pendingCrisis);
  const workerError = useSimStore((s) => s.workerError);
  const skipWeeks = useSimStore((s) => s.skipWeeks);
  const cancelSkipWeeks = useSimStore((s) => s.cancelSkipWeeks);
  const setCrisisExpanded = useSimStore((s) => s.setCrisisExpanded);
  const clearSkipProgress = useSimStore((s) => s.clearSkipProgress);

  const [weeksToSkip, setWeeksToSkip] = useState<number>(4);
  const [pauseOnCrisis, setPauseOnCrisis] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [localRows, setLocalRows] = useState<WeekRow[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);
  const startCashRef = useRef<number>(gameState?.airline.cash ?? 0);
  const startRankRef = useRef<number>(globalRank || 1);

  const isTr = lang === 'tr';

  useEffect(() => {
    onLockChange?.(running);
  }, [running, onLockChange]);

  useEffect(() => {
    return () => {
      onLockChange?.(false);
    };
  }, [onLockChange]);

  // Accumulate local fallback rows safely AND handle completion/crisis/cancel WITHOUT ever closing the modal!
  useEffect(() => {
    if (!skipProgress) return;
    if (Array.isArray(skipProgress.weeks) && skipProgress.weeks.length > 0) {
      setLocalRows(skipProgress.weeks);
    } else if (skipProgress.lastWeekSummary && !skipProgress.blockedByExistingCrisis) {
      const s = skipProgress.lastWeekSummary;
      setLocalRows((prev) => {
        if (prev.some((r) => r.week === s.week)) return prev;
        return [...prev, s].sort((a, b) => a.week - b.week);
      });
    }
    if (skipProgress.done || skipProgress.crisisHit || skipProgress.cancelled) {
      setRunning(false);
      setCancelling(false);
    }
  }, [skipProgress]);

  // Automatically unlock modal & surface error if worker throws during skip
  useEffect(() => {
    if (workerError) {
      setLocalError(workerError);
      setRunning(false);
      setCancelling(false);
    }
  }, [workerError]);

  // Render rows directly from skipProgress.weeks so ZERO weeks are ever dropped by React 19 batching
  const rows = useMemo<WeekRow[]>(() => {
    if (skipProgress?.weeks && skipProgress.weeks.length > 0) {
      return skipProgress.weeks;
    }
    return localRows;
  }, [skipProgress?.weeks, localRows]);

  // Build event digest directly from all simulated rows so batched events are never lost
  const digest = useMemo<StructuredNewsPayload[]>(() => {
    const all: StructuredNewsPayload[] = [];
    for (let i = rows.length - 1; i >= 0; i--) {
      const evs = rows[i].events;
      if (evs?.length) {
        for (const ev of evs) {
          all.push(ev);
          if (all.length >= 10) return all;
        }
      }
    }
    return all;
  }, [rows]);

  const totals = useMemo(() => {
    let rev = 0;
    let profit = 0;
    let pax = 0;
    let lfSum = 0;
    let otpSum = 0;
    for (const r of rows) {
      rev += r.rev;
      profit += r.profit;
      pax += r.pax || 0;
      lfSum += r.avgLF;
      otpSum += r.otp;
    }
    return {
      rev,
      profit,
      pax,
      avgLF: rows.length ? Math.round(lfSum / rows.length) : 0,
      avgOTP: rows.length ? Math.round(otpSum / rows.length) : 0,
    };
  }, [rows]);

  const handleStart = () => {
    clearSkipProgress();
    setLocalRows([]);
    setLocalError(null);
    setCancelling(false);
    startCashRef.current = gameState?.airline.cash ?? 0;
    startRankRef.current = globalRank || 1;
    setRunning(true);
    skipWeeks(weeksToSkip, pauseOnCrisis);
  };

  const handleCancel = () => {
    if (!running) return;
    setCancelling(true);
    cancelSkipWeeks();
  };

  const handleClose = () => {
    clearSkipProgress();
    onClose();
  };

  const handleOpenCrisis = () => {
    clearSkipProgress();
    onClose();
    setCrisisExpanded(true);
  };

  const isCancelled = Boolean(skipProgress?.cancelled);
  const hitCrisis = Boolean(skipProgress?.crisisHit);
  const blockedByCrisis = Boolean(skipProgress?.blockedByExistingCrisis);
  const hasActiveCrisis = Boolean(pendingCrisis) || hitCrisis || blockedByCrisis;

  const currentCash = rows.length ? rows[rows.length - 1].cash : (gameState?.airline.cash ?? 0);
  const cashDelta = currentCash - startCashRef.current;
  const endRank = rows.length ? rows[rows.length - 1].rank : (globalRank || 1);
  const completedWeeks = skipProgress?.completedWeeks ?? rows.length;
  const totalWeeks = skipProgress?.totalWeeks ?? weeksToSkip;
  const progressPct = totalWeeks > 0 ? Math.min(100, Math.round((completedWeeks / totalWeeks) * 100)) : 0;

  return (
    <div className="modal-card skip-modal">
      <div className="modal-head">
        <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <FastForward size={16} />
          <span>{t('skipTitle')}</span>
        </h3>
        <button
          type="button"
          className="icon-btn"
          onClick={handleClose}
          disabled={running}
          title={t('close')}
          aria-label={t('close')}
        >
          <X size={15} />
        </button>
      </div>

      {/* Prominent amber crisis alert when a crisis is already active OR paused the skip */}
      {hasActiveCrisis && !running && (
        <div className="skip-alert amber" role="alert">
          <div className="skip-alert-body">
            <AlertTriangle size={16} style={{ color: 'var(--amber)', flexShrink: 0, marginTop: 1 }} />
            <div>
              <b>
                {hitCrisis && !blockedByCrisis && rows.length > 0
                  ? isTr
                    ? `Kriz nedeniyle hafta atlama ${completedWeeks}. haftada durduruldu.`
                    : `Skip paused at week ${completedWeeks} due to an incoming crisis.`
                  : isTr
                    ? 'Bekleyen bir kriz kararı var'
                    : 'There is a pending crisis decision'}
              </b>
              <div style={{ fontSize: 10.6, opacity: 0.9, marginTop: 2 }}>
                {isTr
                  ? "Bekleyen bir kriz kararı var — 'Krizde duraklat' açıkken hafta atlama hemen durur. Önce krizi çözebilir veya bu seçeneği kapatabilirsiniz."
                  : "A crisis decision is waiting — with 'Pause on crisis' enabled, skipping stops immediately. Resolve the crisis first or disable that option."}
              </div>
            </div>
          </div>
          <button type="button" className="btn xs primary" onClick={handleOpenCrisis}>
            {hitCrisis && !blockedByCrisis && rows.length > 0
              ? isTr
                ? 'Krizi Çöz'
                : 'Resolve Crisis'
              : isTr
                ? 'Krizi Aç / Çöz'
                : 'Open / Resolve Crisis'}
          </button>
        </div>
      )}

      {/* Clear worker error banner (modal never stays stuck!) */}
      {localError && !running && (
        <div className="skip-alert red" role="alert">
          <div className="skip-alert-body">
            <AlertTriangle size={16} style={{ color: 'var(--red)', flexShrink: 0, marginTop: 1 }} />
            <div>
              <b>{isTr ? 'Hafta atlama sırasında hata oluştu' : 'Error occurred while skipping weeks'}</b>
              <div className="mono" style={{ fontSize: 10.2, marginTop: 2 }}>
                {localError}
              </div>
            </div>
          </div>
        </div>
      )}

      <p className="muted small">{t('skipDesc')}</p>

      <div className="skip-controls">
        <label className="slider-one">
          <span>
            {t('skipWeeksLabel')}: <b className="mono">{weeksToSkip}</b>
          </span>
          <input
            type="range"
            min={1}
            max={24}
            value={weeksToSkip}
            disabled={running}
            onChange={(e) => setWeeksToSkip(Number(e.target.value))}
          />
        </label>
        <div className="chip-row">
          {[1, 4, 8, 12, 24].map((n) => (
            <button
              key={n}
              type="button"
              className={`chip-btn${weeksToSkip === n ? ' active' : ''}`}
              disabled={running}
              onClick={() => setWeeksToSkip(n)}
            >
              {n}
              {t('weekShort')}
            </button>
          ))}
        </div>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={pauseOnCrisis}
            disabled={running}
            onChange={(e) => setPauseOnCrisis(e.target.checked)}
          />
          <span>{t('skipPauseCrisis')}</span>
        </label>
      </div>

      {(running || rows.length > 0 || isCancelled || hitCrisis) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="bar-track">
            <div
              className={`bar-fill ${hitCrisis ? 'warn' : isCancelled ? 'warn' : 'good'}`}
              style={{
                width: `${progressPct}%`,
                background: hitCrisis ? 'var(--amber)' : undefined,
              }}
            />
          </div>
          <div className="sub mono" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <span>
              {cancelling
                ? isTr
                  ? 'İptal ediliyor…'
                  : 'Cancelling…'
                : isCancelled
                  ? t('skipCancelled')
                  : hitCrisis
                    ? isTr
                      ? `Kriz nedeniyle duraklatıldı (${completedWeeks}/${totalWeeks})`
                      : `Paused on crisis (${completedWeeks}/${totalWeeks})`
                    : skipProgress?.done
                      ? t('skipDone')
                      : t('skipRunning', {
                          cur: Math.min(totalWeeks, completedWeeks + (running ? 1 : 0)),
                          tot: totalWeeks,
                        })}
            </span>
            <span>
              {completedWeeks}/{totalWeeks} {t('weekShort')} ({progressPct}%)
            </span>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div className="skip-kpi-grid mono">
            <div className="kpi">
              <span className="lbl">{t('skipTotalRev')}</span>
              <b>{fmtCompactMoney(totals.rev)}</b>
            </div>
            <div className="kpi">
              <span className="lbl">{t('skipTotalProfit')}</span>
              <b className={totals.profit >= 0 ? 'pos' : 'neg'}>
                {totals.profit >= 0 ? '+' : ''}
                {fmtCompactMoney(totals.profit)}
              </b>
            </div>
            <div className="kpi">
              <span className="lbl">{t('skipTotalPax')}</span>
              <b>{fmtNum(totals.pax)}</b>
            </div>
            <div className="kpi">
              <span className="lbl">{t('skipAvgLfOtp')}</span>
              <b>
                {totals.avgLF}% / {totals.avgOTP}%
              </b>
            </div>
            <div className="kpi">
              <span className="lbl">{t('skipCashDelta')}</span>
              <b className={cashDelta >= 0 ? 'pos' : 'neg'}>
                {cashDelta >= 0 ? '+' : ''}
                {fmtCompactMoney(cashDelta)}
              </b>
            </div>
            <div className="kpi">
              <span className="lbl">{t('skipRankDelta')}</span>
              <b>
                #{startRankRef.current} → #{endRank}
              </b>
            </div>
          </div>

          <div className="skip-charts-grid">
            <div className="sc-box">
              <div className="card-title">{isTr ? 'Haftalık Kâr & Gelir' : 'Weekly Revenue & Profit'}</div>
              <ProfitTrendChart rows={rows} lang={lang} />
            </div>
            <div className="sc-box">
              <div className="card-title">{isTr ? 'Nakit Akışı Trendi' : 'Cash Balance Trend'}</div>
              <CashTrendChart rows={rows} lang={lang} />
            </div>
          </div>

          {digest.length > 0 && (
            <div className="skip-digest">
              <div className="card-title">{t('skipDigestTitle')}</div>
              {digest.slice(0, 6).map((ev, idx) => (
                <div className="sd-item" key={`${ev.day}_${idx}`}>
                  <b className="mono">
                    {t('dayShortPrefix')}
                    {ev.day}
                  </b>{' '}
                  {formatStructuredNews(ev, lang)}
                </div>
              ))}
            </div>
          )}

          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>{t('colWeek')}</th>
                  <th>{t('colRev')}</th>
                  <th>{t('colCost')}</th>
                  <th>{t('colProfit')}</th>
                  <th>{t('colLf')}</th>
                  <th>{t('colOtp')}</th>
                  <th>{t('colMacro')}</th>
                  <th>{t('colCash')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={w.week}>
                    <td className="mono">W{w.week}</td>
                    <td className="mono">{fmtCompactMoney(w.rev)}</td>
                    <td className="mono">{fmtCompactMoney(w.cost || 0)}</td>
                    <td className={`mono ${w.profit >= 0 ? 'pos' : 'neg'}`}>
                      {fmtCompactMoney(w.profit)}
                    </td>
                    <td className="mono">{w.avgLF}%</td>
                    <td className="mono">{w.otp}%</td>
                    <td className="mono">{Math.round((w.macroIndex || 1) * 100)}</td>
                    <td className="mono">{fmtCompactMoney(w.cash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="modal-foot">
        {running ? (
          <button type="button" className="btn danger-ghost" onClick={handleCancel} disabled={cancelling}>
            <Square size={12} />
            {cancelling ? (isTr ? 'Durduruluyor…' : 'Stopping…') : t('skipCancel')}
          </button>
        ) : (
          <>
            <button type="button" className="btn ghost" onClick={handleClose}>
              {t('skipClose')}
            </button>
            <button type="button" className="btn primary" onClick={handleStart}>
              <Play size={12} />
              {t('skipStart')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default SkipWeeksModal;
