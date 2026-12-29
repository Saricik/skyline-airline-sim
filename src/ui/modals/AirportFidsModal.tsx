import { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDownLeft, ArrowUpRight, Plane, Radio, Search, X } from 'lucide-react';
import { AIRPORT_MAP } from '../../data';
import { useSimStore, useT } from '../../store/useSimStore';
import type { FidsRow } from '../../worker/protocol';

export interface AirportFidsModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

type FidsFilterScope = 'airport' | 'hubs' | 'player';
type DirectionFilter = 'all' | 'dep' | 'arr';

interface DisplayFidsRow extends FidsRow {
  uid: string;
  direction: 'DEP' | 'ARR';
  carrierColor: string;
  displayStatus: 'BOARDING' | 'AIRBORNE' | 'TURNAROUND' | 'DELAYED';
}

function mapStatusBadge(row: FidsRow, seed: number): DisplayFidsRow['displayStatus'] {
  if (row.statusKey === 'stBoarding') return 'BOARDING';
  if (row.statusKey === 'stClimbing' || row.statusKey === 'stCruising' || row.statusKey === 'stDescending') {
    return 'AIRBORNE';
  }
  if (row.statusKey === 'stTurnaround') return 'TURNAROUND';
  if (row.statusKey === 'stDelayed') return 'DELAYED';
  return seed % 11 === 0 ? 'DELAYED' : seed % 4 === 0 ? 'TURNAROUND' : 'BOARDING';
}

