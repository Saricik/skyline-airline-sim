/**
 * SkyLine Responsive Application Shell.
 * Composes:
 * - TopCommandBar (HUD)
 * - Workspace: MapViewport (MapLibre GL + deck.gl), NavBar (Rail / Mobile Bottom Bar),
 *   DrawerContainer (Desktop side drawer / Mobile 3-snap bottom sheet),
 *   AirportInspector, FlightInspector, CrisisInbox, QuickStart banner
 * - NewsTicker
 * - ModalHost (isolated from CrisisInbox!)
 * - CommandPalette & GlobalHotkeys
 * - Toast notification stack
 */

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { MapViewport } from '../map';
import { useSimStore, useT } from '../store/useSimStore';
import { DrawerContainer } from './drawers/DrawerContainer';
import { CommandPalette, GlobalHotkeys } from './hud/CommandPalette';
import { NavBar } from './hud/NavBar';
import { NewsTicker } from './hud/NewsTicker';
import { TopCommandBar } from './hud/TopCommandBar';
import { CrisisInbox } from './inbox/CrisisInbox';
import { AirportInspector } from './inspectors/AirportInspector';
import { FlightInspector } from './inspectors/FlightInspector';
import { ModalHost } from './modals/ModalHost';

const QuickStartBanner: React.FC = React.memo(() => {
  const gameState = useSimStore((s) => s.gameState);
  const updateBrand = useSimStore((s) => s.updateBrand);
  const t = useT();

  if (!gameState || gameState.quickStartDismissed) return null;

  const s1 = gameState.routes.length > 0;
  const s2 = gameState.fleet.some((ac) => ac.assignments.length > 0);
  const s3 = !gameState.clock.paused || gameState.clock.day > 1;
  if (s1 && s2 && s3) return null;

  return (
    <div className="quickstart-banner">
      <div className="qs-head">
        <b>{t('quickStartTitle')}</b>
        <button
          type="button"
          className="icon-btn xs"
          onClick={() => updateBrand({ quickStartDismissed: true })}
          aria-label={t('close')}
        >
          <X size={12} />
        </button>
      </div>
      <div className={`qs-step${s1 ? ' done' : ''}`}>{t('qs1')}</div>
      <div className={`qs-step${s2 ? ' done' : ''}`}>{t('qs2')}</div>
      <div className={`qs-step${s3 ? ' done' : ''}`}>{t('qs3')}</div>
    </div>
  );
});
QuickStartBanner.displayName = 'QuickStartBanner';

const ToastStack: React.FC = React.memo(() => {
  const toasts = useSimStore((s) => s.toasts);
  const dismissToast = useSimStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;
  const latest = toasts[toasts.length - 1];

  return (
    <div
      className={`toast show ${latest.kind === 'ok' ? 'ok' : latest.kind === 'warn' || latest.kind === 'bad' ? 'warn' : ''}`}
      role="status"
      aria-live="polite"
      onClick={() => dismissToast(latest.id)}
      style={{ cursor: 'pointer' }}
    >
      {latest.message}
    </div>
  );
});
ToastStack.displayName = 'ToastStack';

export const App: React.FC = () => {
  const initWorker = useSimStore((s) => s.initWorker);
  const flushAutosave = useSimStore((s) => s.flushAutosave);
  const hasGame = useSimStore((s) => s.gameState !== null);
  const theme = useSimStore((s) => s.theme);
  const lang = useSimStore((s) => s.lang);

  // Sync DOM theme/lang attributes on mount and updates
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('lang', lang);
  }, [theme, lang]);

  // Bootstrap simulation Web Worker once on mount
  useEffect(() => {
    initWorker();
  }, [initWorker]);

  // Mobile-safe autosave flush on tab backgrounding / pagehide
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushAutosave();
      }
    };
    const onPageHide = () => {
      flushAutosave();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [flushAutosave]);

  return (
    <div id="app-shell">
      <GlobalHotkeys />
      {hasGame && <TopCommandBar />}

      <main id="workspace">
        <div id="map-container">
          <MapViewport />
        </div>

        {hasGame && (
          <>
            <NavBar />
            <DrawerContainer />
            <QuickStartBanner />
            <CrisisInbox />
            <AirportInspector />
            <FlightInspector />
          </>
        )}
      </main>

      {hasGame && <NewsTicker />}

      <ModalHost />
      <CommandPalette />
      <ToastStack />
    </div>
  );
};

export default App;
