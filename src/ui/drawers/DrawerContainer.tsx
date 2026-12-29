import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, GripVertical, X } from 'lucide-react';
import { useSimStore, useT, type NavTab, type SheetSnap } from '../../store/useSimStore';
import { RoutesDrawer } from './RoutesDrawer';
import { FleetDrawer } from './FleetDrawer';
import { OpsDrawer } from './OpsDrawer';
import { GanttDrawer } from './GanttDrawer';
import { MarketDrawer } from './MarketDrawer';
import { FinanceDrawer } from './FinanceDrawer';
import { WorldDrawer } from './WorldDrawer';
import { BrandDrawer } from './BrandDrawer';

const MIN_DRAWER_W = 340;
const MAX_DRAWER_W = 680;
const MOBILE_BREAKPOINT = 768;

const TAB_TITLE_KEYS: Record<NavTab, string> = {
  routes: 'routes',
  fleet: 'fleet',
  ops: 'opsTab',
  gantt: 'gantt',
  market: 'market',
  finance: 'finance',
  world: 'worldTab',
  brand: 'brand',
};

const TAB_FALLBACK_TITLES: Record<NavTab, string> = {
  routes: 'Routes',
  fleet: 'Fleet',
  ops: 'Operations',
  gantt: 'Gantt Schedule',
  market: 'Aircraft Market',
  finance: 'Finance',
  world: 'World & Rivals',
  brand: 'Brand & Livery',
};

const SNAP_PCT: Record<SheetSnap, number> = {
  peek: 22,
  half: 52,
  full: 88,
};

function nextSnapUp(cur: SheetSnap): SheetSnap {
  return cur === 'peek' ? 'half' : 'full';
}

function nextSnapDown(cur: SheetSnap): SheetSnap {
  return cur === 'full' ? 'half' : 'peek';
}

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_BREAKPOINT : false,
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isMobile;
}

/**
 * Responsive drawer container:
 * - Desktop: resizable left-docked side drawer (340px–680px, wider default for Gantt)
 * - Mobile (<= 768px): swipeable 3-Snap Bottom Sheet (peek 22% / half 52% / full 88%)
 */
