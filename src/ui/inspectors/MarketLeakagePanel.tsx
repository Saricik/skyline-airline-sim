/**
 * Horizontal stacked Market Capture & Leakage Diagnostic Bar.
 * Visualizes exact O&D conservation:
 * sum(captured) + sum(leaked) === totalAddressableMarket
 *
 * Captured: Direct Local | Own-Hub Feed | Alliance Feed | Contract Block
 * Leaked:   Non-Stop Rivals | 1-Stop Hubs | Sibling Catchment | High-Speed Rail | Priced-Out/Spilled
 */

import React from 'react';
import type { MarketLeakageBreakdown } from '../../sim/types';
import { useSimStore } from '../../store/useSimStore';
import { fmtNum } from '../../i18n/i18n';

export interface MarketLeakagePanelProps {
  leakage?: MarketLeakageBreakdown | null;
  compact?: boolean;
  title?: string;
}

interface BarSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

export const MarketLeakagePanel: React.FC<MarketLeakagePanelProps> = React.memo(
  ({ leakage, compact = false, title }) => {
    const lang = useSimStore((s) => s.lang);
    const isTr = lang === 'tr';

    if (!leakage || leakage.totalAddressableMarket <= 0) {
      return (
        <div className="seg-mix">
          <div className="seg-mix-head">
            <span>{title ?? (isTr ? 'Pazar Yakalama & Sızıntı' : 'Market Capture & Leakage')}</span>
            <span className="muted mono">—</span>
          </div>
          <div className="sub">
            {isTr ? 'Detaylı O&D verisi henüz yok.' : 'Detailed O&D attribution not available yet.'}
          </div>
        </div>
      );
    }

    const total = Math.max(1, leakage.totalAddressableMarket);
    const capturedTotal =
      leakage.captured.directLocal +
      leakage.captured.ownHubFeed +
      leakage.captured.allianceFeed +
      leakage.captured.contractBlock;
    const leakedTotal =
      leakage.leaked.nonstopRivals +
      leakage.leaked.oneStopRivalHubs +
      leakage.leaked.siblingCatchment +
      leakage.leaked.highSpeedRail +
      leakage.leaked.pricedOutOrSpilled;

    const capPct = Math.round((capturedTotal / total) * 100);
    const leakPct = Math.max(0, 100 - capPct);

    const capturedSegs: BarSegment[] = [
      { key: 'direct', label: isTr ? 'Doğrudan Yerel' : 'Direct Local', value: leakage.captured.directLocal, color: '#1c7c54' },
      { key: 'hub', label: isTr ? 'Hub Aktarma' : 'Own-Hub Feed', value: leakage.captured.ownHubFeed, color: '#1d4f91' },
      { key: 'alliance', label: isTr ? 'İttifak Feed' : 'Alliance Feed', value: leakage.captured.allianceFeed, color: '#0f766e' },
      { key: 'contract', label: isTr ? 'Sözleşme/Blok' : 'Contract Block', value: leakage.captured.contractBlock, color: '#3b82f6' },
    ];

    const leakedSegs: BarSegment[] = [
      { key: 'nonstop', label: isTr ? 'Direkt Rakipler' : 'Non-Stop Rivals', value: leakage.leaked.nonstopRivals, color: '#b83232' },
      { key: 'onestop', label: isTr ? '1-Duraklı Hublar' : '1-Stop Hubs', value: leakage.leaked.oneStopRivalHubs, color: '#d97706' },
      { key: 'catchment', label: isTr ? 'Kardeş Meydan' : 'Sibling Catchment', value: leakage.leaked.siblingCatchment, color: '#a855f7' },
      { key: 'hsr', label: isTr ? 'Yüksek Hızlı Tren' : 'High-Speed Rail', value: leakage.leaked.highSpeedRail, color: '#0284c7' },
      { key: 'spilled', label: isTr ? 'Fiyat / Kapasite Dışı' : 'Priced-Out / Spilled', value: leakage.leaked.pricedOutOrSpilled, color: '#64748b' },
    ];

    const allSegs = [...capturedSegs, ...leakedSegs];

    return (
      <div className="seg-mix" style={{ gap: 6 }}>
        <div className="seg-mix-head">
          <b style={{ color: 'var(--text)', fontSize: 11 }}>
            {title ?? (isTr ? 'Pazar Yakalama & Sızıntı' : 'Market Capture & Leakage')}
          </b>
          <span className="mono" style={{ fontSize: 10.6 }}>
            <b className="pos">{capPct}%</b> {isTr ? 'yakalandı' : 'captured'} ·{' '}
            <b className="neg">{leakPct}%</b> {isTr ? 'sızıntı' : 'leaked'} ·{' '}
            {fmtNum(total)} {isTr ? 'yolcu/g' : 'pax/d'}
          </span>
        </div>

        {/* Stacked proportional bar */}
        <div
          className="seg-bar"
          style={{ height: compact ? 10 : 14, borderRadius: 3 }}
          role="img"
          aria-label={`Captured ${capPct}%, Leaked ${leakPct}%`}
        >
          {allSegs.map((seg) => {
            const pct = (seg.value / total) * 100;
            if (pct < 0.25) return null;
            return (
              <span
                key={seg.key}
                title={`${seg.label}: ${fmtNum(seg.value)} (${pct.toFixed(1)}%)`}
                style={{
                  width: `${pct}%`,
                  background: seg.color,
                  display: 'block',
                  height: '100%',
                }}
              />
            );
          })}
        </div>

        {!compact && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 10.4 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="muted" style={{ fontWeight: 700, fontSize: 9.4, textTransform: 'uppercase' }}>
                {isTr ? 'Yakalanan' : 'Captured'} ({fmtNum(capturedTotal)})
              </span>
              {capturedSegs.map((seg) => {
                const pct = (seg.value / total) * 100;
                if (seg.value <= 0) return null;
                return (
                  <div key={seg.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                      <i style={{ width: 7, height: 7, borderRadius: 2, background: seg.color, flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label}</span>
                    </span>
                    <span className="mono" style={{ flexShrink: 0 }}>
                      <b>{fmtNum(seg.value)}</b> ({pct.toFixed(0)}%)
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="muted" style={{ fontWeight: 700, fontSize: 9.4, textTransform: 'uppercase' }}>
                {isTr ? 'Sızıntı' : 'Leaked'} ({fmtNum(leakedTotal)})
              </span>
              {leakedSegs.map((seg) => {
                const pct = (seg.value / total) * 100;
                if (seg.value <= 0) return null;
                return (
                  <div key={seg.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                      <i style={{ width: 7, height: 7, borderRadius: 2, background: seg.color, flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label}</span>
                    </span>
                    <span className="mono" style={{ flexShrink: 0 }}>
                      <b>{fmtNum(seg.value)}</b> ({pct.toFixed(0)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  },
);

MarketLeakagePanel.displayName = 'MarketLeakagePanel';
