/**
 * Bottom live event & news ticker bar. Clicking opens the News Archive modal.
 */

import React from 'react';
import type { ActiveEvent } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import type { TranslationParams } from '../../i18n/i18n';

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
    if (lang === 'en' && latest.en) headline = latest.en;
    else if (lang === 'tr' && latest.tr) headline = latest.tr;
    else if (latest.key) headline = t(latest.key, latest.params as TranslationParams | undefined);
    else headline = latest.en || latest.tr || headline;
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
