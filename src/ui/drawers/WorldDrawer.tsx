import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Building,
  FileSignature,
  Globe,
  Handshake,
  Megaphone,
  Newspaper,
  Search,
  Trophy,
} from 'lucide-react';
import { ALLIANCES } from '../../data';
import { fmtCompactMoney } from '../../i18n/i18n';
import type { AllianceId, AllianceState } from '../../sim/alliances';
import type { CharterBlockOffer, CorporateRfp, PsoTender } from '../../sim/contracts';
import type { AirlineSubsidiary, MarketingCampaign, MarketingScope } from '../../sim/subsidiaries';
import type { SubsidiaryArchetype } from '../../worker/protocol';
import { useSimStore, useT } from '../../store/useSimStore';
import { WorldFeed } from '../world/WorldFeed';

type WorldSubTab = 'leaderboard' | 'alliances' | 'contracts' | 'group' | 'events';
type TierFilter = 'all' | 't1' | 't2' | 't3' | 'cargo';
type LbSort = 'profit' | 'routes' | 'fleet' | 'name';

interface BoardEntry {
  id: string;
  name: string;
  hub: string;
  strategy: string;
  tier: 1 | 2 | 3;
  isCargo: boolean;
  fleetCount: number;
  routesLen: number;
  wkProfit: number;
  color: string;
  wars: number;
  bankrupt: boolean;
  isYou: boolean;
}

const TIER_FILTERS: Array<{ id: TierFilter; en: string; tr: string }> = [
  { id: 'all', en: 'All', tr: 'Tümü' },
  { id: 't1', en: 'Tier 1', tr: 'Kademe 1' },
  { id: 't2', en: 'Tier 2', tr: 'Kademe 2' },
  { id: 't3', en: 'Tier 3 STOL', tr: 'Kademe 3 STOL' },
  { id: 'cargo', en: 'Cargo', tr: 'Kargo' },
];

/**
 * Promoted World & Rivals primary drawer (Phase 2 + Phase 3):
 * - Leaderboard (virtualized 454-carrier 3-tier global table with clickable column-header sort, Tier/Cargo chips & search)
 * - Alliances & Partnerships (Starline, OneSky, AeroTeam join/leave + gateway feed rules)
 * - Contracts (PSO Regional Subsidy Tenders, Tour-Operator Charter Blocks, Corporate B2B RFPs)
 * - Group & Marketing (Route/Hub Launch Marketing & Airline-Within-an-Airline Subsidiaries)
 * - World Intelligence Feed (`WorldFeed`)
 */
