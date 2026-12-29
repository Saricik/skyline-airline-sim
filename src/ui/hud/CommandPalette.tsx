/**
 * Global Command Palette (`Ctrl+K` / `/`) and desktop keyboard shortcuts:
 * - `Space`: Pause / Resume clock
 * - `1`–`4`: Set speed 1x / 3x / 10x / 30x
 * - `G`: Toggle 2D Mercator Atlas <-> 3D Globe
 * - `D`: Toggle Draw Route mode
 * - `F`: Open FIDS Departure Board
 * - `/` or `Ctrl+K`: Open Command Palette
 * - `Escape`: Close Command Palette / Draw Mode / alerts
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  FolderOpen,
  Globe,
  Landmark,
  MapPin,
  Palette,
  PenTool,
  Plane,
  Route as RouteIcon,
  Search,
  ShoppingBag,
  Tv,
  Wrench,
  X,
} from 'lucide-react';
import { AIRPORTS, AIRPORT_MAP } from '../../data/worldData';
import type { Route } from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import type { SimSpeed } from '../../worker/protocol';

interface PaletteItem {
  id: string;
  group: 'action' | 'route' | 'airport';
  title: string;
  subtitle: string;
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

/** Headless global hotkey listener — mounted once in App.tsx. */
export const GlobalHotkeys: React.FC = () => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const store = useSimStore.getState();

      // Ctrl+K / Cmd+K always opens Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        store.setCommandPaletteOpen(!store.commandPaletteOpen);
        return;
      }

      if (e.key === 'Escape') {
        if (store.commandPaletteOpen) {
          store.setCommandPaletteOpen(false);
          return;
        }
        if (store.mapState.drawMode) {
          store.toggleDrawMode(false);
          return;
        }
        if (store.alertsOpen) {
          store.setAlertsOpen(false);
          return;
        }
        return;
      }

      // Skip single-key shortcuts when typing in an input or when wizard is active
      if (isEditableTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (store.commandPaletteOpen) return;
      if (store.activeModal?.type === 'wizard') return;

      const k = e.key.toLowerCase();
      if (e.key === '/') {
        e.preventDefault();
        store.setCommandPaletteOpen(true);
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (store.gameState) store.togglePause();
      } else if (k === '1' || k === '2' || k === '3' || k === '4') {
        const speeds: readonly SimSpeed[] = [1, 3, 10, 30];
        if (store.gameState) store.setSpeed(speeds[Number(k) - 1]);
      } else if (k === 'g') {
        store.toggleProjection();
      } else if (k === 'd') {
        store.toggleDrawMode();
      } else if (k === 'f') {
        if (store.gameState) store.openModal('fids');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return null;
};

const EMPTY_ROUTES: readonly Route[] = [];

export const CommandPalette: React.FC = () => {
  const open = useSimStore((s) => s.commandPaletteOpen);
  const setOpen = useSimStore((s) => s.setCommandPaletteOpen);
  const routes = useSimStore((s) => s.gameState?.routes) ?? EMPTY_ROUTES;
  const lang = useSimStore((s) => s.lang);
  const t = useT();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const store = useSimStore.getState();
    const q = query.trim().toLowerCase();

    const actions: PaletteItem[] = [
      {
        id: 'act-proj',
        group: 'action',
        title: lang === 'tr' ? '2D Atlas / 3D Küre Değiştir' : 'Toggle 2D Atlas / 3D Globe',
        subtitle: 'G',
        keywords: 'globe 3d 2d atlas map projection küre',
        icon: <Globe size={14} />,
        run: () => store.toggleProjection(),
      },
      {
        id: 'act-draw',
        group: 'action',
        title: lang === 'tr' ? 'Rota Çizme Modunu Aç/Kapat' : 'Toggle Draw Route Mode',
        subtitle: 'D',
        keywords: 'draw route line rota çiz',
        icon: <PenTool size={14} />,
        run: () => store.toggleDrawMode(),
      },
      {
        id: 'act-fids',
        group: 'action',
        title: t('fidsTitle'),
        subtitle: 'F',
        keywords: 'fids departure arrival board uçuş tablosu',
        icon: <Tv size={14} />,
        run: () => store.openModal('fids'),
      },
      {
        id: 'act-scanner',
        group: 'action',
        title: lang === 'tr' ? 'Fırsat Tarayıcısını Aç' : 'Open Opportunity Scanner',
        subtitle: 'Market',
        keywords: 'scanner opportunity fırsat tara',
        icon: <Search size={14} />,
        run: () => store.openModal('scanner'),
      },
      {
        id: 'act-saves',
        group: 'action',
        title: lang === 'tr' ? 'Kayıt Yöneticisi (.skyline.gz)' : 'Save Manager (.skyline.gz)',
        subtitle: 'IDB',
        keywords: 'save load export import slot kayıt',
        icon: <FolderOpen size={14} />,
        run: () => {
          store.listSlots();
          store.openModal('saves');
        },
      },
      {
        id: 'tab-routes',
        group: 'action',
        title: t('navRoutes'),
        subtitle: 'Tab',
        keywords: 'routes rotalar',
        icon: <RouteIcon size={14} />,
        run: () => store.setActiveTab('routes'),
      },
      {
        id: 'tab-fleet',
        group: 'action',
        title: t('navFleet'),
        subtitle: 'Tab',
        keywords: 'fleet filo aircraft',
        icon: <Plane size={14} />,
        run: () => store.setActiveTab('fleet'),
      },
      {
        id: 'tab-ops',
        group: 'action',
        title: lang === 'tr' ? 'Operasyon & Bakım' : 'Operations & MRO',
        subtitle: 'Tab',
        keywords: 'ops crew mro maintenance bakım ekip',
        icon: <Wrench size={14} />,
        run: () => store.setActiveTab('ops'),
      },
      {
        id: 'tab-gantt',
        group: 'action',
        title: t('navGantt'),
        subtitle: 'Tab',
        keywords: 'gantt schedule timeline',
        icon: <CalendarClock size={14} />,
        run: () => store.setActiveTab('gantt'),
      },
      {
        id: 'tab-market',
        group: 'action',
        title: t('navMarket'),
        subtitle: 'Tab',
        keywords: 'market oem buy lease used',
        icon: <ShoppingBag size={14} />,
        run: () => store.setActiveTab('market'),
      },
      {
        id: 'tab-finance',
        group: 'action',
        title: t('navFinance'),
        subtitle: 'Tab',
        keywords: 'finance finans loan hedge pl',
        icon: <Landmark size={14} />,
        run: () => store.setActiveTab('finance'),
      },
      {
        id: 'tab-world',
        group: 'action',
        title: lang === 'tr' ? 'Dünya & Rakipler' : 'World & Rivals',
        subtitle: 'Tab',
        keywords: 'world rivals alliance leaderboard dünya',
        icon: <Globe size={14} />,
        run: () => store.setActiveTab('world'),
      },
      {
        id: 'tab-brand',
        group: 'action',
        title: t('navBrand'),
        subtitle: 'Tab',
        keywords: 'brand livery ffp marka',
        icon: <Palette size={14} />,
        run: () => store.setActiveTab('brand'),
      },
    ];

    const matchedActions = q
      ? actions.filter(
          (a) =>
            a.title.toLowerCase().includes(q) || a.keywords.toLowerCase().includes(q),
        )
      : actions.slice(0, 7);

    const matchedRoutes: PaletteItem[] = routes
      .filter((r) => {
        if (!q) return false;
        const a = AIRPORT_MAP[r.from];
        const b = AIRPORT_MAP[r.to];
        return (
          r.from.toLowerCase().includes(q) ||
          r.to.toLowerCase().includes(q) ||
          (a && a.city.toLowerCase().includes(q)) ||
          (b && b.city.toLowerCase().includes(q))
        );
      })
      .slice(0, 6)
      .map((r) => ({
        id: `rt-${r.id}`,
        group: 'route' as const,
        title: `${r.from} ↔ ${r.to}`,
        subtitle: `${Math.round(r.distKm)} km`,
        keywords: '',
        icon: <RouteIcon size={14} />,
        run: () => {
          store.setActiveTab('routes');
          store.selectRoute(r.id);
          store.requestMapFocus({ routeId: r.id });
        },
      }));

    // Fast top-12 airport search among all 5,233 airports
    const matchedAirports: PaletteItem[] = [];
    if (q.length >= 2) {
      for (let i = 0; i < AIRPORTS.length && matchedAirports.length < 12; i++) {
        const ap = AIRPORTS[i];
        if (
          ap.code.toLowerCase() === q ||
          ap.code.toLowerCase().includes(q) ||
          ap.city.toLowerCase().includes(q) ||
          ap.name.toLowerCase().includes(q)
        ) {
          matchedAirports.push({
            id: `ap-${ap.code}`,
            group: 'airport',
            title: `${ap.code} — ${ap.city} (${ap.country})`,
            subtitle: `${ap.name} · ${ap.runwayM}m`,
            keywords: '',
            icon: <MapPin size={14} />,
            run: () => {
              store.selectAirport(ap.code);
              store.requestMapFocus({ code: ap.code, zoom: 5.5 });
            },
          });
        }
      }
    }

    return [...matchedActions, ...matchedRoutes, ...matchedAirports];
  }, [query, routes, lang, t]);

  if (!open) return null;

  const execute = (item: PaletteItem | undefined) => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  return (
    <div
      className="modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: '10vh', zIndex: 130 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        className="modal-card wide-modal"
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'tr' ? 'Komut Paleti' : 'Command Palette'}
        style={{ padding: 0, gap: 0, overflow: 'hidden' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <Search size={15} color="var(--text-muted)" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(items[activeIdx]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
              }
            }}
            placeholder={
              lang === 'tr'
                ? 'Havalimanı (5.233), rota veya komut ara...'
                : 'Search airports (5,233), routes, or commands...'
            }
            style={{ border: 'none', background: 'transparent', padding: 4 }}
          />
          <button
            type="button"
            className="icon-btn xs"
            onClick={() => setOpen(false)}
            aria-label={t('close')}
          >
            <X size={13} />
          </button>
        </div>

        <div style={{ maxHeight: 340, overflowY: 'auto', padding: 6 }}>
          {items.length === 0 ? (
            <div className="ap-empty small">
              {lang === 'tr' ? 'Sonuç bulunamadı.' : 'No matching results.'}
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className="ac-mkt"
                style={{
                  width: '100%',
                  border: 'none',
                  textAlign: 'left',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  marginBottom: 2,
                  cursor: 'pointer',
                  background:
                    idx === activeIdx ? 'var(--accent-soft)' : 'transparent',
                  color: 'var(--text)',
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => execute(item)}
              >
                <span style={{ color: 'var(--accent)', display: 'grid' }}>{item.icon}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 12 }}>{item.title}</b>
                </span>
                <span className="tag mono" style={{ flexShrink: 0 }}>
                  {item.subtitle}
                </span>
              </button>
            ))
          )}
        </div>

        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            padding: '7px 12px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-subtle)',
            fontSize: 10.2,
            color: 'var(--text-muted)',
          }}
        >
          <span><b className="mono">Space</b> Pause</span>
          <span><b className="mono">1-4</b> Speed</span>
          <span><b className="mono">G</b> 2D/3D</span>
          <span><b className="mono">D</b> Draw</span>
          <span><b className="mono">F</b> FIDS</span>
          <span><b className="mono">/</b> Search</span>
        </div>
      </div>
    </div>
  );
};
