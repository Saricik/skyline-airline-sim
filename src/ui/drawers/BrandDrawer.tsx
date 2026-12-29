import React, { useMemo, useState } from 'react';
import { Award, Palette, Sparkles, Star } from 'lucide-react';
import {
  AIRCRAFT_TYPES,
  AIRPORT_MAP,
  FFP_TIERS,
  LIVERY_PATTERNS,
  MILESTONES,
} from '../../data';
import { renderProfile } from '../../art/aircraftArt';
import { fmtCompactMoney, fmtMoney, fmtNum } from '../../i18n/i18n';
import type { CateringMode, FfpTierId } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';

const PRIMARY_PALETTE = [
  '#1d4f91',
  '#1c7c54',
  '#b83232',
  '#b4690e',
  '#4b5563',
  '#0f766e',
  '#6d28d9',
  '#9f1239',
];

const SECONDARY_PALETTE = [
  '#7dd3fc',
  '#f59e0b',
  '#e2e8f0',
  '#6ee7b7',
  '#fda4af',
  '#c4b5fd',
  '#94a3b8',
  '#0f172a',
];

/**
 * Brand & Livery Studio drawer:
 * - Exposes BOTH primary AND livery.secondary accent color pickers + motif swatches
 * - Memoized live SVG preview via src/art/aircraftArt.ts
 * - Frequent Flyer Program (FFP) tiers
 * - Onboard service / IFE & ancillary sliders
 * - Hubs/Lounges & Career Milestones
 */