export const WorldDrawer: React.FC = () => {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const isTr = lang === 'tr';
  const gameState = useSimStore((s) => s.gameState);
  const worldIntel = useSimStore((s) => s.worldIntel);
  const requestWorldIntel = useSimStore((s) => s.requestWorldIntel);
  const signPartnership = useSimStore((s) => s.signPartnership);
  const joinAlliance = useSimStore((s) => s.joinAlliance);
  const leaveAlliance = useSimStore((s) => s.leaveAlliance);
  const acceptPsoTender = useSimStore((s) => s.acceptPsoTender);
  const signCharterBlock = useSimStore((s) => s.signCharterBlock);
  const bidCorporateRfp = useSimStore((s) => s.bidCorporateRfp);
  const launchMarketing = useSimStore((s) => s.launchMarketing);
  const createSubsidiary = useSimStore((s) => s.createSubsidiary);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const toast = useSimStore((s) => s.toast);

  const [subTab, setSubTab] = useState<WorldSubTab>('leaderboard');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<LbSort>('profit');
  const [sortDesc, setSortDesc] = useState(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Marketing campaign form state
  const [mktScope, setMktScope] = useState<MarketingScope>('hub');
  const [mktTarget, setMktTarget] = useState('');
  const [mktDays, setMktDays] = useState(30);

  // Subsidiary creation form state
  const [subName, setSubName] = useState('');
  const [subIata, setSubIata] = useState('');
  const [subHub, setSubHub] = useState('');
  const [subArchetype, setSubArchetype] = useState<SubsidiaryArchetype>('regional_feeder');

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (subTab === 'alliances' || subTab === 'contracts' || subTab === 'group') {
      requestWorldIntel();
    }
  }, [subTab, requestWorldIntel]);

  const intel = (worldIntel?.intel ?? {}) as {
    alliances?: AllianceState[];
    playerAllianceId?: AllianceId | null;
    psoTenders?: PsoTender[];
    acceptedPsoIds?: string[];
    charterOffers?: CharterBlockOffer[];
    signedCharterIds?: string[];
    corporateRfps?: CorporateRfp[];
    activeRfpIds?: string[];
    marketingCampaigns?: MarketingCampaign[];
    subsidiaries?: AirlineSubsidiary[];
  };

  const playerWeeklyProfit = useMemo(() => {
    if (!gameState) return 0;
    const hist = gameState.history || [];
    if (hist.length === 0) return (gameState.lastPL?.netProfit ?? 0) * 7;
    const last7 = hist.slice(-7);
    const sum = last7.reduce((acc, h) => acc + (h.profit || 0), 0);
    return last7.length < 7 ? Math.round((sum / last7.length) * 7) : Math.round(sum);
  }, [gameState]);

  const board = useMemo<BoardEntry[]>(() => {
    if (!gameState) return [];
    const entries: BoardEntry[] = [
      {
        id: '__you__',
        name: `${gameState.airline.name} (${t('playerYou')})`,
        hub: gameState.airline.hubCode,
        strategy: 'hub_connector',
        tier: 1,
        isCargo: false,
        fleetCount: gameState.fleet?.length ?? 0,
        routesLen: gameState.routes?.length ?? 0,
        wkProfit: playerWeeklyProfit,
        color: gameState.airline.livery.primary,
        wars: 0,
        bankrupt: false,
        isYou: true,
      },
    ];

    for (const rv of gameState.rivals || []) {
      const rvExtra = rv as typeof rv & { tier?: 1 | 2 | 3 };
      const tier: 1 | 2 | 3 = rvExtra.tier ?? (rv.strategy === 'regional' ? 2 : 1);
      entries.push({
        id: rv.id,
        name: rv.name,
        hub: rv.hub,
        strategy: rv.strategy,
        tier,
        isCargo: rv.strategy === 'cargo',
        fleetCount: rv.fleetCount || 10,
        routesLen: rv.routes?.length ?? 0,
        wkProfit: rv.weeklyProfit || 0,
        color: rv.color,
        wars: Object.keys(rv.priceWars || {}).length,
        bankrupt: Boolean(rv.bankrupt),
        isYou: false,
      });
    }

    const q = query.trim().toLowerCase();
    const filtered = entries.filter((b) => {
      if (tierFilter === 't1' && (b.tier !== 1 || b.isCargo)) return false;
      if (tierFilter === 't2' && (b.tier !== 2 || b.isCargo)) return false;
      if (tierFilter === 't3' && b.tier !== 3) return false;
      if (tierFilter === 'cargo' && !b.isCargo) return false;
      if (!q) return true;
      return `${b.name} ${b.hub} ${b.strategy}`.toLowerCase().includes(q);
    });

    filtered.sort((a, b) => {
      const bDiff = Number(a.bankrupt) - Number(b.bankrupt);
      if (bDiff !== 0) return bDiff;
      let cmp = 0;
      switch (sortBy) {
        case 'profit':
          cmp = a.wkProfit - b.wkProfit;
          break;
        case 'routes':
          cmp = a.routesLen - b.routesLen;
          break;
        case 'fleet':
          cmp = a.fleetCount - b.fleetCount;
          break;
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
      }
      return sortDesc ? -cmp : cmp;
    });

    return filtered;
  }, [gameState, playerWeeklyProfit, tierFilter, query, sortBy, sortDesc, t]);

  const rowVirtualizer = useVirtualizer({
    count: board.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 34,
    overscan: 10,
  });

  const partnerCandidates = useMemo(() => {
    if (!gameState) return [];
    return (gameState.rivals || [])
      .filter((rv) => !rv.bankrupt)
      .sort((a, b) => (b.routes?.length ?? 0) - (a.routes?.length ?? 0))
      .slice(0, 16);
  }, [gameState]);

  if (!gameState) return null;

  const toggleSort = (s: LbSort) => {
    if (sortBy === s) setSortDesc((d) => !d);
    else {
      setSortBy(s);
      setSortDesc(s !== 'name');
    }
  };

  const sortArrow = (s: LbSort) => (sortBy === s ? (sortDesc ? ' ↓' : ' ↑') : '');

  const handleLaunchMarketing = (e: React.FormEvent) => {
    e.preventDefault();
    const target = (mktTarget || gameState.airline.hubCode).trim().toUpperCase();
    if (!target) {
      toast(
        isTr ? 'Bir hedef havalimanı veya rota kodu girin.' : 'Enter a target airport or route code',
        'warn',
      );
      return;
    }
    launchMarketing(mktScope, target, mktDays);
    setMktTarget('');
  };

  const handleCreateSubsidiary = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = subName.trim();
    const iata = subIata.trim().toUpperCase().replace(/[^A-Z]/g, '');
    const hub = (subHub || gameState.airline.hubCode).trim().toUpperCase();
    if (!nm || iata.length < 2) {
      toast(
        isTr
          ? 'İştirak adı ve 2 harfli IATA kodu girin.'
          : 'Enter a subsidiary name and 2-letter IATA code',
        'warn',
      );
      return;
    }
    createSubsidiary({
      name: nm,
      iata: iata.slice(0, 2),
      hubCode: hub,
      archetype: subArchetype,
      primaryColor: gameState.airline.livery.secondary || '#0f766e',
      secondaryColor: gameState.airline.livery.primary,
    });
    setSubName('');
    setSubIata('');
    setSubHub('');
  };

  const virtualItems = rowVirtualizer.getVirtualItems();
  const activeEvents = gameState.activeEvents || [];
  const psoTenders = intel.psoTenders ?? [];
  const charterOffers = intel.charterOffers ?? [];
  const corporateRfps = intel.corporateRfps ?? [];
  const marketingCampaigns = intel.marketingCampaigns ?? [];
  const subsidiaries = intel.subsidiaries ?? [];
  const playerAllianceId = intel.playerAllianceId ?? null;
  const allianceList = intel.alliances ?? [];

  const headerBtnStyle = (active: boolean): React.CSSProperties => ({
    border: 'none',
    background: 'transparent',
    color: active ? 'var(--accent)' : 'inherit',
    font: 'inherit',
    fontWeight: active ? 800 : 700,
    cursor: 'pointer',
    padding: 0,
    textAlign: 'inherit',
    whiteSpace: 'nowrap',
  });

  const scopeLabel = (scope: string) => {
    if (!isTr) return scope.replace(/_/g, ' ');
    if (scope === 'hub') return 'Merkez';
    if (scope === 'route') return 'Rota';
    if (scope === 'event_sponsorship') return 'Etkinlik';
    return scope;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0 }}>
      <div className="seg-switch full" style={{ flexShrink: 0, overflowX: 'auto' }}>
        <button type="button" className={subTab === 'leaderboard' ? 'active' : ''} onClick={() => setSubTab('leaderboard')}>
          <Trophy size={11} />
          <span>{isTr ? 'Sıralama' : 'Ranks'}</span>
        </button>
        <button type="button" className={subTab === 'alliances' ? 'active' : ''} onClick={() => setSubTab('alliances')}>
          <Handshake size={11} />
          <span>{isTr ? 'İttifaklar' : 'Alliances'}</span>
        </button>
        <button type="button" className={subTab === 'contracts' ? 'active' : ''} onClick={() => setSubTab('contracts')}>
          <FileSignature size={11} />
          <span>{isTr ? 'Sözleşmeler' : 'Contracts'}</span>
        </button>
        <button type="button" className={subTab === 'group' ? 'active' : ''} onClick={() => setSubTab('group')}>
          <Building size={11} />
          <span>{isTr ? 'Grup' : 'Group'}</span>
        </button>
        <button type="button" className={subTab === 'events' ? 'active' : ''} onClick={() => setSubTab('events')}>
          <Newspaper size={11} />
          <span>{isTr ? 'Akış' : 'Feed'}</span>
          {activeEvents.length > 0 && <span className="tag amber">{activeEvents.length}</span>}
        </button>
      </div>

      {/* Sub-tab 1: Virtualized 454-Carrier Leaderboard */}
      {subTab === 'leaderboard' && (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 }}>
            <div className="chip-row" style={{ flexWrap: 'wrap' }}>
              {TIER_FILTERS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  className={`chip-btn${tierFilter === tf.id ? ' active' : ''}`}
                  onClick={() => setTierFilter(tf.id)}
                >
                  {isTr ? tf.tr : tf.en}
                </button>
              ))}
            </div>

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
                  placeholder={
                    isTr
                      ? 'Havayolu, merkez (IST, LHR), strateji ara...'
                      : 'Search airline, hub (IST, LHR), strategy...'
                  }
                  style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5 }}
                />
              </div>
              <span className="small muted mono" style={{ whiteSpace: 'nowrap' }}>
                {board.length}
              </span>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="virtual-list-wrap"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 5 }}
          >
            {/* Single clickable sort table header */}
            <div className="lb-row header" style={{ padding: '6px 8px', position: 'sticky', top: 0, zIndex: 2 }}>
              <button
                type="button"
                style={headerBtnStyle(sortBy === 'name')}
                onClick={() => toggleSort('name')}
                title={isTr ? 'Ada göre sırala' : 'Sort by name'}
              >
                # {t('colAirline')}
                {sortArrow('name')}
              </button>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                <button
                  type="button"
                  style={headerBtnStyle(sortBy === 'fleet')}
                  onClick={() => toggleSort('fleet')}
                  title={isTr ? 'Filo sayısına göre sırala' : 'Sort by fleet'}
                >
                  {t('fleet')}
                  {sortArrow('fleet')}
                </button>
                <span className="muted">/</span>
                <button
                  type="button"
                  style={headerBtnStyle(sortBy === 'routes')}
                  onClick={() => toggleSort('routes')}
                  title={isTr ? 'Rota sayısına göre sırala' : 'Sort by routes'}
                >
                  {t('routes')}
                  {sortArrow('routes')}
                </button>
              </span>
              <button
                type="button"
                style={headerBtnStyle(sortBy === 'profit')}
                onClick={() => toggleSort('profit')}
                title={isTr ? 'Haftalık kâra göre sırala' : 'Sort by weekly profit'}
              >
                {t('colWkProfit')}
                {sortArrow('profit')}
              </button>
              <span />
            </div>

            {board.length === 0 ? (
              <div className="empty-state small">{t('noRivalsActive')}</div>
            ) : (
              <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
                {virtualItems.map((vi) => {
                  const b = board[vi.index];
                  const isHi = highlightedId === b.id;
                  return (
                    <div
                      key={b.id}
                      data-index={vi.index}
                      ref={rowVirtualizer.measureElement}
                      className={`lb-row${b.isYou ? ' you' : ''}`}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: 34,
                        transform: `translateY(${vi.start}px)`,
                        padding: '0 8px',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, overflow: 'hidden' }}>
                        <b className="mono muted" style={{ flexShrink: 0 }}>{vi.index + 1}.</b>
                        <i className="dot" style={{ background: b.color, flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                          {b.name}
                        </span>
                        <span className="tag mono" style={{ flexShrink: 0 }}>{b.hub}</span>
                        {b.isCargo ? (
                          <span className="tag cargo" style={{ flexShrink: 0 }}>C</span>
                        ) : !b.isYou ? (
                          <span className="tag" style={{ flexShrink: 0 }}>T{b.tier}</span>
                        ) : null}
                        {b.bankrupt && <span className="tag low" style={{ flexShrink: 0 }}>{t('rivalBankruptBadge')}</span>}
                        {b.wars > 0 && <span className="tag low" style={{ flexShrink: 0 }}>{isTr ? 'SAVAŞ' : 'WAR'}</span>}
                      </span>
                      <span className="mono">{b.fleetCount}/{b.routesLen}</span>
                      <span className={`mono ${b.wkProfit >= 0 ? 'pos' : 'neg'}`}>{fmtCompactMoney(b.wkProfit)}</span>
                      <span style={{ textAlign: 'right' }}>
                        {!b.isYou && !b.bankrupt && (
                          <button
                            type="button"
                            className={`btn xs ${isHi ? 'primary' : 'ghost'}`}
                            onClick={() => {
                              setHighlightedId(isHi ? null : b.id);
                              if (!isHi) requestMapFocus({ code: b.hub, zoom: 2.5 });
                            }}
                          >
                            {t('showOnMap')}
                          </button>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Sub-tab 2: Global Alliances (Join/Leave) & Partnerships */}
      {subTab === 'alliances' && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Globe size={13} />
              <span>
                {isTr
                  ? 'Küresel İttifaklar (Bağlantı ≥ 3.8★, ≥ %82 OTP)'
                  : 'Global Alliances (Gateway Feed ≥ 3.8★, ≥ 82% OTP)'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(allianceList.length > 0
                ? allianceList.map((al) => ({
                    id: al.id as AllianceId,
                    name: al.name,
                    color: al.color,
                    minRating: al.minBrandRating,
                    members: al.memberIds.length,
                    isMember: al.playerMember || playerAllianceId === al.id,
                  }))
                : ALLIANCES.map((al) => ({
                    id: al.id as AllianceId,
                    name: al.name,
                    color: al.color,
                    minRating: al.minRating,
                    members: -1,
                    isMember: playerAllianceId === al.id,
                  }))
              ).map((al) => {
                const eligible = gameState.airline.rating >= al.minRating;
                const memberText =
                  al.members >= 0
                    ? `${al.members} ${isTr ? 'havayolu' : 'airlines'}`
                    : isTr
                      ? 'Yükleniyor...'
                      : 'Loading...';
                return (
                  <div
                    key={al.id}
                    className="asg-row"
                    style={{ borderLeft: `3px solid ${al.color}`, padding: '7px 9px' }}
                  >
                    <div>
                      <b>{al.name}</b>{' '}
                      {al.isMember && <span className="tag green">{isTr ? 'Üye' : 'Member'}</span>}
                      <div className="small muted mono">
                        {memberText} · Min ★ {al.minRating.toFixed(1)} · {isTr ? 'Bağlantı akışı' : 'Gateway feed'}
                      </div>
                    </div>
                    {al.isMember ? (
                      <button type="button" className="btn xs danger-ghost" onClick={() => leaveAlliance()}>
                        {isTr ? 'Ayrıl' : 'Leave'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn xs ${eligible ? 'primary' : 'ghost'}`}
                        disabled={!eligible || Boolean(playerAllianceId)}
                        onClick={() => joinAlliance(al.id)}
                      >
                        {eligible ? (isTr ? 'Katıl' : 'Join') : `★ ${al.minRating}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-title">{t('opsPartnerTitle')}</div>
            {partnerCandidates.length === 0 ? (
              <div className="muted small">{t('noPartnerCand')}</div>
            ) : (
              partnerCandidates.map((rv) => {
                const tier = gameState.partnerships?.[rv.id];
                return (
                  <div key={rv.id} className="ops-row">
                    <span>
                      <i style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 2, background: rv.color, marginRight: 5 }} />
                      {rv.name} <small className="muted mono">({rv.hub})</small>
                    </span>
                    {tier === 'codeshare' ? (
                      <span className="tag green">{isTr ? 'Ortak Uçuş' : 'Codeshare'}</span>
                    ) : (
                      <span className="asg-btns">
                        {tier !== 'interline' ? (
                          <button type="button" className="btn xs ghost" onClick={() => signPartnership(rv.id, 'interline')}>
                            Interline
                          </button>
                        ) : (
                          <span className="tag blue">Interline</span>
                        )}
                        <button type="button" className="btn xs primary" onClick={() => signPartnership(rv.id, 'codeshare')}>
                          {isTr ? 'Ortak Uçuş' : 'Codeshare'}
                        </button>
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Contracts (PSO Tenders, Tour-Operator Charters, Corporate B2B RFPs) */}
      {subTab === 'contracts' && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card">
            <div className="card-title">
              {isTr
                ? `PSO / EAS Bölgesel Kamu Hizmeti İhaleleri (${psoTenders.length})`
                : `PSO / EAS Regional Lifeline Subsidies (${psoTenders.length})`}
            </div>
            {psoTenders.length === 0 ? (
              <div className="small muted">
                {isTr ? 'Şu an açık PSO ihalesi yok.' : 'No open PSO tenders right now.'}
              </div>
            ) : (
              psoTenders.map((td) => (
                <div key={td.id} className="asg-row" style={{ padding: '6px 8px' }}>
                  <div>
                    <b className="mono">{td.from} ↔ {td.to}</b>{' '}
                    {td.awardedToPlayer && <span className="tag green">{isTr ? 'Aktif' : 'Active'}</span>}
                    <div className="small muted mono">
                      +{fmtCompactMoney(td.subsidyPerFlightUsd)}/{isTr ? 'uçuş' : 'flt'} · {td.minWeeklyFreq}×/{isTr ? 'hf' : 'wk'} · ≥{td.minOtpPct}% OTP · {td.termMonths}{isTr ? ' ay' : 'm'}
                    </div>
                  </div>
                  {!td.awardedToPlayer && (
                    <button type="button" className="btn xs ok" onClick={() => acceptPsoTender(td.id)}>
                      {isTr ? 'Kabul Et' : 'Accept'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div className="card-title">
              {isTr
                ? `Sezonluk Tur Operatörü Charter Blokları (${charterOffers.length})`
                : `Seasonal Tour-Operator Charters (${charterOffers.length})`}
            </div>
            {charterOffers.length === 0 ? (
              <div className="small muted">
                {isTr ? 'Şu an uygun charter blok teklifi yok.' : 'No charter block offers available.'}
              </div>
            ) : (
              charterOffers.map((ch) => (
                <div key={ch.id} className="asg-row" style={{ padding: '6px 8px' }}>
                  <div>
                    <b className="mono">{ch.hub} ↔ {ch.leisureAirport}</b>{' '}
                    {ch.active && <span className="tag green">{isTr ? 'İmzalandı' : 'Signed'}</span>}
                    <div className="small muted mono">
                      %{ch.seatAllocationPct} {isTr ? 'blok' : 'block'} @ ${ch.fixedFarePerSeatUsd}/{isTr ? 'koltuk' : 'seat'} · {ch.seasonDays}{isTr ? ' gün' : 'd'}
                    </div>
                  </div>
                  {!ch.active && (
                    <button type="button" className="btn xs primary" onClick={() => signCharterBlock(ch.id, ch.seatAllocationPct)}>
                      {isTr ? 'İmzala' : 'Sign'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div className="card-title">
              {isTr
                ? `Kurumsal B2B Seyahat İhaleleri (${corporateRfps.length})`
                : `Corporate B2B Travel RFPs (${corporateRfps.length})`}
            </div>
            {corporateRfps.length === 0 ? (
              <div className="small muted">
                {isTr ? 'Aktif kurumsal ihale yok.' : 'No active corporate RFPs.'}
              </div>
            ) : (
              corporateRfps.map((rfp) => (
                <div key={rfp.id} className="asg-row" style={{ padding: '6px 8px' }}>
                  <div>
                    <b>{rfp.corpName}</b> <span className="tag mono">{rfp.hubCode}</span>{' '}
                    {rfp.active && <span className="tag green">{isTr ? 'Kazanıldı' : 'Won'}</span>}
                    <div className="small muted mono">
                      {rfp.guaranteedBizPaxPerDay} {isTr ? 'iş/gün' : 'biz/d'} @ ${rfp.premiumFareUsd} · ≥{rfp.minDailyFreq}×/{isTr ? 'g' : 'd'} · ≥{rfp.minOtpPct}% OTP
                    </div>
                  </div>
                  {!rfp.active && (
                    <button type="button" className="btn xs primary" onClick={() => bidCorporateRfp(rfp.id)}>
                      {isTr ? 'Teklif Ver' : 'Bid'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Group Subsidiaries & Launch Marketing */}
      {subTab === 'group' && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <form className="card" onSubmit={handleLaunchMarketing} style={{ gap: 6 }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Megaphone size={13} />
              <span>{isTr ? 'Pazarlama Kampanyası Başlat' : 'Launch Marketing Campaigns'}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 70px', gap: 5 }}>
              <select
                value={mktScope}
                onChange={(e) => setMktScope(e.target.value as MarketingScope)}
                style={{ fontSize: 11, padding: '4px 5px' }}
              >
                <option value="hub">{isTr ? 'Merkez Bilinirliği' : 'Hub Awareness'}</option>
                <option value="route">{isTr ? 'Rota Lansmanı' : 'Route Launch'}</option>
                <option value="event_sponsorship">{isTr ? 'Etkinlik Sponsoru' : 'Event Sponsor'}</option>
              </select>
              <input
                type="text"
                value={mktTarget}
                onChange={(e) => setMktTarget(e.target.value.toUpperCase())}
                placeholder={gameState.airline.hubCode}
                style={{ fontSize: 11, padding: '4px 6px' }}
              />
              <select
                value={mktDays}
                onChange={(e) => setMktDays(Number(e.target.value))}
                style={{ fontSize: 11, padding: '4px 5px' }}
              >
                <option value={30}>{isTr ? '30g' : '30d'}</option>
                <option value={60}>{isTr ? '60g' : '60d'}</option>
                <option value={90}>{isTr ? '90g' : '90d'}</option>
              </select>
            </div>
            <button type="submit" className="btn xs ok full">
              {isTr ? 'Kampanyayı Başlat' : 'Launch Campaign'}
            </button>
            {marketingCampaigns.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {marketingCampaigns.map((mc) => (
                  <div key={mc.id} className="ops-subrow mono">
                    <span><b>{mc.target}</b> ({scopeLabel(mc.scope)})</span>
                    <span className="tag green">+{Math.round(mc.awarenessBoost * 100)}% · {mc.daysLeft}{isTr ? 'g' : 'd'}</span>
                  </div>
                ))}
              </div>
            )}
          </form>

          <form className="card" onSubmit={handleCreateSubsidiary} style={{ gap: 6 }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Building size={13} />
              <span>
                {isTr
                  ? `Grup İştirak Havayolları (${subsidiaries.length})`
                  : `Airline Group Subsidiaries (${subsidiaries.length})`}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr', gap: 5 }}>
              <input
                type="text"
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder={isTr ? 'Ad (örn. SkyLine Express)' : 'Name (e.g. SkyLine Express)'}
                style={{ fontSize: 11, padding: '4px 6px' }}
              />
              <input
                type="text"
                maxLength={2}
                value={subIata}
                onChange={(e) => setSubIata(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))}
                placeholder="IATA"
                className="mono"
                style={{ fontSize: 11, padding: '4px 6px' }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: 5 }}>
              <input
                type="text"
                maxLength={4}
                value={subHub}
                onChange={(e) => setSubHub(e.target.value.toUpperCase())}
                placeholder={`${isTr ? 'Merkez' : 'Hub'} (${gameState.airline.hubCode})`}
                className="mono"
                style={{ fontSize: 11, padding: '4px 6px' }}
              />
              <select
                value={subArchetype}
                onChange={(e) => setSubArchetype(e.target.value as SubsidiaryArchetype)}
                style={{ fontSize: 11, padding: '4px 5px' }}
              >
                <option value="regional_feeder">{isTr ? 'Bölgesel Besleyici' : 'Regional Feeder'}</option>
                <option value="ulcc_leisure">{isTr ? 'ULCC Tatil Taşıyıcısı' : 'ULCC Leisure'}</option>
              </select>
            </div>
            <button type="submit" className="btn xs primary full">
              {isTr ? 'İştirak AOC Kur' : 'Capitalize Subsidiary AOC'}
            </button>
            {subsidiaries.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {subsidiaries.map((sub) => (
                  <div key={sub.id} className="ops-subrow mono">
                    <span>
                      <i style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 2, background: sub.livery.primary, marginRight: 4 }} />
                      <b>{sub.name}</b> ({sub.iata} · {sub.hubCode})
                    </span>
                    <span className="tag blue">
                      {sub.archetype === 'regional_feeder'
                        ? isTr ? 'Bölgesel Besleyici' : 'Regional Feeder'
                        : isTr ? 'ULCC Tatil' : 'ULCC Leisure'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Sub-tab 5: Categorized World Intelligence Feed */}
      {subTab === 'events' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <WorldFeed />
        </div>
      )}
    </div>
  );
};
