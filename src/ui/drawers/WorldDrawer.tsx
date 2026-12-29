import React, { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowUpDown, Globe, Handshake, Newspaper, Search, Trophy } from 'lucide-react';
import { ALLIANCES } from '../../data';
import { fmtCompactMoney } from '../../i18n/i18n';
import { useSimStore, useT } from '../../store/useSimStore';

type WorldSubTab = 'leaderboard' | 'alliances' | 'events';
type LbSort = 'profit' | 'routes' | 'fleet' | 'name';

interface BoardEntry {
  id: string;
  name: string;
  hub: string;
  strategy: string;
  fleetCount: number;
  routesLen: number;
  wkProfit: number;
  color: string;
  wars: number;
  bankrupt: boolean;
  isYou: boolean;
}

/**
 * Promoted World & Rivals primary drawer:
 * - Leaderboard (virtualized 100-rival table with search & sort)
 * - Alliances & Partnerships
 * - World Events & News
 */
export const WorldDrawer: React.FC = () => {
  const t = useT();
  const gameState = useSimStore((s) => s.gameState);
  const lang = useSimStore((s) => s.lang);
  const signPartnership = useSimStore((s) => s.signPartnership);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const toast = useSimStore((s) => s.toast);

  const [subTab, setSubTab] = useState<WorldSubTab>('leaderboard');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<LbSort>('profit');
  const [sortDesc, setSortDesc] = useState(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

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
      entries.push({
        id: rv.id,
        name: rv.name,
        hub: rv.hub,
        strategy: rv.strategy,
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
    const filtered = q
      ? entries.filter((b) =>
          `${b.name} ${b.hub} ${b.strategy}`.toLowerCase().includes(q),
        )
      : entries;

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
  }, [gameState, playerWeeklyProfit, query, sortBy, sortDesc, t]);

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

  const virtualItems = rowVirtualizer.getVirtualItems();
  const activeEvents = gameState.activeEvents || [];
  const newsLog = gameState.newsLog || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0 }}>
      <div className="seg-switch full" style={{ flexShrink: 0 }}>
        <button
          type="button"
          className={subTab === 'leaderboard' ? 'active' : ''}
          onClick={() => setSubTab('leaderboard')}
        >
          <Trophy size={12} />
          <span>Leaderboard</span>
        </button>
        <button
          type="button"
          className={subTab === 'alliances' ? 'active' : ''}
          onClick={() => setSubTab('alliances')}
        >
          <Handshake size={12} />
          <span>Alliances</span>
        </button>
        <button
          type="button"
          className={subTab === 'events' ? 'active' : ''}
          onClick={() => setSubTab('events')}
        >
          <Newspaper size={12} />
          <span>Events &amp; News</span>
          {activeEvents.length > 0 && <span className="tag amber">{activeEvents.length}</span>}
        </button>
      </div>

      {/* Sub-tab 1: Virtualized 100-rival Leaderboard */}
      {subTab === 'leaderboard' && (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 }}>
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
                  placeholder="Search airline, hub (IST, LHR), strategy..."
                  style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5 }}
                />
              </div>
              <span className="small muted mono">{board.length}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <ArrowUpDown size={11} className="muted" />
              {([
                { id: 'profit', label: 'Wk Profit' },
                { id: 'routes', label: 'Routes' },
                { id: 'fleet', label: 'Fleet' },
                { id: 'name', label: 'Name' },
              ] as const).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip-btn${sortBy === s.id ? ' active' : ''}`}
                  style={{ padding: '2px 6px', fontSize: 10 }}
                  onClick={() => toggleSort(s.id)}
                >
                  {s.label} {sortBy === s.id ? (sortDesc ? '↓' : '↑') : ''}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={scrollRef}
            className="virtual-list-wrap"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 5,
            }}
          >
            <div
              className="lb-row header"
              style={{ padding: '6px 8px', position: 'sticky', top: 0, zIndex: 2 }}
            >
              <span># {t('colAirline')}</span>
              <span>
                {t('fleet')}/{t('routes')}
              </span>
              <span>{t('colWkProfit')}</span>
              <span />
            </div>

            {board.length === 0 ? (
              <div className="empty-state small">{t('noRivalsActive')}</div>
            ) : (
              <div
                style={{
                  height: rowVirtualizer.getTotalSize(),
                  position: 'relative',
                  width: '100%',
                }}
              >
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
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <b className="mono muted">{vi.index + 1}.</b>{' '}
                        <i className="dot" style={{ background: b.color }} />
                        {b.name}{' '}
                        <span className="tag mono">{b.hub}</span>{' '}
                        {b.bankrupt && <span className="tag low">{t('rivalBankruptBadge')}</span>}
                        {b.wars > 0 && <span className="tag low">WAR</span>}
                      </span>
                      <span className="mono">
                        {b.fleetCount}/{b.routesLen}
                      </span>
                      <span className={`mono ${b.wkProfit >= 0 ? 'pos' : 'neg'}`}>
                        {fmtCompactMoney(b.wkProfit)}
                      </span>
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

      {/* Sub-tab 2: Alliances & Partnerships */}
      {subTab === 'alliances' && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Globe size={13} />
              <span>Global Alliances</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ALLIANCES.map((al) => {
                const eligible = gameState.airline.rating >= al.minRating;
                return (
                  <div
                    key={al.id}
                    className="asg-row"
                    style={{ borderLeft: `3px solid ${al.color}`, padding: '7px 9px' }}
                  >
                    <div>
                      <b>{al.name}</b>
                      <div className="small muted mono">
                        Hub feed +{Math.round(al.hubBonus * 100)}% · Min ★ {al.minRating.toFixed(1)} · Fee{' '}
                        {fmtCompactMoney(al.joinFee)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn xs ${eligible ? 'primary' : 'ghost'}`}
                      disabled={!eligible}
                      onClick={() =>
                        toast(
                          eligible
                            ? `Alliance application queued for ${al.name}`
                            : `Requires rating ★ ${al.minRating.toFixed(1)}`,
                          eligible ? 'ok' : 'warn',
                        )
                      }
                    >
                      {eligible ? 'Apply' : `★ ${al.minRating}`}
                    </button>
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
                      <i
                        style={{
                          display: 'inline-block',
                          width: 7,
                          height: 7,
                          borderRadius: 2,
                          background: rv.color,
                          marginRight: 5,
                        }}
                      />
                      {rv.name} <small className="muted mono">({rv.hub})</small>
                    </span>
                    {tier === 'codeshare' ? (
                      <span className="tag green">Codeshare</span>
                    ) : (
                      <span className="asg-btns">
                        {tier !== 'interline' ? (
                          <button
                            type="button"
                            className="btn xs ghost"
                            onClick={() => signPartnership(rv.id, 'interline')}
                          >
                            Interline
                          </button>
                        ) : (
                          <span className="tag blue">Interline</span>
                        )}
                        <button
                          type="button"
                          className="btn xs primary"
                          onClick={() => signPartnership(rv.id, 'codeshare')}
                        >
                          Codeshare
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

      {/* Sub-tab 3: World Events & News */}
      {subTab === 'events' && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card">
            <div className="card-title">Active World Events ({activeEvents.length})</div>
            {activeEvents.length === 0 ? (
              <div className="muted small">Clear skies globally — no active macro or regional disruptions.</div>
            ) : (
              activeEvents.map((ev) => {
                const txt = (lang === 'tr' ? ev.tr : ev.en) || ev.key || ev.id;
                return (
                  <div key={`${ev.id}_${ev.daysLeft}`} className="warn-strip" style={{ justifyContent: 'space-between' }}>
                    <span>
                      {ev.region ? <b className="mono">[{ev.region}] </b> : null}
                      {txt}
                    </span>
                    <span className="tag amber mono">{ev.daysLeft}d</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="card">
            <div className="card-title">Operations &amp; Market News</div>
            {newsLog.length === 0 ? (
              <div className="muted small">No recent dispatches.</div>
            ) : (
              <div className="news-list">
                {newsLog.slice(0, 40).map((item, i) => {
                  const text =
                    (lang === 'tr' ? item.tr : item.en) ||
                    (item.key ? t(item.key, item.params as Record<string, string | number> | undefined) : '');
                  return (
                    <div key={`${item.day}_${i}`} className="news-item">
                      <span className="tag mono" style={{ marginRight: 6 }}>
                        D{item.day}
                      </span>
                      {item.category && (
                        <span className="tag blue" style={{ marginRight: 6 }}>
                          {item.category}
                        </span>
                      )}
                      <span>{text}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