export const BrandDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const lang = useSimStore((s) => s.lang);
  const theme = useSimStore((s) => s.theme);
  const updateLivery = useSimStore((s) => s.updateLivery);
  const updateBrand = useSimStore((s) => s.updateBrand);
  const upgradeFfp = useSimStore((s) => s.upgradeFfp);
  const upgradeStation = useSimStore((s) => s.upgradeStation);

  const [previewModel, setPreviewModel] = useState<string>('a321neo');
  const [ffpNameInput, setFfpNameInput] = useState<string>('');

  const liv = gameState?.airline.livery ?? {
    primary: '#1d4f91',
    secondary: '#7dd3fc',
    pattern: 'wave',
  };
  const iata = gameState?.airline.iata ?? 'SL';

  const previewSvg = useMemo(
    () =>
      renderProfile(
        previewModel,
        {
          primary: liv.primary,
          secondary: liv.secondary,
          pattern: liv.pattern,
          iata,
        },
        { height: 94, blueprint: true, className: 'livery-svg', theme },
      ),
    [previewModel, liv.primary, liv.secondary, liv.pattern, iata, theme],
  );

  const hubStats = useMemo(() => {
    if (!gameState) return [];
    const counts = new Map<string, number>();
    counts.set(gameState.airline.hubCode, 0);
    for (const r of gameState.routes || []) {
      counts.set(r.from, (counts.get(r.from) ?? 0) + 1);
      counts.set(r.to, (counts.get(r.to) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([code, cnt]) => code === gameState.airline.hubCode || cnt >= 3)
      .map(([code, routeCount]) => ({
        code,
        city: AIRPORT_MAP[code]?.city ?? code,
        routeCount,
      }))
      .sort((a, b) => b.routeCount - a.routeCount);
  }, [gameState]);

  if (!gameState) return null;

  const ffp = gameState.ffp || {
    name: `${gameState.airline.name} Miles`,
    tier: 'none' as FfpTierId,
    members: 0,
  };
  const ffpDisplayName = ffpNameInput || ffp.name || `${gameState.airline.name} Miles`;
  const ffpTierObj = FFP_TIERS.find((x) => x.id === ffp.tier) ?? FFP_TIERS[0];
  const ffpDailyRev = Math.round((ffp.members || 0) * (ffpTierObj.milesRevPerMember || 0));

  const anc = gameState.airline.ancillary || {
    baggageFee: 25,
    seatFee: 12,
    wifiFee: 8,
    cateringMode: 'light',
  };

  const msMap = gameState.milestones || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Livery Studio */}
      <div className="card">
        <div className="card-head">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Palette size={13} />
            <span>{t('liveryTitle')}</span>
          </div>
          <span className="amber-txt mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
            <Star size={12} fill="currentColor" />
            {gameState.airline.rating.toFixed(1)} / 5.0
          </span>
        </div>

        <label className="field">
          <span>{t('previewModel')}</span>
          <select value={previewModel} onChange={(e) => setPreviewModel(e.target.value)}>
            {AIRCRAFT_TYPES.map((tp) => (
              <option key={tp.id} value={tp.id}>
                {tp.manufacturer} {tp.name}
              </option>
            ))}
          </select>
        </label>

        <div dangerouslySetInnerHTML={{ __html: previewSvg }} />

        {/* Primary color */}
        <div className="field">
          <span>{t('primaryColor')}</span>
          <div className="color-row" style={{ alignItems: 'center' }}>
            {PRIMARY_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-dot${liv.primary === c ? ' active' : ''}`}
                style={{ background: c }}
                aria-label={`Primary color ${c}`}
                onClick={() => updateLivery({ primary: c })}
              />
            ))}
            <input
              type="color"
              value={liv.primary}
              onChange={(e) => updateLivery({ primary: e.target.value })}
              aria-label="Custom primary color"
              style={{ width: 28, height: 24, padding: 0, border: '1px solid var(--border-strong)', borderRadius: 3, cursor: 'pointer' }}
            />
          </div>
        </div>

        {/* Secondary accent color (explicitly exposed!) */}
        <div className="field">
          <span>Secondary Accent Color</span>
          <div className="color-row" style={{ alignItems: 'center' }}>
            {SECONDARY_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-dot${liv.secondary === c ? ' active' : ''}`}
                style={{ background: c }}
                aria-label={`Secondary accent color ${c}`}
                onClick={() => updateLivery({ secondary: c })}
              />
            ))}
            <input
              type="color"
              value={liv.secondary || '#7dd3fc'}
              onChange={(e) => updateLivery({ secondary: e.target.value })}
              aria-label="Custom secondary color"
              style={{ width: 28, height: 24, padding: 0, border: '1px solid var(--border-strong)', borderRadius: 3, cursor: 'pointer' }}
            />
          </div>
        </div>

        {/* Motif pattern swatches */}
        <div className="field">
          <span>Livery Motif</span>
          <div className="chip-row">
            {LIVERY_PATTERNS.map((pt) => (
              <button
                key={pt.id}
                type="button"
                className={`chip-btn${liv.pattern === pt.id ? ' active' : ''}`}
                onClick={() => updateLivery({ pattern: pt.id })}
              >
                {lang === 'en' ? pt.en : pt.tr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Onboard Service & Ancillary Sliders */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={13} />
          <span>Onboard Service &amp; Ancillaries</span>
        </div>

        <div className="field">
          <span>Fleet IFE Tier</span>
          <div className="diff-row">
            {[0, 1, 2].map((tier) => (
              <button
                key={tier}
                type="button"
                className={`diff-btn${gameState.airline.ifeTier === tier ? ' active' : ''}`}
                onClick={() => updateBrand({ ifeTier: tier })}
              >
                {t(`ife${tier}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Catering Mode</span>
          <div className="seg-switch compact full">
            {(['paid', 'light', 'full'] as CateringMode[]).map((cm) => (
              <button
                key={cm}
                type="button"
                className={anc.cateringMode === cm ? 'active' : ''}
                onClick={() => updateBrand({ ancillary: { cateringMode: cm } })}
              >
                {cm === 'paid' ? 'Buy on Board' : cm === 'light' ? 'Light Snack' : 'Full Meal'}
              </button>
            ))}
          </div>
        </div>

        <div className="slider-group">
          <label>
            <span className="small muted">Baggage Fee</span>
            <b className="mono">${anc.baggageFee}</b>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={anc.baggageFee}
              onChange={(e) =>
                updateBrand({ ancillary: { baggageFee: Number(e.target.value) } })
              }
            />
          </label>
          <label>
            <span className="small muted">Seat Select Fee</span>
            <b className="mono">${anc.seatFee}</b>
            <input
              type="range"
              min={0}
              max={40}
              step={2}
              value={anc.seatFee}
              onChange={(e) =>
                updateBrand({ ancillary: { seatFee: Number(e.target.value) } })
              }
            />
          </label>
          <label>
            <span className="small muted">Wi-Fi Fee</span>
            <b className="mono">${anc.wifiFee}</b>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={anc.wifiFee}
              onChange={(e) =>
                updateBrand({ ancillary: { wifiFee: Number(e.target.value) } })
              }
            />
          </label>
        </div>
      </div>

      {/* Frequent Flyer Program (FFP) */}
      <div className="ffp-card">
        <div className="card-title">{t('ffpTitle')}</div>
        <label className="field">
          <span>{t('ffpNameLbl')}</span>
          <input
            type="text"
            maxLength={28}
            value={ffpDisplayName}
            onChange={(e) => setFfpNameInput(e.target.value)}
            onBlur={() => {
              if (ffpNameInput.trim()) {
                upgradeFfp(ffpNameInput.trim(), ffp.tier);
              }
            }}
          />
        </label>
        <div className="field">
          <span>{t('ffpTierLbl')}</span>
          <div className="seg-switch compact full">
            {FFP_TIERS.map((tr) => (
              <button
                key={tr.id}
                type="button"
                className={ffp.tier === tr.id ? 'active' : ''}
                title={tr.setupCost > 0 ? fmtCompactMoney(tr.setupCost) : undefined}
                onClick={() => upgradeFfp(ffpDisplayName.trim(), tr.id)}
              >
                {t(`ffpTier_${tr.id}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="ffp-stats mono">
          <div>
            <span>{t('ffpMembersLbl')}</span>
            <b>{fmtNum(ffp.members || 0)}</b>
          </div>
          <div>
            <span>{t('ffpDailyRevLbl')}</span>
            <b className={ffpDailyRev > 0 ? 'pos' : ''}>+{fmtMoney(ffpDailyRev)}</b>
          </div>
        </div>
      </div>

      {/* Hubs & Lounges */}
      <div className="section-hdr">{t('hubsTitle')}</div>
      {hubStats.map((hb) => {
        const lg = gameState.airline.lounges?.[hb.code] || {
          loungeTier: 0,
          fastTrack: false,
        };
        return (
          <div key={hb.code} className="card">
            <div className="card-head">
              <div>
                <div className="route-title">
                  <span className="mono">{hb.code}</span> — {hb.city}
                </div>
                <div className="sub">
                  {t('routeCount')}: {hb.routeCount}
                </div>
              </div>
            </div>
            <div className="card-foot">
              {lg.loungeTier < 2 ? (
                <button
                  type="button"
                  className="btn xs ok"
                  onClick={() => upgradeStation(hb.code, 'lounge')}
                >
                  {lg.loungeTier === 0
                    ? `${t('buyLounge')} ($1.2M)`
                    : `${t('upgradeLounge')} ($2.1M)`}
                </button>
              ) : (
                <span className="tag green">VIP Lounge</span>
              )}
              {!lg.fastTrack ? (
                <button
                  type="button"
                  className="btn xs ghost"
                  onClick={() => upgradeStation(hb.code, 'fastTrack')}
                >
                  Fast-Track ($450K)
                </button>
              ) : (
                <span className="tag blue">Fast-Track</span>
              )}
            </div>
          </div>
        );
      })}

      {/* Career Milestones */}
      <div className="section-hdr">
        {t('milestonesTitle')} ({Object.keys(msMap).length}/{MILESTONES.length})
      </div>
      <div className="milestones-grid">
        {MILESTONES.map((m) => {
          const done = Boolean(msMap[m.id]);
          return (
            <div key={m.id} className={`ms-card${done ? ' done' : ''}`}>
              <div className="ms-top">
                <span className="ms-ico">
                  <Award size={12} />
                </span>
                <b className="ms-name">{t(m.key)}</b>
                <span className={`tag mono${done ? ' green' : ''}`}>
                  +{fmtCompactMoney(m.reward)}
                </span>
              </div>
              <div className="ms-desc">{t(`${m.key}Desc`)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
