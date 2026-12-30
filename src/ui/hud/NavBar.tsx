/**
 * Responsive Navigation Rail (Desktop left vertical column) that transforms into
 * a full-width Bottom Tab Bar on mobile viewports (`<= 768px`) via existing CSS rules
 * in `src/styles/app.css` with `env(safe-area-inset-bottom)` support.
 */

import React from 'react';
import {
  CalendarClock,
  Globe2,
  Landmark,
  Palette,
  Plane,
  Route,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { useActiveTab, useSimStore, useT, type NavTab } from '../../store/useSimStore';

interface NavItemDef {
  id: NavTab;
  labelKey: string;
  fallbackEn: string;
  fallbackTr: string;
  Icon: React.ComponentType<{ size?: number }>;
}

const NAV_ITEMS: readonly NavItemDef[] = [
  { id: 'routes', labelKey: 'navRoutes', fallbackEn: 'Routes', fallbackTr: 'Rotalar', Icon: Route },
  { id: 'fleet', labelKey: 'navFleet', fallbackEn: 'Fleet', fallbackTr: 'Filo', Icon: Plane },
  { id: 'ops', labelKey: 'navOps', fallbackEn: 'Ops', fallbackTr: 'Ops', Icon: Wrench },
  { id: 'gantt', labelKey: 'navGantt', fallbackEn: 'Gantt', fallbackTr: 'Gantt', Icon: CalendarClock },
  { id: 'market', labelKey: 'navMarket', fallbackEn: 'Market', fallbackTr: 'Pazar', Icon: ShoppingBag },
  { id: 'finance', labelKey: 'navFinance', fallbackEn: 'Finance', fallbackTr: 'Finans', Icon: Landmark },
  { id: 'world', labelKey: 'navWorld', fallbackEn: 'World', fallbackTr: 'Dünya', Icon: Globe2 },
  { id: 'brand', labelKey: 'navBrand', fallbackEn: 'Brand', fallbackTr: 'Marka', Icon: Palette },
];

export const NavBar: React.FC = React.memo(() => {
  const activeTab = useActiveTab();
  const toggleTab = useSimStore((s) => s.toggleTab);
  const lang = useSimStore((s) => s.lang);
  const t = useT();
  const [isMobile, setIsMobile] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 768px)').matches
      : false,
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return (
    <nav className="nav-rail" aria-label="Primary navigation">
      {NAV_ITEMS.map(({ id, labelKey, fallbackEn, fallbackTr, Icon }) => {
        const raw = t(labelKey);
        const fullLabel = raw === labelKey ? (lang === 'tr' ? fallbackTr : fallbackEn) : raw;
        const label = isMobile && id === 'ops' ? 'Ops' : fullLabel;
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            className={`rail-btn${isActive ? ' active' : ''}`}
            onClick={() => toggleTab(id)}
            aria-current={isActive ? 'page' : undefined}
            title={fullLabel}
          >
            <span className="rail-ic">
              <Icon size={17} />
            </span>
            <span className="rail-lbl">{label}</span>
          </button>
        );
      })}
    </nav>
  );
});

NavBar.displayName = 'NavBar';