export const DrawerContainer: React.FC = () => {
  const t = useT();
  const activeTab = useSimStore((s) => s.activeTab);
  const drawerWidth = useSimStore((s) => s.drawerWidth);
  const drawerSheetSnap = useSimStore((s) => s.drawerSheetSnap);
  const setActiveTab = useSimStore((s) => s.setActiveTab);
  const setDrawerWidth = useSimStore((s) => s.setDrawerWidth);
  const setDrawerSheetSnap = useSimStore((s) => s.setDrawerSheetSnap);

  const isMobile = useIsMobile();

  // Desktop resize drag state
  const resizingRef = useRef<{ startX: number; startW: number } | null>(null);

  const startResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isMobile) return;
      e.preventDefault();
      resizingRef.current = { startX: e.clientX, startW: drawerWidth };
      const onMove = (ev: PointerEvent) => {
        if (!resizingRef.current) return;
        const delta = ev.clientX - resizingRef.current.startX;
        const clamped = Math.max(MIN_DRAWER_W, Math.min(MAX_DRAWER_W, resizingRef.current.startW + delta));
        setDrawerWidth(clamped);
      };
      const onUp = () => {
        resizingRef.current = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [isMobile, drawerWidth, setDrawerWidth],
  );

  // Mobile 3-snap touch drag state
  const dragRef = useRef<{ startY: number; startPct: number; moved: boolean } | null>(null);
  const [dragHeightPct, setDragHeightPct] = useState<number | null>(null);

  const onSheetPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isMobile) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        startY: e.clientY,
        startPct: SNAP_PCT[drawerSheetSnap],
        moved: false,
      };
    },
    [isMobile, drawerSheetSnap],
  );

  const onSheetPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isMobile || !dragRef.current) return;
      const vh = window.innerHeight || 800;
      const deltaY = dragRef.current.startY - e.clientY;
      if (Math.abs(deltaY) > 4) dragRef.current.moved = true;
      const deltaPct = (deltaY / vh) * 100;
      const next = Math.max(14, Math.min(92, dragRef.current.startPct + deltaPct));
      setDragHeightPct(next);
    },
    [isMobile],
  );

  const onSheetPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isMobile || !dragRef.current) return;
      const vh = window.innerHeight || 800;
      const deltaY = dragRef.current.startY - e.clientY;
      const curPct = dragRef.current.startPct + (deltaY / vh) * 100;
      const wasTap = !dragRef.current.moved;
      dragRef.current = null;
      setDragHeightPct(null);

      if (wasTap) {
        // Cycle peek -> half -> full -> half
        const next: SheetSnap =
          drawerSheetSnap === 'peek' ? 'half' : drawerSheetSnap === 'half' ? 'full' : 'half';
        setDrawerSheetSnap(next);
        return;
      }

      if (curPct < 14 && deltaY < -40) {
        setActiveTab(null);
        return;
      }
      // Snap to nearest of peek (22), half (52), full (88)
      const candidates: Array<[SheetSnap, number]> = [
        ['peek', SNAP_PCT.peek],
        ['half', SNAP_PCT.half],
        ['full', SNAP_PCT.full],
      ];
      let best: SheetSnap = 'half';
      let bestDist = Infinity;
      for (const [snap, pct] of candidates) {
        const d = Math.abs(curPct - pct);
        if (d < bestDist) {
          bestDist = d;
          best = snap;
        }
      }
      setDrawerSheetSnap(best);
    },
    [isMobile, drawerSheetSnap, setDrawerSheetSnap, setActiveTab],
  );

  const isCollapsed = !activeTab;
  const effectiveDesktopW =
    activeTab === 'gantt'
      ? Math.min(MAX_DRAWER_W, Math.max(drawerWidth, 560))
      : Math.max(MIN_DRAWER_W, Math.min(MAX_DRAWER_W, drawerWidth));

  const titleKey = activeTab ? TAB_TITLE_KEYS[activeTab] : '';
  const translatedTitle = titleKey ? t(titleKey) : '';
  const titleText =
    activeTab && translatedTitle && translatedTitle !== titleKey
      ? translatedTitle
      : activeTab
        ? TAB_FALLBACK_TITLES[activeTab]
        : '';

  const sheetClass = isMobile ? `bottom-sheet sheet-${drawerSheetSnap}` : '';
  const inlineStyle: React.CSSProperties = isMobile
    ? dragHeightPct !== null
      ? { height: `${dragHeightPct}dvh`, transition: 'none' }
      : {}
    : { width: `${effectiveDesktopW}px` };

  return (
    <aside
      className={`side-drawer ${sheetClass}${isCollapsed ? ' collapsed' : ''}`}
      style={inlineStyle}
      aria-label={titleText || 'Drawer'}
      aria-hidden={isCollapsed}
    >
      {isMobile && (
        <div
          className="sheet-handle"
          onPointerDown={onSheetPointerDown}
          onPointerMove={onSheetPointerMove}
          onPointerUp={onSheetPointerUp}
          onPointerCancel={onSheetPointerUp}
          role="slider"
          aria-label="Sheet height"
          aria-valuemin={22}
          aria-valuemax={88}
          aria-valuenow={SNAP_PCT[drawerSheetSnap]}
          tabIndex={0}
        >
          <span className="sheet-handle-bar" />
        </div>
      )}

      <div className="drawer-head">
        <h2>{titleText}</h2>
        <div className="row-gap">
          {isMobile && (
            <>
              <button
                type="button"
                className="icon-btn xs"
                onClick={() => setDrawerSheetSnap(nextSnapDown(drawerSheetSnap))}
                disabled={drawerSheetSnap === 'peek'}
                title="Collapse sheet"
                aria-label="Collapse sheet"
              >
                <ChevronDown size={14} />
              </button>
              <button
                type="button"
                className="icon-btn xs"
                onClick={() => setDrawerSheetSnap(nextSnapUp(drawerSheetSnap))}
                disabled={drawerSheetSnap === 'full'}
                title="Expand sheet"
                aria-label="Expand sheet"
              >
                <ChevronUp size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            className="icon-btn xs"
            onClick={() => setActiveTab(null)}
            title={t('close')}
            aria-label={t('close')}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div
        className="drawer-body"
        style={
          activeTab === 'routes' ||
          activeTab === 'fleet' ||
          activeTab === 'market' ||
          activeTab === 'world'
            ? { overflow: 'hidden', display: 'flex', flexDirection: 'column' }
            : undefined
        }
      >
        {activeTab === 'routes' && <RoutesDrawer />}
        {activeTab === 'fleet' && <FleetDrawer />}
        {activeTab === 'ops' && <OpsDrawer />}
        {activeTab === 'gantt' && <GanttDrawer />}
        {activeTab === 'market' && <MarketDrawer />}
        {activeTab === 'finance' && <FinanceDrawer />}
        {activeTab === 'world' && <WorldDrawer />}
        {activeTab === 'brand' && <BrandDrawer />}
      </div>

      {!isMobile && !isCollapsed && (
        <div
          onPointerDown={startResize}
          title="Drag to resize drawer (max 680px)"
          style={{
            position: 'absolute',
            top: 0,
            right: -3,
            bottom: 0,
            width: 7,
            cursor: 'col-resize',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 3,
          }}
        >
          <GripVertical size={12} style={{ color: 'var(--border-strong)', opacity: 0.55 }} />
        </div>
      )}
    </aside>
  );
};
