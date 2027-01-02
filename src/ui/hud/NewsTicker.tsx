/**
 * Bottom live event & news ticker bar. Clicking opens the News Archive modal.
 */

import React from 'react';
import type { ActiveEvent } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import { fmtCompactMoney } from '../../i18n/i18n';

const EMPTY_EVENTS: readonly ActiveEvent[] = [];

export const NewsTicker: React.FC = React.memo(() => {
  const latestNews = useSimStore((s) => s.latestNews);
  const activeEvents = useSimStore((s) => s.gameState?.activeEvents) ?? EMPTY_EVENTS;
  const lang = useSimStore((s) => s.lang);
  const openModal = useSimStore((s) => s.openModal);
  const t = useT();

  const latest = latestNews[0];
  let headline = lang === 'tr' ? 'Operasyonlar izleniyor...' : 'Monitoring live operations...';
  if (latest) {
    const rawParams = (latest.params ?? {}) as Record<string, string | number | boolean>;
    const params: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(rawParams)) {
      params[k] = typeof v === 'boolean' ? String(v) : v;
    }
    if (typeof rawParams.milestoneKey === 'string' && rawParams.milestoneKey) {
      const msName = t(rawParams.milestoneKey);
      if (msName !== rawParams.milestoneKey) {
        params.name = msName;
      } else if (!params.name) {
        params.name = rawParams.milestoneKey;
      }
    }
    if (latest.key === 'milestoneUnlocked' && typeof rawParams.reward === 'number') {
      params.reward = fmtCompactMoney(rawParams.reward);
    }
    if (latest.key) {
      const translated = t(latest.key, params);
      if (translated !== latest.key && !/\{(name|hub|aiCount|reward)\}/.test(translated)) {
        headline = translated;
      } else if (lang === 'en' && latest.en) {
        headline = latest.en;
      } else if (lang === 'tr' && latest.tr) {
        headline = latest.tr;
      } else {
        headline = translated !== latest.key ? translated : latest.en || latest.tr || headline;
      }
    } else if (lang === 'en' && latest.en) {
      headline = latest.en;
    } else if (lang === 'tr' && latest.tr) {
      headline = latest.tr;
    } else {
      headline = latest.en || latest.tr || headline;
    }
    // Safety net: replace any stray raw placeholder tokens
    headline = headline
      .replace(/\{name\}/g, String(params.name ?? ''))
      .replace(/\{hub\}/g, String(params.hub ?? ''))
      .replace(/\{aiCount\}/g, String(params.aiCount ?? 454))
      .replace(/\{reward\}/g, String(params.reward ?? ''));
  }

  return (
    <footer
      className="news-ticker"
      onClick={() => openModal('news')}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal('news');
        }
      }}
      title={t('newsArchiveTitle')}
    >
      <span className="ticker-badge">{t('eventTickerPrefix')}</span>
      <span className="ticker-text">
        {latest ? (
          <>
            <b className="mono">
              {t('dayLabel')} {latest.day}
            </b>{' '}
            · {headline}
          </>
        ) : (
          headline
        )}
      </span>
      {activeEvents.length > 0 && (
        <span className="ticker-events hide-sm">
          {activeEvents.slice(0, 3).map((ev) => (
            <span key={ev.id} className="tag amber mono">
              {ev.region || 'GLB'} {ev.daysLeft}d
            </span>
          ))}
        </span>
      )}
    </footer>
  );
});

NewsTicker.displayName = 'NewsTicker';
