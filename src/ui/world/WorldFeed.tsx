/**
 * Categorized Operations & World Intelligence Feed — Phase 3 Live Integration:
 * Displays live `worldIntel.forecast90d` mega-events, `regionalEconomy` macro
 * cycles, active PSO/Charter/Corporate RFP tenders, rivalries, and 1-tap Focus/Inspect.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarRange,
  FileSignature,
  Globe2,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { useSimStore, useT } from '../../store/useSimStore';
import type { TranslationParams } from '../../i18n/i18n';

export type FeedCategory =
  | 'action'
  | 'rival'
  | 'contracts'
  | 'macro'
  | 'forecast';

interface FeedItem {
  id: string;
  category: FeedCategory;
  severity: 'warn' | 'info' | 'ok' | 'bad';
  title: string;
  detail: string;
  badge?: string;
  focusCode?: string;
  inspectTab?: 'routes' | 'fleet' | 'ops' | 'market' | 'finance' | 'world';
  openCrisis?: boolean;
}

const CATEGORY_META: ReadonlyArray<{
  id: FeedCategory;
  en: string;
  tr: string;
  Icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'action', en: 'Action', tr: 'Aksiyon', Icon: AlertTriangle },
  { id: 'rival', en: 'Rivals', tr: 'Rakipler', Icon: Users },
  { id: 'contracts', en: 'Contracts', tr: 'Sözleşme', Icon: FileSignature },
  { id: 'macro', en: 'Macro', tr: 'Makro', Icon: Globe2 },
  { id: 'forecast', en: '90-Day', tr: '90 Gün', Icon: CalendarRange },
];

interface RawRegionCycle {
  phase?: string;
  demandMult?: number;
  gdpGrowth?: number;
}

interface RawForecastEvent {
  id?: string;
  kind?: string;
  region?: string | null;
  titleEn?: string;
  titleTr?: string;
  startDay?: number;
  durationDays?: number;
  demandMult?: number;
  fuelMult?: number;
}

interface RawTender {
  id?: string;
  fromCode?: string;
  toCode?: string;
  airportCode?: string;
  hubCode?: string;
  titleEn?: string;
  titleTr?: string;
  subsidyPerFlightUsd?: number;
  marginBonusPct?: number;
  dailyValueUsd?: number;
  awardedToPlayer?: boolean;
}

export const WorldFeed: React.FC = () => {
  const gameState = useSimStore((s) => s.gameState);
  const latestNews = useSimStore((s) => s.latestNews);
  const pendingCrisis = useSimStore((s) => s.pendingCrisis);
  const worldIntel = useSimStore((s) => s.worldIntel?.intel);
  const requestWorldIntel = useSimStore((s) => s.requestWorldIntel);
  const lang = useSimStore((s) => s.lang);
  const setActiveTab = useSimStore((s) => s.setActiveTab);
  const setCrisisExpanded = useSimStore((s) => s.setCrisisExpanded);
  const selectAirport = useSimStore((s) => s.selectAirport);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const t = useT();
  const isTr = lang === 'tr';

  const [category, setCategory] = useState<FeedCategory>('action');

  useEffect(() => {
    if (gameState) {
      requestWorldIntel();
    }
  }, [gameState?.clock.day, requestWorldIntel]);

  const items = useMemo<FeedItem[]>(() => {
    if (!gameState) return [];
    const out: FeedItem[] = [];

    // Action Required
    if (pendingCrisis) {
      out.push({
        id: `crisis-${pendingCrisis.id}`,
        category: 'action',
        severity: 'bad',
        title:
          (isTr ? pendingCrisis.trTitle : pendingCrisis.enTitle) ||
          (pendingCrisis.titleKey ? t(pendingCrisis.titleKey) : pendingCrisis.id),
        detail:
          (isTr ? pendingCrisis.trDesc : pendingCrisis.enDesc) ||
          (pendingCrisis.descKey ? t(pendingCrisis.descKey) : ''),
        badge: isTr ? 'KRİZ' : 'CRISIS',
        openCrisis: true,
      });
    }

    const unassignedRoutes = gameState.routes.filter(
      (r) =>
        !gameState.fleet.some((ac) =>
          ac.assignments.some((a) => a.routeId === r.id && a.freqPerDay > 0),
        ),
    );
    if (unassignedRoutes.length > 0) {
      const sample = unassignedRoutes[0];
      out.push({
        id: 'act-unassigned-rt',
        category: 'action',
        severity: 'warn',
        title: isTr
          ? `${unassignedRoutes.length} atanmamış rota`
          : `${unassignedRoutes.length} unassigned route(s)`,
        detail: `${sample.from} ↔ ${sample.to}`,
        badge: 'ROUTES',
        focusCode: sample.to,
        inspectTab: 'routes',
      });
    }

    const maintDue = gameState.fleet.filter(
      (ac) => ac.condition < 65 || ac.fhSinceA > 500 || ac.fhSinceC > 3000,
    );
    if (maintDue.length > 0) {
      out.push({
        id: 'act-maint',
        category: 'action',
        severity: 'warn',
        title: isTr
          ? `${maintDue.length} uçakta bakım yaklaşıyor`
          : `${maintDue.length} aircraft due for maintenance`,
        detail: maintDue
          .slice(0, 3)
          .map((a) => a.reg)
          .join(', '),
        badge: 'MRO',
        inspectTab: 'ops',
      });
    }

    const grounded = gameState.fleet.filter((ac) => (ac.groundedDays || 0) > 0);
    if (grounded.length > 0) {
      out.push({
        id: 'act-grounded',
        category: 'action',
        severity: 'info',
        title: isTr
          ? `${grounded.length} uçak hangarda (refit / P2F / check)`
          : `${grounded.length} aircraft in hangar (refit / P2F / check)`,
        detail: grounded
          .slice(0, 3)
          .map((a) => `${a.reg} (${a.groundedDays}d)`)
          .join(', '),
        badge: 'HANGAR',
        inspectTab: 'fleet',
      });
    }

    // Rival & Alliance
    for (const rv of gameState.rivals) {
      if (rv.bankrupt) continue;
      const warPairs = Object.keys(rv.priceWars || {});
      if (warPairs.length > 0) {
        const pair = warPairs[0];
        const code = pair.split('-')[1] || rv.hub;
        out.push({
          id: `rv-war-${rv.id}-${pair}`,
          category: 'rival',
          severity: 'warn',
          title: isTr
            ? `${rv.name} (${rv.iata}) fiyat savaşı başlattı`
            : `${rv.name} (${rv.iata}) active price war`,
          detail: `${pair} · ${Math.round((rv.priceWars[pair]?.discount || 0) * 100)}% discount`,
          badge: 'WAR',
          focusCode: code,
          inspectTab: 'routes',
        });
      }
      if (out.filter((x) => x.category === 'rival').length >= 10) break;
    }

    for (const n of latestNews.slice(0, 10)) {
      const txt =
        (isTr ? n.tr : n.en) ||
        (n.key ? t(n.key, n.params as TranslationParams | undefined) : n.en || n.tr || '');
      if (!txt) continue;
      out.push({
        id: `news-${n.day}-${txt.slice(0, 12)}`,
        category: 'rival',
        severity: 'info',
        title: `${t('dayLabel')} ${n.day}`,
        detail: txt,
        badge: 'FEED',
      });
    }

    // Contracts & PSO (live from worldIntel!)
    const psoTenders = Array.isArray(worldIntel?.psoTenders)
      ? (worldIntel.psoTenders as RawTender[])
      : [];
    const charterOffers = Array.isArray(worldIntel?.charterOffers)
      ? (worldIntel.charterOffers as RawTender[])
      : [];
    const corporateRfps = Array.isArray(worldIntel?.corporateRfps)
      ? (worldIntel.corporateRfps as RawTender[])
      : [];

    for (const pso of psoTenders.slice(0, 5)) {
      out.push({
        id: `pso-${pso.id ?? `${pso.fromCode}-${pso.toCode}`}`,
        category: 'contracts',
        severity: pso.awardedToPlayer ? 'ok' : 'info',
        title: `PSO: ${pso.fromCode ?? '?'} ↔ ${pso.toCode ?? '?'}`,
        detail: isTr
          ? `Uçuş başı sübvansiyon: $${Math.round(pso.subsidyPerFlightUsd || 0).toLocaleString('en-US')}`
          : `Subsidy/flight: $${Math.round(pso.subsidyPerFlightUsd || 0).toLocaleString('en-US')}`,
        badge: pso.awardedToPlayer ? 'ACTIVE' : 'PSO',
        focusCode: pso.toCode,
        inspectTab: 'world',
      });
    }
    for (const ch of charterOffers.slice(0, 4)) {
      out.push({
        id: `chr-${ch.id ?? ch.airportCode}`,
        category: 'contracts',
        severity: 'ok',
        title: isTr
          ? `Tur Operatörü Charter: ${ch.airportCode ?? '?'}`
          : `Tour Charter Block: ${ch.airportCode ?? '?'}`,
        detail: ch.titleEn || ch.titleTr || `+${ch.marginBonusPct ?? 12}% margin`,
        badge: 'CHARTER',
        focusCode: ch.airportCode,
        inspectTab: 'world',
      });
    }
    for (const rfp of corporateRfps.slice(0, 4)) {
      out.push({
        id: `rfp-${rfp.id ?? rfp.hubCode}`,
        category: 'contracts',
        severity: 'info',
        title: isTr
          ? `Kurumsal B2B İhale: ${rfp.hubCode ?? '?'}`
          : `Corporate B2B RFP: ${rfp.hubCode ?? '?'}`,
        detail: rfp.titleEn || rfp.titleTr || `Hub contract`,
        badge: 'B2B',
        focusCode: rfp.hubCode,
        inspectTab: 'world',
      });
    }
    if (psoTenders.length === 0 && charterOffers.length === 0 && corporateRfps.length === 0) {
      out.push({
        id: 'pso-placeholder',
        category: 'contracts',
        severity: 'info',
        title: isTr ? 'İhaleler Yükleniyor...' : 'Loading Regional PSO & Charter Tenders...',
        detail: gameState.airline.hubCode,
        badge: 'PSO',
        inspectTab: 'world',
      });
    }

    // Macro & Geopolitics (live 7-region economy!)
    out.push({
      id: 'macro-index',
      category: 'macro',
      severity:
        gameState.macro.phase === 'boom'
          ? 'ok'
          : gameState.macro.phase === 'soft'
            ? 'warn'
            : 'info',
      title: isTr
        ? `Küresel Talep Endeksi: ${gameState.macro.demandIndex.toFixed(2)} (${gameState.macro.phase})`
        : `Global Demand Index: ${gameState.macro.demandIndex.toFixed(2)} (${gameState.macro.phase})`,
      detail: isTr
        ? `Jet-A1 spot: $${gameState.fuelPrice.toFixed(2)}/L · Hedge: ${gameState.fuelHedges.length}`
        : `Jet-A1 spot: $${gameState.fuelPrice.toFixed(2)}/L · Active hedges: ${gameState.fuelHedges.length}`,
      badge: 'MACRO',
      inspectTab: 'finance',
    });

    const regEcon = worldIntel?.regionalEconomy as Record<string, RawRegionCycle> | undefined;
    if (regEcon && typeof regEcon === 'object') {
      for (const [reg, info] of Object.entries(regEcon)) {
        const dem = typeof info.demandMult === 'number' ? info.demandMult : 1;
        out.push({
          id: `reg-${reg}`,
          category: 'macro',
          severity: dem >= 1.05 ? 'ok' : dem < 0.96 ? 'warn' : 'info',
          title: `${reg} — ${String(info.phase ?? 'steady').toUpperCase()}`,
          detail: `${isTr ? 'Talep' : 'Demand'} ×${dem.toFixed(2)}${typeof info.gdpGrowth === 'number' ? ` · GDP ${(info.gdpGrowth * 100).toFixed(1)}%` : ''}`,
          badge: reg,
        });
      }
    }

    for (const ev of gameState.activeEvents) {
      out.push({
        id: `ev-${ev.id}`,
        category: 'macro',
        severity: ev.demandMult < 1 || ev.fuelMult > 1 ? 'warn' : 'ok',
        title:
          (isTr ? ev.tr : ev.en) ||
          (ev.key ? t(ev.key, ev.params as TranslationParams | undefined) : ev.id),
        detail: `${ev.region || 'GLOBAL'} · ${ev.daysLeft}d · Dem ×${ev.demandMult.toFixed(2)} · Fuel ×${ev.fuelMult.toFixed(2)}`,
        badge: ev.region || 'GLB',
      });
    }

    // 90-Day Forecast (live from worldIntel.forecast90d!)
    const forecast = Array.isArray(worldIntel?.forecast90d)
      ? (worldIntel.forecast90d as RawForecastEvent[])
      : [];
    for (const fe of forecast.slice(0, 8)) {
      const daysUntil = Math.max(0, (fe.startDay ?? gameState.clock.day) - gameState.clock.day);
      out.push({
        id: `fc-${fe.id ?? fe.startDay}`,
        category: 'forecast',
        severity: (fe.demandMult ?? 1) >= 1 ? 'ok' : 'warn',
        title: (isTr ? fe.titleTr : fe.titleEn) || fe.titleEn || fe.kind || 'Mega Event',
        detail: `${fe.region || 'GLB'} · D+${daysUntil} (${fe.durationDays ?? 7}d) · Dem ×${(fe.demandMult ?? 1).toFixed(2)}`,
        badge: `D+${daysUntil}`,
      });
    }

    for (const ord of gameState.aircraftOrders.filter((o) => o.daysLeft <= 90)) {
      out.push({
        id: `fc-ord-${ord.id}`,
        category: 'forecast',
        severity: 'ok',
        title: isTr
          ? `OEM Teslimat: ${ord.qty}× ${ord.typeName}`
          : `OEM Delivery: ${ord.qty}× ${ord.typeName}`,
        detail: `${ord.daysLeft}d · ${ord.engineName}`,
        badge: `D+${ord.daysLeft}`,
        inspectTab: 'market',
      });
    }

    for (const h of gameState.fuelHedges.filter((x) => x.daysLeft <= 90)) {
      out.push({
        id: `fc-hdg-${h.id}`,
        category: 'forecast',
        severity: 'warn',
        title: isTr
          ? `Yakıt Hedge Vadesi (%${Math.round(h.pct * 100)})`
          : `Fuel Hedge Expiring (${Math.round(h.pct * 100)}%)`,
        detail: `$${h.lockedPrice.toFixed(2)}/L · ${h.daysLeft}d`,
        badge: `D+${h.daysLeft}`,
        inspectTab: 'finance',
      });
    }

    return out;
  }, [gameState, latestNews, pendingCrisis, worldIntel, isTr, t]);

  const filtered = items.filter((it) => it.category === category);
  const countByCat = (cat: FeedCategory) => items.filter((it) => it.category === cat).length;

  return (
    <section className="card" style={{ gap: 8 }}>
      <div className="card-head" style={{ alignItems: 'center' }}>
        <span className="card-title">
          {isTr ? 'Operasyon & Dünya Akışı' : 'Ops & World Intelligence Feed'}
        </span>
        <span className="tag mono">{items.length}</span>
      </div>

      <div className="chip-row" style={{ gap: 4 }}>
        {CATEGORY_META.map(({ id, en, tr, Icon }) => {
          const cnt = countByCat(id);
          return (
            <button
              key={id}
              type="button"
              className={`chip-btn${category === id ? ' active' : ''}`}
              onClick={() => setCategory(id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <Icon size={11} />
              {isTr ? tr : en}
              {cnt > 0 && (
                <span className="mono" style={{ fontSize: 9, opacity: 0.8 }}>
                  ({cnt})
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 260, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div className="sub" style={{ padding: '10px 4px', textAlign: 'center' }}>
            {t('noAlerts')}
          </div>
        ) : (
          filtered.map((it) => (
            <div
              key={it.id}
              className={`al-item ${it.severity}`}
              style={{ display: 'flex', flexDirection: 'column', gap: 4, cursor: 'default' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <b style={{ fontSize: 11.4 }}>{it.title}</b>
                {it.badge && <span className="tag mono">{it.badge}</span>}
              </div>
              {it.detail && <div className="sub" style={{ marginTop: 0 }}>{it.detail}</div>}
              {(it.focusCode || it.inspectTab || it.openCrisis) && (
                <div className="row-gap" style={{ marginTop: 2 }}>
                  {it.openCrisis && (
                    <button
                      type="button"
                      className="btn xs primary"
                      onClick={() => setCrisisExpanded(true)}
                    >
                      {isTr ? 'Karar Ver' : 'Decide'}
                    </button>
                  )}
                  {it.focusCode && (
                    <button
                      type="button"
                      className="btn xs ghost"
                      onClick={() => {
                        selectAirport(it.focusCode!);
                        requestMapFocus({ code: it.focusCode!, zoom: 4.5 });
                      }}
                    >
                      <MapPin size={11} /> {it.focusCode}
                    </button>
                  )}
                  {it.inspectTab && (
                    <button
                      type="button"
                      className="btn xs ghost"
                      onClick={() => setActiveTab(it.inspectTab!)}
                    >
                      <Search size={11} /> {isTr ? 'İncele' : 'Inspect'}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
};
