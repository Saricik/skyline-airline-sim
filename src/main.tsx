/**
 * SkyLine React 19 entry point.
 * - Imports Swiss Aviation Cartography CSS design tokens & responsive app styles
 * - Binds mobile-safe Web Audio unlock on first gesture
 * - Registers PWA Service Worker in production builds (GitHub Pages subpath-safe)
 * - Mounts <App /> inside React.StrictMode
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { bindMobileAudioUnlock } from './audio/soundEngine';
import { App } from './ui/App';
import './styles/tokens.css';
import './styles/app.css';

// Unlock Web Audio API on first user tap/click/key (iOS Safari / Android Chrome)
bindMobileAudioUnlock();

// Register offline PWA Service Worker cleanly using relative subpath
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
      console.warn('[PWA] Service Worker registration skipped:', err);
    });
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
