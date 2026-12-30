/**
 * SkyLine React 19 entry point.
 * - Imports Swiss Aviation Cartography CSS design tokens & responsive app styles
 * - Installs a global error diagnostic banner & React ErrorBoundary so boot errors
 *   are visibly surfaced instead of leaving a silent empty viewport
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

interface ErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[SkyLine RootErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '100dvh',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            background: 'var(--bg-deep)',
            color: 'var(--text)',
          }}
        >
          <div className="card" style={{ maxWidth: 540, width: '100%', gap: 10 }}>
            <div className="card-title" style={{ color: 'var(--red)' }}>
              SkyLine Runtime Error
            </div>
            <pre
              className="mono"
              style={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontSize: 11,
                background: 'var(--bg-subtle)',
                padding: 10,
                borderRadius: 4,
                border: '1px solid var(--border)',
                maxHeight: 240,
                overflow: 'auto',
              }}
            >
              {this.state.error.message}
              {this.state.error.stack ? `\n\n${this.state.error.stack}` : ''}
            </pre>
            <button
              type="button"
              className="btn primary"
              onClick={() => window.location.reload()}
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function showBootBanner(title: string, detail: string): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('skyline-boot-error');
  if (existing) return;
  const rootEl = document.getElementById('root');
  if (rootEl && rootEl.childElementCount > 0) return;

  const box = document.createElement('div');
  box.id = 'skyline-boot-error';
  box.setAttribute('role', 'alert');
  box.style.cssText =
    'position:fixed;inset:16px;margin:auto;max-width:560px;height:fit-content;background:#fff;color:#142030;border:2px solid #b83232;border-radius:8px;padding:16px;font-family:system-ui,sans-serif;box-shadow:0 12px 36px rgba(0,0,0,0.2);z-index:9999;';
  const heading = document.createElement('h2');
  heading.textContent = title;
  heading.style.cssText = 'font-size:15px;margin:0 0 8px;color:#b83232;';
  const pre = document.createElement('pre');
  pre.textContent = detail;
  pre.style.cssText =
    'margin:0;white-space:pre-wrap;word-break:break-word;font-size:11px;background:#f1f5f9;padding:10px;border-radius:4px;max-height:260px;overflow:auto;';
  box.appendChild(heading);
  box.appendChild(pre);
  document.body.appendChild(box);
}

if (typeof window !== 'undefined') {
  window.addEventListener('error', (ev) => {
    const detail = ev.error?.stack || ev.message || 'Unknown script error';
    showBootBanner('SkyLine Startup Error', String(detail));
  });
  window.addEventListener('unhandledrejection', (ev) => {
    const reason = ev.reason;
    const detail =
      reason instanceof Error
        ? reason.stack || reason.message
        : String(reason ?? 'Unhandled promise rejection');
    showBootBanner('SkyLine Startup Promise Rejection', detail);
  });
}

// Unlock Web Audio API on first user tap/click/key (iOS Safari / Android Chrome)
bindMobileAudioUnlock();

// Register offline PWA Service Worker cleanly using relative subpath
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let swReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !swReloading) {
      swReloading = true;
      window.location.reload();
    }
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch((err) => {
        console.warn('[PWA] Service Worker registration skipped:', err);
      });
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <RootErrorBoundary>
        <App />
      </RootErrorBoundary>
    </React.StrictMode>,
  );
}
