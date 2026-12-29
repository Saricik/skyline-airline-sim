/**
 * Non-destructive Executive Decision Inbox banner & expandable decision drawer.
 * Strictly independent of `activeModal` so incoming crises NEVER unmount or
 * destroy an open Cabin Configurator, Fare Editor, or Scanner modal.
 */

import React from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { usePendingCrisis, useSimStore, useT } from '../../store/useSimStore';
import { fmtCompactMoney } from '../../i18n/i18n';

export const CrisisInbox: React.FC = React.memo(() => {
  const crisis = usePendingCrisis();
  const expanded = useSimStore((s) => s.crisisExpanded);
  const setExpanded = useSimStore((s) => s.setCrisisExpanded);
  const resolveCrisis = useSimStore((s) => s.resolveCrisis);
  const lang = useSimStore((s) => s.lang);
  const t = useT();

  if (!crisis) return null;

  const isEn = lang === 'en';
  const title =
    (isEn ? crisis.enTitle : crisis.trTitle) ||
    (crisis.titleKey ? t(crisis.titleKey) : crisis.enTitle || crisis.trTitle || crisis.id);
  const desc =
    (isEn ? crisis.enDesc : crisis.trDesc) ||
    (crisis.descKey ? t(crisis.descKey) : crisis.enDesc || crisis.trDesc || '');

  return (
    <aside
      className="crisis-inbox-banner"
      role="alert"
      aria-live="assertive"
      style={{
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: expanded ? 8 : 0,
        zIndex: 115, // Above canvas & drawers, allows working alongside modals
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="crisis-ico" style={{ width: 28, height: 28, flexShrink: 0 }}>
          <AlertTriangle size={15} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="crisis-tag" style={{ fontSize: 9 }}>
            {t('crisisTitle')}
            {crisis.region ? ` · ${crisis.region}` : ''}
          </div>
          <div style={{ fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {title}
          </div>
        </div>
        <button
          type="button"
          className="btn xs primary"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
        >
          {expanded
            ? isEn ? 'Hide' : 'Gizle'
            : isEn ? 'Decide' : 'Karar Ver'}
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {expanded && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingTop: 6,
            borderTop: '1px solid var(--border)',
          }}
        >
          {desc && <p className="crisis-desc" style={{ fontSize: 11.6 }}>{desc}</p>}
          <div className="crisis-choices">
            {crisis.choices.map((ch) => {
              const label =
                (isEn ? ch.en : ch.tr) ||
                (ch.labelKey ? t(ch.labelKey) : ch.en || ch.tr || ch.id);
              const repPct = ch.rep ? `${ch.rep > 0 ? '+' : ''}${Math.round(ch.rep * 100)}%` : null;
              return (
                <button
                  key={ch.id}
                  type="button"
                  className="btn full choice-btn"
                  style={{ justifyContent: 'space-between', gap: 8, fontSize: 11.4 }}
                  onClick={() => resolveCrisis(ch.id)}
                >
                  <span style={{ whiteSpace: 'normal', textAlign: 'left' }}>{label}</span>
                  <span style={{ display: 'inline-flex', gap: 4, flexShrink: 0 }}>
                    {ch.cash !== 0 && (
                      <span className={`tag mono ${ch.cash < 0 ? 'amber' : 'green'}`}>
                        {ch.cash > 0 ? '+' : ''}
                        {fmtCompactMoney(ch.cash)}
                      </span>
                    )}
                    {repPct && (
                      <span className={`tag mono ${(ch.rep || 0) >= 0 ? 'green' : 'low'}`}>
                        REP {repPct}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
});

CrisisInbox.displayName = 'CrisisInbox';
