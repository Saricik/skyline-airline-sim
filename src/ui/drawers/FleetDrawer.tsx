import React, { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Layers,
  LayoutGrid,
  List,
  Package,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { AIRCRAFT_MAP, AIRPORT_MAP, getEngineById, WAVES } from '../../data';
import { formatFamilyName } from '../../data/search';
import { renderProfile } from '../../art/aircraftArt';
import { computeAircraftCrewPlan } from '../../sim/crew';
import { SimIndexes } from '../../sim/indexes';
import { computeFleetCommonality } from '../../sim/mro';
import { getP2FConversionQuote } from '../../sim/performance';
import { getRouteGateMode, getRouteGroundTier, roundTripHours } from '../../sim/turnaround';
import type { Aircraft, AircraftTypeRef, AirportRef, Livery, Route, WaveId } from '../../sim/types';
import { fmtCompactMoney, fmtHours } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';
import { RouteAssignPopover } from './RouteAssignPopover';

type FleetFilter = 'all' | 'idle' | 'maintDue' | 'grounded' | 'leased' | 'cargo';
type FleetSort = 'util' | 'condition' | 'age' | 'name';
type ViewMode = 'cards' | 'grid';

const FILTER_OPTIONS: Array<{ id: FleetFilter; en: string; tr: string }> = [
  { id: 'all', en: 'All', tr: 'Tümü' },
  { id: 'idle', en: 'Idle', tr: 'Boşta' },
  { id: 'maintDue', en: 'Maint Due', tr: 'Bakım Gerekli' },
  { id: 'grounded', en: 'Grounded/Refit', tr: 'Yerde/Yenileme' },
  { id: 'leased', en: 'Leased', tr: 'Kiralık' },
  { id: 'cargo', en: 'Cargo', tr: 'Kargo' },
];

const SORT_OPTIONS: Array<{ id: FleetSort; en: string; tr: string }> = [
  { id: 'util', en: 'Utilization', tr: 'Kullanım' },
  { id: 'condition', en: 'Condition', tr: 'Durum' },
  { id: 'age', en: 'Age', tr: 'Yaş' },
  { id: 'name', en: 'Name', tr: 'Ad' },
];

interface FleetItemData {
  ac: Aircraft;
  name: string;
  familyId: string;
  familyLabel: string;
  isFreighter: boolean;
  cargoTon: number;
  usedH: number;
  utilPct: number;
  stations: string[];
  aDue: boolean;
  cDue: boolean;
  maintDue: boolean;
  grounded: boolean;
  leased: boolean;
  engineName: string;
  crewSets: number;
  p2fEligible: boolean;
  p2fTargetId: string | null;
  p2fCost: number;
  searchHay: string;
}

const MemoAircraftProfile: React.FC<{
  typeId: string;
  primary: string;
  secondary: string;
  pattern: string;
  iata: string;
  theme: 'light' | 'dark';
  height?: number;
}> = React.memo(({ typeId, primary, secondary, pattern, iata, theme, height = 46 }) => {
  const svg = useMemo(
    () => renderProfile(typeId, { primary, secondary, pattern, iata }, { height, theme }),
    [typeId, primary, secondary, pattern, iata, height, theme],
  );
  return <div className="ac-profile-thumb" dangerouslySetInnerHTML={{ __html: svg }} />;
});
MemoAircraftProfile.displayName = 'MemoAircraftProfile';

export const FleetDrawer: React.FC = () => {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const isTr = lang === 'tr';
  const gameState = useSimStore((s) => s.gameState);
  const routesById = useSimStore((s) => s.routesById);
  const theme = useSimStore((s) => s.theme);
  const assignAircraft = useSimStore((s) => s.assignAircraft);
  const unassignAircraft = useSimStore((s) => s.unassignAircraft);
  const setAssignmentWave = useSimStore((s) => s.setAssignmentWave);
  const runMaintenance = useSimStore((s) => s.runMaintenance);
  const maintainAllFleet = useSimStore((s) => s.maintainAllFleet);
  const saleLeaseback = useSimStore((s) => s.saleLeaseback);
  const sellAircraft = useSimStore((s) => s.sellAircraft);
  const convertP2F = useSimStore((s) => s.convertP2F);
  const setAircraftBase = useSimStore((s) => s.setAircraftBase);
  const createFleetGroup = useSimStore((s) => s.createFleetGroup);
  const deleteFleetGroup = useSimStore((s) => s.deleteFleetGroup);
  const assignToFleetGroup = useSimStore((s) => s.assignToFleetGroup);
  const installColdChainKit = useSimStore((s) => s.installColdChainKit);
  const worldIntel = useSimStore((s) => s.worldIntel);
  const openModal = useSimStore((s) => s.openModal);

  const coldChainIds = useMemo(() => {
    const raw = (worldIntel?.intel as { coldChainAircraftIds?: string[] } | undefined)?.coldChainAircraftIds;
    return new Set<string>(Array.isArray(raw) ? raw : []);
  }, [worldIntel]);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FleetFilter>('all');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<FleetSort>('util');
  const [sortDesc, setSortDesc] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [newGroupName, setNewGroupName] = useState('');
  const [showGroupBar, setShowGroupBar] = useState(false);

  const [popoverState, setPopoverState] = useState<{
    aircraftId: string;
    replaceRouteId?: string | null;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  const fleet = gameState?.fleet ?? [];
  const fleetGroups = gameState?.fleetGroups ?? [];
  const livery: Livery = gameState?.airline.livery ?? {
    primary: '#1d4f91',
    secondary: '#94a3b8',
    pattern: 'wave',
  };
  const iata = gameState?.airline.iata ?? 'SL';

  const indexes = useMemo(() => {
    const idx = new SimIndexes();
    if (gameState) idx.rebuild(gameState);
    return idx;
  }, [gameState]);

  // Fleet commonality efficiency badge (-12% .. +18%)
  const commonality = useMemo(() => {
    if (!gameState) return null;
    return computeFleetCommonality(
      gameState,
      AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
    );
  }, [gameState]);

  // Available operating bases (Hub + all player route stations)
  const operatingBases = useMemo(() => {
    if (!gameState) return [];
    const set = new Set<string>([gameState.airline.hubCode]);
    for (const r of gameState.routes || []) {
      set.add(r.from);
      set.add(r.to);
    }
    return Array.from(set).sort();
  }, [gameState]);

  const items = useMemo<FleetItemData[]>(() => {
    if (!gameState) return [];
    const q = query.trim().toLowerCase();
    const list: FleetItemData[] = [];

    for (const ac of fleet) {
      const tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) continue;
      if (groupFilter !== 'all' && (ac.fleetGroupId ?? '') !== groupFilter) continue;

      let usedH = 0;
      const stationSet = new Set<string>();
      for (const asg of ac.assignments || []) {
        const r: Route | undefined = routesById[asg.routeId];
        if (!r) continue;
        stationSet.add(r.from);
        stationSet.add(r.to);
        const gh = getRouteGroundTier(gameState, r);
        const gm = getRouteGateMode(
          gameState,
          indexes,
          AIRPORT_MAP as unknown as Record<string, AirportRef>,
          r,
        );
        usedH +=
          roundTripHours(r.distKm, tp as unknown as AircraftTypeRef, ac.cabin, gh, gm) *
          asg.freqPerDay;
      }

      const aDue = ac.ownership !== 'wet' && (ac.fhSinceA || 0) >= 420;
      const cDue = ac.ownership !== 'wet' && (ac.fhSinceC || 0) >= 3100;
      const maintDue = aDue || cDue || ac.condition < 80;
      const grounded = (ac.groundedDays || 0) > 0;
      const leased = ac.ownership === 'lease' || ac.ownership === 'wet';
      const isIdle = (ac.assignments?.length ?? 0) === 0 && !grounded;
      const isFreighter = Boolean(tp.isFreighter);

      if (filter === 'idle' && !isIdle) continue;
      if (filter === 'maintDue' && !maintDue) continue;
      if (filter === 'grounded' && !grounded) continue;
      if (filter === 'leased' && !leased) continue;
      if (filter === 'cargo' && !isFreighter) continue;

      const eng = getEngineById(ac.engineId);
      const familyLabel = formatFamilyName(tp.familyId, lang);
      const searchHay = `${ac.reg} ${tp.name} ${tp.id} ${tp.familyId} ${familyLabel} ${tp.manufacturer} ${eng?.name ?? ''} ${ac.baseCode} ${Array.from(stationSet).join(' ')}`.toLowerCase();
      if (q && !searchHay.includes(q)) continue;

      const crewPlan = computeAircraftCrewPlan(
        ac,
        gameState,
        indexes,
        AIRPORT_MAP as unknown as Record<string, AirportRef>,
        AIRCRAFT_MAP as unknown as Record<string, AircraftTypeRef>,
      );

      const p2f = getP2FConversionQuote(ac, tp as unknown as AircraftTypeRef);

      list.push({
        ac,
        name: tp.name,
        familyId: tp.familyId,
        familyLabel,
        isFreighter,
        cargoTon: tp.cargoTon ?? 0,
        usedH,
        utilPct: Math.min(100, Math.round((usedH / 24) * 100)),
        stations: Array.from(stationSet),
        aDue,
        cDue,
        maintDue,
        grounded,
        leased,
        engineName: eng?.name ?? ac.engineId,
        crewSets: crewPlan.setsNeeded,
        p2fEligible: p2f.ok,
        p2fTargetId: p2f.targetTypeId,
        p2fCost: p2f.cost,
        searchHay,
      });
    }

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case 'util':
          cmp = a.usedH - b.usedH;
          break;
        case 'condition':
          cmp = a.ac.condition - b.ac.condition;
          break;
        case 'age':
          cmp = a.ac.ageYears - b.ac.ageYears;
          break;
        case 'name':
          cmp = a.name.localeCompare(b.name) || a.ac.reg.localeCompare(b.ac.reg);
          break;
      }
      return sortDesc ? -cmp : cmp;
    });

    return list;
  }, [gameState, fleet, routesById, indexes, query, filter, groupFilter, sortBy, sortDesc, lang]);

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (viewMode === 'grid' ? 28 : 244),
    overscan: 6,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  const toggleSort = (s: FleetSort) => {
    if (sortBy === s) setSortDesc((d) => !d);
    else {
      setSortBy(s);
      setSortDesc(s === 'util' || s === 'age');
    }
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = newGroupName.trim();
    if (!nm) return;
    createFleetGroup({ name: nm, rmPolicy: 'balanced', overbookingPct: 0 });
    setNewGroupName('');
  };

  const commPct = commonality ? Math.round((commonality.maintCostMult - 1) * 100) : 0;
  const h24Label = isTr ? '24s' : '24h';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0 }}>
      {/* Top Bulk Bar + Commonality Badge */}
      <div className="bulk-bar" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="btn xs primary" onClick={() => maintainAllFleet(85)}>
          <Wrench size={12} />
          <span>{t('bulkMaintBtn')}</span>
        </button>
        <button
          type="button"
          className={`btn xs ${showGroupBar ? 'primary' : 'ghost'}`}
          onClick={() => setShowGroupBar((v) => !v)}
        >
          <Layers size={12} />
          <span>{isTr ? `Gruplar (${fleetGroups.length})` : `Groups (${fleetGroups.length})`}</span>
        </button>
        {commonality && fleet.length > 0 && (
          <span
            className={`tag mono ${commPct <= 0 ? 'green' : 'amber'}`}
            title={
              isTr
                ? `Benzersiz CCQ ailesi: ${commonality.uniqueFamilies} · Yedek ekip oranı: %${Math.round(commonality.reserveCrewRatio * 100)}`
                : `Unique CCQ families: ${commonality.uniqueFamilies} · Reserve ratio: ${Math.round(commonality.reserveCrewRatio * 100)}%`
            }
          >
            {isTr ? 'Bakım' : 'Maint'} {commPct > 0 ? `+${commPct}%` : `${commPct}%`}
          </span>
        )}
        <div
          className="seg-switch compact ml-auto"
          role="group"
          aria-label={isTr ? 'Görünüm yoğunluğu' : 'View density'}
        >
          <button
            type="button"
            className={viewMode === 'cards' ? 'active' : ''}
            onClick={() => setViewMode('cards')}
            title={isTr ? 'Kart görünümü' : 'Cards view'}
          >
            <LayoutGrid size={12} />
          </button>
          <button
            type="button"
            className={viewMode === 'grid' ? 'active' : ''}
            onClick={() => setViewMode('grid')}
            title={isTr ? 'Tablo görünümü' : 'Grid view'}
          >
            <List size={12} />
          </button>
        </div>
      </div>

      {/* Fleet Groups & Policy Templates bar */}
      {showGroupBar && (
        <div className="card" style={{ padding: '7px 9px', gap: 6, flexShrink: 0 }}>
          <div className="card-title">
            {isTr ? 'Filo Grupları & Politika Şablonları' : 'Fleet Groups & Policy Templates'}
          </div>
          <div className="chip-row" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`chip-btn${groupFilter === 'all' ? ' active' : ''}`}
              onClick={() => setGroupFilter('all')}
            >
              {isTr ? `Tümü (${fleet.length})` : `All (${fleet.length})`}
            </button>
            {fleetGroups.map((fg) => {
              const cnt = fleet.filter((a) => a.fleetGroupId === fg.id).length;
              return (
                <span key={fg.id} className="tpl-chip">
                  <button
                    type="button"
                    className={`chip-btn${groupFilter === fg.id ? ' active' : ''}`}
                    onClick={() => setGroupFilter(fg.id)}
                  >
                    {fg.name} ({cnt})
                  </button>
                  <button
                    type="button"
                    className="tpl-del"
                    title={isTr ? 'Grubu sil' : 'Delete group'}
                    onClick={() => {
                      deleteFleetGroup(fg.id);
                      if (groupFilter === fg.id) setGroupFilter('all');
                    }}
                  >
                    <Trash2 size={10} />
                  </button>
                </span>
              );
            })}
          </div>
          <form onSubmit={handleCreateGroup} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 5 }}>
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder={isTr ? 'Yeni grup (örn. AB ULCC A320neo)' : 'New group (e.g. EU ULCC A320neo)'}
              style={{ padding: '4px 7px', fontSize: 11 }}
            />
            <button type="submit" className="btn xs ok">
              <Plus size={11} /> {isTr ? 'Ekle' : 'Add'}
            </button>
          </form>
        </div>
      )}

      {/* Sticky search, filter chips & sort */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          flexShrink: 0,
          paddingBottom: 3,
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isTr ? 'Ara: TC-, A321neo, IST...' : 'Search TC-, A321neo, IST...'}
              style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5 }}
            />
          </div>
          <span className="small muted mono" style={{ whiteSpace: 'nowrap' }}>
            {items.length}/{fleet.length}
          </span>
        </div>

        <div className="chip-row" style={{ flexWrap: 'wrap' }}>
          {FILTER_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip-btn${filter === f.id ? ' active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {isTr ? f.tr : f.en}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <span className="small muted">
            <ArrowUpDown size={11} />
          </span>
          {SORT_OPTIONS.map((so) => (
            <button
              key={so.id}
              type="button"
              className={`chip-btn${sortBy === so.id ? ' active' : ''}`}
              style={{ padding: '2px 6px', fontSize: 10 }}
              onClick={() => toggleSort(so.id)}
            >
              {isTr ? so.tr : so.en} {sortBy === so.id ? (sortDesc ? '↓' : '↑') : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Virtualized fleet list */}
      {fleet.length === 0 ? (
        <div className="empty-state">
          {isTr
            ? 'Filoda henüz uçak yok. Kiralamak veya sipariş vermek için Uçak Pazarı sekmesini açın.'
            : 'No aircraft in fleet yet. Visit Market to lease or order.'}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state small">
          {isTr ? 'Geçerli filtreye uyan uçak bulunamadı.' : 'No aircraft match the current filter.'}
        </div>
      ) : viewMode === 'grid' ? (
        <div
          ref={scrollRef}
          className="virtual-list-wrap"
          style={{ border: '1px solid var(--border)', borderRadius: 4, background: 'var(--bg-card)' }}
        >
          <div
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 2,
              display: 'grid',
              gridTemplateColumns: '1.35fr 0.7fr 0.55fr 0.5fr 58px',
              alignItems: 'center',
              height: 26,
              padding: '0 6px',
              background: 'var(--bg-subtle)',
              borderBottom: '1px solid var(--border)',
              fontSize: 9.6,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
            }}
          >
            <span>{isTr ? 'Uçak' : 'Aircraft'}</span>
            <span style={{ textAlign: 'right' }}>{isTr ? 'Kull.' : 'Util'}</span>
            <span style={{ textAlign: 'right' }}>{isTr ? 'Durum' : 'Cond'}</span>
            <span style={{ textAlign: 'right' }}>{isTr ? 'Üs' : 'Base'}</span>
            <span style={{ textAlign: 'right' }}>{isTr ? 'İşlem' : 'Act'}</span>
          </div>
          <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {virtualItems.map((vi) => {
              const item = items[vi.index];
              const { ac } = item;
              return (
                <div
                  key={ac.id}
                  data-index={vi.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: 28,
                    transform: `translateY(${vi.start}px)`,
                    display: 'grid',
                    gridTemplateColumns: '1.35fr 0.7fr 0.55fr 0.5fr 58px',
                    alignItems: 'center',
                    padding: '0 6px',
                    fontSize: 10.8,
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflow: 'hidden' }}>
                    <span className="mono" style={{ fontWeight: 700 }}>{ac.reg}</span>
                    <span className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name.replace(/^(Airbus|Boeing)\s+/i, '')}
                    </span>
                    {ac.p2fPending && <span className="tag cargo">P2F</span>}
                    {item.grounded && <span className="tag amber">{ac.groundedDays}{isTr ? 'g' : 'd'}</span>}
                    {!item.grounded && item.maintDue && <span className="tag low">M</span>}
                  </div>
                  <span className={`mono ${item.utilPct === 0 ? 'amber-txt' : ''}`} style={{ textAlign: 'right' }}>
                    {item.utilPct}%
                  </span>
                  <span className={`mono ${ac.condition < 75 ? 'neg' : ''}`} style={{ textAlign: 'right' }}>
                    {Math.round(ac.condition)}%
                  </span>
                  <span className="mono muted" style={{ textAlign: 'right' }}>
                    {ac.baseCode || gameState?.airline.hubCode}
                  </span>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <button
                      type="button"
                      className="icon-btn xs"
                      style={{ width: 20, height: 20 }}
                      onClick={() => setPopoverState({ aircraftId: ac.id })}
                      title={isTr ? 'Rota ata' : 'Assign route'}
                    >
                      <Plus size={11} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn xs"
                      style={{ width: 20, height: 20 }}
                      onClick={() => openModal('cabin', { aircraftId: ac.id })}
                      title={t('cabinConfig')}
                    >
                      C
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div ref={scrollRef} className="virtual-list-wrap">
          <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {virtualItems.map((vi) => {
              const item = items[vi.index];
              const { ac } = item;
              const cab = ac.cabin;
              const ownBadge =
                ac.ownership === 'wet' ? (
                  <span className="tag amber">
                    {t('ownershipWet')} · {t('wetWeeksLeft', { d: ac.wetDaysLeft })}
                  </span>
                ) : ac.ownership === 'lease' ? (
                  <span className="tag blue">
                    {t('ownershipLease')}
                    {ac.leaseDaysLeft ? ` (${ac.leaseDaysLeft}${isTr ? 'g' : 'd'})` : ''}
                  </span>
                ) : (
                  <span className="tag green">{t('ownershipOwned')}</span>
                );

              return (
                <div
                  key={ac.id}
                  data-index={vi.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${vi.start}px)`,
                    paddingBottom: 7,
                  }}
                >
                  <div className="card fleet-card">
                    <div className="card-head">
                      <div>
                        <div className="route-title">
                          <span>{item.name}</span>
                          <span className="tag blue mono">{ac.reg}</span>
                          {item.isFreighter && (
                            <span className="tag cargo">
                              {t('freighterBadge')} · {item.cargoTon}t
                            </span>
                          )}
                          {ac.p2fPending && (
                            <span className="tag cargo">
                              {isTr
                                ? `P2F Dönüşüm (${ac.p2fPending.daysLeft}g)`
                                : `P2F Converting (${ac.p2fPending.daysLeft}d)`}
                            </span>
                          )}
                          {!item.isFreighter && !ac.configured && (
                            <span className="tag amber">{t('notConfiguredTag')}</span>
                          )}
                          {item.grounded && (
                            <span className="tag amber">
                              {isTr ? `Yenileme ${ac.groundedDays}g` : `Refit ${ac.groundedDays}d`}
                            </span>
                          )}
                        </div>
                        <div className="sub">
                          {ownBadge} · {t('condition')}:{' '}
                          <b className={`mono ${ac.condition < 75 ? 'neg' : ''}`}>
                            {Math.round(ac.condition)}%
                          </b>{' '}
                          · {ac.ageYears.toFixed(1)} {isTr ? 'yıl' : 'y'}
                        </div>
                      </div>
                    </div>

                    <MemoAircraftProfile
                      typeId={ac.typeId}
                      primary={livery.primary}
                      secondary={livery.secondary}
                      pattern={livery.pattern}
                      iata={iata}
                      theme={theme}
                      height={48}
                    />

                    <div className="equip-tags">
                      <span className="tag mono">{item.engineName}</span>
                      <span className="tag">{item.familyLabel}</span>
                      {item.isFreighter ? (
                        <span className="tag cargo">
                          {t('cargoPayloadLbl')}: {item.cargoTon}t
                        </span>
                      ) : (
                        <>
                          <span className="tag">{t(`pitch_${cab.pitch || 'standard'}`)}</span>
                          <span className="tag">Wi-Fi: {t(`wifi_${cab.wifi || 'messaging'}`)}</span>
                        </>
                      )}
                      {item.crewSets > 1 && (
                        <span className="tag blue">{t('crewReliefBadge', { n: item.crewSets })}</span>
                      )}
                      {item.aDue && <span className="tag amber">{isTr ? 'A-Bakım' : 'A-Check'}</span>}
                      {item.cDue && <span className="tag low">{isTr ? 'C-Bakım' : 'C-Check'}</span>}
                    </div>

                    {/* Phase 2: Secondary Operating Base & Fleet Group selectors */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: fleetGroups.length > 0 ? '1fr 1fr' : '1fr',
                        gap: 6,
                      }}
                    >
                      <label className="small muted" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span>{isTr ? 'Üs' : 'Base'}</span>
                        <select
                          value={ac.baseCode || gameState?.airline.hubCode || ''}
                          onChange={(e) => setAircraftBase(ac.id, e.target.value)}
                          style={{ padding: '2px 5px', fontSize: 10.5 }}
                        >
                          {operatingBases.map((code) => (
                            <option key={code} value={code}>
                              {code}
                            </option>
                          ))}
                        </select>
                      </label>
                      {fleetGroups.length > 0 && (
                        <label className="small muted" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <span>{isTr ? 'Grup' : 'Group'}</span>
                          <select
                            value={ac.fleetGroupId || ''}
                            onChange={(e) =>
                              assignToFleetGroup([ac.id], e.target.value || null)
                            }
                            style={{ padding: '2px 5px', fontSize: 10.5 }}
                          >
                            <option value="">{isTr ? 'Yok' : 'None'}</option>
                            {fleetGroups.map((fg) => (
                              <option key={fg.id} value={fg.id}>
                                {fg.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>

                    {item.isFreighter ? (
                      <div className="seat-strip mono">
                        <span>
                          {t('cargoPayloadLbl')}: <b>{item.cargoTon}t</b>
                        </span>
                        <span className="ml-auto muted">{fmtHours(item.usedH, lang)} / {h24Label}</span>
                      </div>
                    ) : (
                      <div className="seat-strip mono">
                        <span>
                          E: <b>{cab.eco || 0}</b>
                        </span>
                        {cab.premEco ? (
                          <span>
                            PE: <b>{cab.premEco}</b>
                          </span>
                        ) : null}
                        <span>
                          B: <b>{cab.biz || 0}</b>
                        </span>
                        <span>
                          F: <b>{cab.first || 0}</b>
                        </span>
                        <span className="ml-auto muted">{fmtHours(item.usedH, lang)} / {h24Label}</span>
                      </div>
                    )}

                    {/* Assignments with wave pills */}
                    <div className="asg-list">
                      {(ac.assignments || []).length === 0 ? (
                        <div className="muted small">{t('noAssignments')}</div>
                      ) : (
                        ac.assignments.map((asg) => {
                          const r = routesById[asg.routeId];
                          if (!r) return null;
                          const curWave: WaveId = asg.wave || 'morning';
                          const hasCurfew = Boolean(
                            AIRPORT_MAP[r.from]?.curfew || AIRPORT_MAP[r.to]?.curfew,
                          );
                          const curfewWarn = curWave === 'night' && hasCurfew;
                          return (
                            <div
                              key={asg.routeId}
                              className="asg-row"
                              style={{ flexWrap: 'wrap', gap: 4 }}
                            >
                              <span className="mono">
                                <b>
                                  {r.from} ↔ {r.to}
                                </b>{' '}
                                <small className="muted">({asg.freqPerDay}x)</small>
                              </span>
                              <span className="asg-btns">
                                {(gameState?.routes.length ?? 0) > 1 && (
                                  <button
                                    type="button"
                                    className="btn xs ghost"
                                    title={t('moveRouteBtn')}
                                    onClick={() =>
                                      setPopoverState({
                                        aircraftId: ac.id,
                                        replaceRouteId: r.id,
                                      })
                                    }
                                  >
                                    <ArrowLeftRight size={11} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn xs ghost"
                                  onClick={() => unassignAircraft(ac.id, r.id, 1)}
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  className="btn xs ghost"
                                  onClick={() => assignAircraft(ac.id, r.id, 1, curWave)}
                                >
                                  +
                                </button>
                              </span>
                              <div
                                style={{
                                  width: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <div className="wave-bar">
                                  {WAVES.map((w) => (
                                    <button
                                      key={w.id}
                                      type="button"
                                      className={`wave-pill${curWave === w.id ? ' active' : ''}${curWave === w.id && w.id === 'night' && hasCurfew ? ' warn' : ''}`}
                                      onClick={() => setAssignmentWave(ac.id, r.id, w.id)}
                                    >
                                      {t(w.key)}
                                    </button>
                                  ))}
                                </div>
                                {curfewWarn && (
                                  <span className="tag amber">{t('waveCurfewWarn')}</span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {(gameState?.routes.length ?? 0) > 0 && (
                      <button
                        type="button"
                        className="btn xs ok full"
                        onClick={() => setPopoverState({ aircraftId: ac.id })}
                        disabled={item.grounded}
                      >
                        <Plus size={12} />
                        <span>{t('addAssignment')}</span>
                      </button>
                    )}

                    <div className="card-foot" style={{ flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn xs ghost"
                        onClick={() => openModal('cabin', { aircraftId: ac.id })}
                      >
                        {item.isFreighter ? t('cargoDeckTitle') : t('cabinConfig')}
                      </button>
                      <button
                        type="button"
                        className="btn xs ghost"
                        onClick={() => runMaintenance(ac.id)}
                      >
                        {t('maintenanceCheck')}
                      </button>
                      {item.p2fEligible && item.p2fTargetId && (
                        <button
                          type="button"
                          className="btn xs ghost"
                          title={
                            isTr
                              ? `30 günlük MRO P2F dönüşümü (${item.p2fTargetId.toUpperCase()} · ${fmtCompactMoney(item.p2fCost)})`
                              : `30-day MRO P2F conversion to ${item.p2fTargetId.toUpperCase()} (${fmtCompactMoney(item.p2fCost)})`
                          }
                          onClick={() => {
                            const msg = isTr
                              ? `${ac.reg} uçağı kargo tipine (${item.p2fTargetId?.toUpperCase()}) dönüştürülsün mü?\nMaliyet: ${fmtCompactMoney(item.p2fCost)}\nYerde kalma süresi: 30 gün`
                              : `Convert ${ac.reg} to freighter (${item.p2fTargetId?.toUpperCase()})?\nCost: ${fmtCompactMoney(item.p2fCost)}\nDowntime: 30 days`;
                            if (window.confirm(msg)) {
                              convertP2F(ac.id);
                            }
                          }}
                        >
                          <Package size={11} />
                          <span>P2F</span>
                        </button>
                      )}
                      {coldChainIds.has(ac.id) ? (
                        <span
                          className="tag blue"
                          title={
                            isTr
                              ? 'İklim kontrollü Soğuk Zincir ULD Kiti kurulu'
                              : 'Climate-controlled Cold-Chain ULD Kit installed'
                          }
                        >
                          {isTr ? 'Soğuk Zincir' : 'Cold-Chain'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn xs ghost"
                          title={
                            isTr
                              ? 'Soğuk Zincir ULD Kiti kur (ilaç ve bozulabilir kargo)'
                              : 'Install Cold-Chain ULD Kit (pharma & perishables cargo)'
                          }
                          onClick={() => installColdChainKit(ac.id)}
                        >
                          {isTr ? '❄️ Soğuk Zincir' : '❄️ Cold-Chain'}
                        </button>
                      )}
                      {ac.ownership === 'owned' && (
                        <button
                          type="button"
                          className="btn xs ghost"
                          onClick={() => saleLeaseback(ac.id)}
                        >
                          {t('saleLeasebackBtn')}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn xs danger-ghost ml-auto"
                        onClick={() => {
                          if (window.confirm(t('sellConfirm', { reg: ac.reg }))) {
                            sellAircraft(ac.id);
                          }
                        }}
                      >
                        {ac.ownership === 'owned' ? t('sellAircraft') : t('returnLease')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {popoverState && (
        <RouteAssignPopover
          aircraftId={popoverState.aircraftId}
          replaceRouteId={popoverState.replaceRouteId ?? null}
          onClose={() => setPopoverState(null)}
        />
      )}
    </div>
  );
};