function statusBadgeClass(status: DisplayFidsRow['displayStatus']): string {
  if (status === 'AIRBORNE') return 'green';
  if (status === 'BOARDING') return 'blue';
  if (status === 'DELAYED') return 'low';
  return 'amber';
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function AirportFidsModal({ payload, onClose }: AirportFidsModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const selectedAirportCode = useSimStore((s) => s.selectedAirportCode);
  const fids = useSimStore((s) => s.fids);
  const requestFids = useSimStore((s) => s.requestFids);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const trackFlight = useSimStore((s) => s.trackFlight);

  const hubCode = gameState?.airline.hubCode ?? 'IST';
  const defaultAirport = (payload?.airportCode as string) || selectedAirportCode || hubCode;

  const [scope, setScope] = useState<FidsFilterScope>(
    (payload?.scope as FidsFilterScope) || (payload?.airportCode || selectedAirportCode ? 'airport' : 'player'),
  );
  const [targetAirport, setTargetAirport] = useState<string>(defaultAirport);
  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [query, setQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | DisplayFidsRow['displayStatus']>('all');

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scope === 'airport') requestFids(targetAirport);
    else requestFids(undefined);
  }, [scope, targetAirport, requestFids]);

  // Identify player hubs (primary hub + high-spoke stations >= 3 routes)
  const playerHubs = useMemo(() => {
    const hubs = new Set<string>();
    if (!gameState) return hubs;
    hubs.add(gameState.airline.hubCode);
    const counts = new Map<string, number>();
    for (const r of gameState.routes) {
      counts.set(r.from, (counts.get(r.from) ?? 0) + 1);
      counts.set(r.to, (counts.get(r.to) ?? 0) + 1);
    }
    counts.forEach((cnt, code) => {
      if (cnt >= 3) hubs.add(code);
    });
    return hubs;
  }, [gameState]);

  const rows: DisplayFidsRow[] = useMemo(() => {
    const out: DisplayFidsRow[] = [];
    const seen = new Set<string>();
    const playerIata = gameState?.airline.iata ?? 'SKL';
    const playerColor = gameState?.airline.livery.primary ?? '#1d4f91';

    // 1. Live worker FIDS rows (player + any worker-reported rival rows)
    const workerRows = fids?.rows ?? [];
    for (let i = 0; i < workerRows.length; i++) {
      const r = workerRows[i];
      const matchesAirport =
        scope === 'player'
          ? r.isPlayer
          : scope === 'hubs'
            ? playerHubs.has(r.from) || playerHubs.has(r.to)
            : r.from === targetAirport || r.to === targetAirport;
      if (!matchesAirport) continue;
      const dir: 'DEP' | 'ARR' =
        scope === 'airport' ? (r.from === targetAirport ? 'DEP' : 'ARR') : playerHubs.has(r.from) ? 'DEP' : 'ARR';
      const key = `${r.callsign}_${r.from}_${r.to}`;
      seen.add(key);
      out.push({
        ...r,
        uid: key,
        direction: dir,
        carrierIata: r.carrierIata || (r.isPlayer ? playerIata : ''),
        carrierColor: r.isPlayer ? playerColor : '#64748b',
        displayStatus: mapStatusBadge(r, hashSeed(key)),
      });
    }

    // 2. Augment with active rival carrier flights for realistic multi-carrier boards
    if (scope !== 'player' && gameState?.rivals?.length) {
      const statuses: DisplayFidsRow['displayStatus'][] = ['AIRBORNE', 'BOARDING', 'TURNAROUND', 'DELAYED'];
      const acPool = ['A320neo', 'A321neo', 'B737-800', 'B737 MAX 8', 'E195-E2', 'A330-300', 'B787-9', 'A350-900', 'B777-300ER'];
      const minuteBucket = Math.floor((gameState.clock.minuteOfDay || 420) / 30);

      for (const rv of gameState.rivals) {
        if (rv.bankrupt) continue;
        for (const rt of rv.routes) {
          const hit =
            scope === 'airport'
              ? rt.from === targetAirport || rt.to === targetAirport
              : playerHubs.has(rt.from) || playerHubs.has(rt.to);
          if (!hit) continue;

          const h = hashSeed(`${rv.iata}_${rt.from}_${rt.to}_${minuteBucket}`);
          const fNum = 100 + (h % 890);
          const callsign = `${rv.iata}${fNum}`;
          const key = `${callsign}_${rt.from}_${rt.to}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const isDep =
            scope === 'airport' ? rt.from === targetAirport : playerHubs.has(rt.from);
          const st = statuses[h % statuses.length];
          const gateNum = 1 + (h % 48);
          const gateTerm = String.fromCharCode(65 + (h % 4));
          const acName = acPool[h % acPool.length];
          const cap = acName.includes('350') || acName.includes('777') ? 310 : acName.includes('330') || acName.includes('787') ? 270 : acName.includes('E195') ? 120 : 180;
          const lf = 58 + (h % 36);

          out.push({
            uid: key,
            callsign,
            from: rt.from,
            to: rt.to,
            reg: `${rv.iata}-${10 + (h % 89)}`,
            typeId: acName.toLowerCase(),
            typeName: acName,
            isFreighter: false,
            cargoTon: 0,
            cargoOnboardTon: 0,
            gate: `${gateTerm}${gateNum}`,
            lf,
            seatsTotal: cap,
            paxOnboard: Math.round((cap * lf) / 100),
            statusKey:
              st === 'AIRBORNE'
                ? 'stCruising'
                : st === 'TURNAROUND'
                  ? 'stTurnaround'
                  : st === 'DELAYED'
                    ? 'stDelayed'
                    : 'stBoarding',
            progress: st === 'AIRBORNE' ? 15 + (h % 75) : 0,
            carrierIata: rv.iata,
            carrierName: rv.name,
            carrierColor: rv.color || '#64748b',
            isPlayer: false,
            flightIndex: null,
            direction: isDep ? 'DEP' : 'ARR',
            displayStatus: st,
          });
          if (out.length >= 240) break;
        }
        if (out.length >= 240) break;
      }
    }

    // Filter by direction, status & search query
    const q = query.trim().toLowerCase();
    return out
      .filter((r) => {
        if (direction === 'dep' && r.direction !== 'DEP') return false;
        if (direction === 'arr' && r.direction !== 'ARR') return false;
        if (statusFilter !== 'all' && r.displayStatus !== statusFilter) return false;
        if (q) {
          const hay = `${r.callsign} ${r.from} ${r.to} ${r.typeName} ${r.reg} ${r.carrierIata ?? ''} ${r.carrierName ?? ''} ${r.gate}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isPlayer) - Number(a.isPlayer) || a.callsign.localeCompare(b.callsign));
  }, [fids?.rows, gameState, scope, targetAirport, playerHubs, direction, statusFilter, query]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 40,
    overscan: 10,
  });

  const handleRowClick = (r: DisplayFidsRow) => {
    if (!r.isPlayer || r.flightIndex === null) return;
    trackFlight(r.callsign, r.flightIndex);
    requestMapFocus({ flightIndex: r.flightIndex });
    onClose();
  };

  const targetAp = AIRPORT_MAP[targetAirport];
  const hubList = useMemo(() => Array.from(playerHubs), [playerHubs]);

  return (
    <div className="modal-card fids-modal" style={{ maxWidth: 840 }}>
      <div className="modal-head">
        <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <Radio size={15} />
          <span>{t('fidsTitle')}</span>
          <span className="tag blue mono">
            {scope === 'airport'
              ? `${targetAirport}${targetAp ? ` · ${targetAp.city}` : ''}`
              : scope === 'hubs'
                ? `${hubList.length} HUB`
                : gameState?.airline.iata ?? 'YOU'}
          </span>
          <span className="tag mono">{rows.length}</span>
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>

      {/* Primary scope filter tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="seg-switch">
          <button
            type="button"
            className={scope === 'airport' ? 'active' : ''}
            onClick={() => setScope('airport')}
          >
            {lang === 'tr' ? 'Seçili Meydan' : 'Selected Airport'}
          </button>
          <button
            type="button"
            className={scope === 'hubs' ? 'active' : ''}
            onClick={() => setScope('hubs')}
          >
            {lang === 'tr' ? 'Hub’larım' : 'My Hubs'}
          </button>
          <button
            type="button"
            className={scope === 'player' ? 'active' : ''}
            onClick={() => setScope('player')}
          >
            {lang === 'tr' ? 'Sadece Havayolum' : 'My Airline Only'}
          </button>
        </div>

        <div className="seg-switch compact">
          <button
            type="button"
            className={direction === 'all' ? 'active' : ''}
            onClick={() => setDirection('all')}
          >
            {lang === 'tr' ? 'Tümü' : 'All'}
          </button>
          <button
            type="button"
            className={direction === 'dep' ? 'active' : ''}
            onClick={() => setDirection('dep')}
          >
            <ArrowUpRight size={12} /> DEP
          </button>
          <button
            type="button"
            className={direction === 'arr' ? 'active' : ''}
            onClick={() => setDirection('arr')}
          >
            <ArrowDownLeft size={12} /> ARR
          </button>
        </div>
      </div>

      {/* Secondary airport selector + search + status filter */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: scope === 'airport' ? 'minmax(110px, 0.7fr) 1.4fr minmax(120px, 0.8fr)' : '1.6fr minmax(130px, 0.8fr)',
          gap: 6,
        }}
      >
        {scope === 'airport' && (
          <input
            type="text"
            maxLength={3}
            value={targetAirport}
            onChange={(e) => setTargetAirport(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
            placeholder="IATA"
            className="mono"
            style={{ fontWeight: 700, textTransform: 'uppercase' }}
            aria-label="Airport IATA code"
          />
        )}
        <div style={{ position: 'relative' }}>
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
            placeholder={lang === 'tr' ? 'Uçuş, havayolu, kapı veya uçak ara...' : 'Filter flight, carrier, gate, aircraft...'}
            style={{ paddingLeft: 26 }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | DisplayFidsRow['displayStatus'])}
          aria-label="Status filter"
        >
          <option value="all">{lang === 'tr' ? 'Tüm Durumlar' : 'All Statuses'}</option>
          <option value="BOARDING">BOARDING</option>
          <option value="AIRBORNE">AIRBORNE</option>
          <option value="TURNAROUND">TURNAROUND</option>
          <option value="DELAYED">DELAYED</option>
        </select>
      </div>

      {/* Split-flap / digital departure & arrival board */}
      <div
        className="wk-table-wrap fids-wrap"
        style={{
          maxHeight: 400,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-deep)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div
          className="mono"
          style={{
            display: 'grid',
            gridTemplateColumns: '48px 104px 124px 1.25fr 64px 96px 102px',
            gap: 6,
            padding: '7px 10px',
            fontSize: 9.5,
            fontWeight: 700,
            letterSpacing: '0.5px',
            textTransform: 'uppercase',
            background: 'var(--bg-subtle)',
            color: 'var(--text-muted)',
            borderBottom: '1px solid var(--border-strong)',
          }}
        >
          <span>DIR</span>
          <span>{t('fidsColFlight')}</span>
          <span>{t('fidsColRoute')}</span>
          <span>{t('fidsColAircraft')}</span>
          <span>{t('fidsColGate')}</span>
          <span>{t('fidsColLoad')}</span>
          <span style={{ textAlign: 'right' }}>{t('fidsColStatus')}</span>
        </div>

        <div ref={scrollRef} style={{ overflowY: 'auto', maxHeight: 360, minHeight: 160, position: 'relative' }}>
          {rows.length === 0 ? (
            <div className="muted small" style={{ textAlign: 'center', padding: 28 }}>
              <Plane size={18} style={{ marginBottom: 6, opacity: 0.65 }} />
              <div>{t('fidsEmpty')}</div>
            </div>
          ) : (
            <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
              {rowVirtualizer.getVirtualItems().map((vi) => {
                const r = rows[vi.index];
                const canTrack = r.isPlayer && r.flightIndex !== null;
                return (
                  <div
                    key={r.uid}
                    onClick={() => handleRowClick(r)}
                    className={`fids-row${canTrack ? ' live' : ''}`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${vi.size}px`,
                      transform: `translateY(${vi.start}px)`,
                      display: 'grid',
                      gridTemplateColumns: '48px 104px 124px 1.25fr 64px 96px 102px',
                      gap: 6,
                      alignItems: 'center',
                      padding: '0 10px',
                      borderBottom: '1px solid var(--border)',
                      background: r.isPlayer ? 'var(--accent-soft)' : vi.index % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-panel)',
                      fontSize: 11.2,
                      cursor: canTrack ? 'pointer' : 'default',
                    }}
                  >
                    <span className={`tag mono ${r.direction === 'DEP' ? 'blue' : 'amber'}`} style={{ textAlign: 'center', fontSize: 9 }}>
                      {r.direction}
                    </span>

                    <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 8,
                          height: 8,
                          borderRadius: 2,
                          background: r.carrierColor,
                          flexShrink: 0,
                        }}
                      />
                      <b style={{ letterSpacing: '0.4px' }}>{r.callsign}</b>
                    </div>

                    <span className="mono" style={{ fontWeight: 600 }}>
                      {r.from} → {r.to}
                    </span>

                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.typeName.replace('Airbus ', '').replace('Boeing ', '')}{' '}
                      <small className="muted mono">({r.reg})</small>
                    </span>

                    <span
                      className="mono"
                      style={{
                        fontWeight: 700,
                        padding: '1px 5px',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border)',
                        borderRadius: 3,
                        textAlign: 'center',
                      }}
                    >
                      {r.gate}
                    </span>

                    <span className="mono small">
                      {r.isFreighter
                        ? `${r.cargoOnboardTon}/${r.cargoTon}t`
                        : `${r.paxOnboard}/${r.seatsTotal}`}{' '}
                      <span className="muted">({r.lf}%)</span>
                    </span>

                    <span style={{ textAlign: 'right' }}>
                      <span
                        className={`tag mono ${statusBadgeClass(r.displayStatus)}`}
                        style={{ letterSpacing: '0.45px', fontWeight: 800, fontSize: 9 }}
                      >
                        {r.displayStatus}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="modal-foot" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="muted small">
          {lang === 'tr'
            ? 'Canlı havayolu uçuşlarına tıklayarak haritada takip edebilirsiniz.'
            : 'Click any live player flight row to track it on the map.'}
        </span>
        <button type="button" className="btn primary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </div>
  );
}

export default AirportFidsModal;
