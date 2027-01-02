import { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDownLeft, ArrowUpRight, Plane, Radio, Search, X } from 'lucide-react';
import { AIRPORT_MAP, getAirportSlotLevel } from '../../data';
import { useSimStore, useT } from '../../store/useSimStore';
import type { CarrierTier, FidsRow, FidsScope } from '../../worker/protocol';

export interface AirportFidsModalProps {
  payload?: Record<string, unknown>;
  onClose: () => void;
}

type DirectionFilter = 'all' | 'dep' | 'arr';
type DisplayStatus = 'BOARDING' | 'AIRBORNE' | 'TURNAROUND' | 'DELAYED';

interface DisplayFidsRow extends Omit<FidsRow, 'direction'> {
  uid: string;
  direction: 'DEP' | 'ARR';
  carrierColor: string;
  carrierTier: CarrierTier;
  scheduledTime: string;
  displayStatus: DisplayStatus;
}

function mapStatusBadge(row: FidsRow, seed: number, dir: 'DEP' | 'ARR'): DisplayStatus {
  if (row.statusKey === 'stBoarding') return 'BOARDING';
  if (row.statusKey === 'stClimbing' || row.statusKey === 'stCruising' || row.statusKey === 'stDescending') {
    return 'AIRBORNE';
  }
  if (row.statusKey === 'stTurnaround') return dir === 'ARR' ? 'TURNAROUND' : 'BOARDING';
  if (row.statusKey === 'stDelayed') return 'DELAYED';
  if (seed % 11 === 0) return 'DELAYED';
  if (dir === 'ARR' && seed % 5 === 0) return 'TURNAROUND';
  return seed % 2 === 0 ? 'AIRBORNE' : 'BOARDING';
}

function statusBadgeClass(status: DisplayStatus): string {
  if (status === 'AIRBORNE') return 'green';
  if (status === 'BOARDING') return 'blue';
  if (status === 'DELAYED') return 'low';
  return 'amber';
}

function tierBadgeLabel(tier: CarrierTier): string {
  if (tier === 1) return 'T1';
  if (tier === 2) return 'T2';
  return 'T3';
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatScheduledTime(seed: number, minuteOfDay: number): string {
  const offsetMin = (seed % 480) - 90;
  const total = ((minuteOfDay + offsetMin) % 1440 + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(Math.floor(total % 60)).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function AirportFidsModal({ payload, onClose }: AirportFidsModalProps) {
  const t = useT();
  const lang = useSimStore((s) => s.lang);
  const gameState = useSimStore((s) => s.gameState);
  const selectedAirportCode = useSimStore((s) => s.selectedAirportCode);
  const fids = useSimStore((s) => s.fids);
  const sendCommand = useSimStore((s) => s.sendCommand);
  const requestMapFocus = useSimStore((s) => s.requestMapFocus);
  const trackFlight = useSimStore((s) => s.trackFlight);
  const openModal = useSimStore((s) => s.openModal);

  const hubCode = gameState?.airline.hubCode ?? 'IST';
  const defaultAirport = (payload?.airportCode as string) || selectedAirportCode || hubCode;

  const [scope, setScope] = useState<FidsScope>(
    (payload?.scope as FidsScope) ||
      (payload?.airportCode || selectedAirportCode ? 'airport' : 'player'),
  );
  const [targetAirport, setTargetAirport] = useState<string>(defaultAirport);
  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [tierFilter, setTierFilter] = useState<'all' | CarrierTier>('all');
  const [query, setQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | DisplayStatus>('all');

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    sendCommand({
      type: 'GET_FIDS',
      airportCode: scope === 'airport' ? targetAirport : undefined,
      scope,
    });
  }, [scope, targetAirport, sendCommand]);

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

  const targetAp = AIRPORT_MAP[targetAirport];
  const slotLevel = targetAp ? getAirportSlotLevel(targetAp) : 1;

  const rows: DisplayFidsRow[] = useMemo(() => {
    const out: DisplayFidsRow[] = [];
    const seen = new Set<string>();
    const playerIata = gameState?.airline.iata ?? 'SKL';
    const playerColor = gameState?.airline.livery.primary ?? '#1d4f91';
    const minuteOfDay = gameState?.clock.minuteOfDay ?? 420;

    // 1. Live worker multi-carrier FIDS rows (powered by Ecosystem engine for all 5,233 airports)
    const workerRows = fids?.rows ?? [];
    for (let i = 0; i < workerRows.length; i++) {
      const r = workerRows[i];
      const matchesScope =
        scope === 'player'
          ? r.isPlayer
          : scope === 'hubs'
            ? playerHubs.has(r.from) || playerHubs.has(r.to)
            : r.from === targetAirport || r.to === targetAirport;
      if (!matchesScope) continue;

      const rawDir = r.direction;
      const dir: 'DEP' | 'ARR' =
        rawDir === 'dep'
          ? 'DEP'
          : rawDir === 'arr'
            ? 'ARR'
            : scope === 'airport'
              ? r.from === targetAirport
                ? 'DEP'
                : 'ARR'
              : playerHubs.has(r.from)
                ? 'DEP'
                : 'ARR';

      const key = `${r.callsign}_${r.from}_${r.to}_${dir}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const seed = hashSeed(key);
      out.push({
        ...r,
        uid: key,
        direction: dir,
        carrierIata: r.carrierIata || (r.isPlayer ? playerIata : ''),
        carrierColor: r.carrierColor || (r.isPlayer ? playerColor : '#64748b'),
        carrierTier: r.carrierTier ?? (r.isPlayer ? 1 : 2),
        scheduledTime: r.scheduledTime || formatScheduledTime(seed, minuteOfDay),
        displayStatus: mapStatusBadge(r, seed, dir),
      });
    }

    // 2. Fallback augmentation if worker only returned player rows (e.g. non-ecosystem legacy save)
    const hasRivalRows = out.some((r) => !r.isPlayer);
    if (!hasRivalRows && scope !== 'player' && gameState?.rivals?.length) {
      const acPool = [
        'A320neo',
        'A321neo',
        'B737-800',
        'B737 MAX 8',
        'E195-E2',
        'A330-300',
        'B787-9',
        'A350-900',
        'B777-300ER',
      ];
      const minuteBucket = Math.floor(minuteOfDay / 30);

      for (const rv of gameState.rivals) {
        if (rv.bankrupt) continue;
        for (const rt of rv.routes) {
          const hit =
            scope === 'airport'
              ? rt.from === targetAirport || rt.to === targetAirport
              : playerHubs.has(rt.from) || playerHubs.has(rt.to);
          if (!hit) continue;

          // Emit BOTH outbound DEP and return ARR legs symmetrically around the airport/hub
          const legs: Array<{ from: string; to: string; dir: 'DEP' | 'ARR'; legOffset: number }> = [];
          if (scope === 'airport') {
            const other = rt.from === targetAirport ? rt.to : rt.from;
            legs.push({ from: targetAirport, to: other, dir: 'DEP', legOffset: 0 });
            legs.push({ from: other, to: targetAirport, dir: 'ARR', legOffset: 17 });
          } else {
            const hubEnd = playerHubs.has(rt.from) ? rt.from : rt.to;
            const otherEnd = hubEnd === rt.from ? rt.to : rt.from;
            legs.push({ from: hubEnd, to: otherEnd, dir: 'DEP', legOffset: 0 });
            legs.push({ from: otherEnd, to: hubEnd, dir: 'ARR', legOffset: 17 });
          }

          for (const leg of legs) {
            const h = hashSeed(`${rv.iata}_${leg.from}_${leg.to}_${leg.dir}_${minuteBucket}`);
            const callsign = `${rv.iata}${100 + ((h + leg.legOffset) % 890)}`;
            const key = `${callsign}_${leg.from}_${leg.to}_${leg.dir}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const st: DisplayStatus =
              h % 11 === 0
                ? 'DELAYED'
                : leg.dir === 'ARR' && h % 5 === 0
                  ? 'TURNAROUND'
                  : h % 2 === 0
                    ? 'AIRBORNE'
                    : 'BOARDING';
            const gateTerm = String.fromCharCode(65 + (h % 4));
            const gateNum = 1 + (h % 48);
            const acName = acPool[h % acPool.length];
            const cap =
              acName.includes('350') || acName.includes('777')
                ? 310
                : acName.includes('330') || acName.includes('787')
                  ? 270
                  : acName.includes('E195')
                    ? 120
                    : 180;
            const lf = 58 + (h % 36);
            const tier: CarrierTier = rv.strategy === 'regional' ? 2 : 1;

            out.push({
              uid: key,
              callsign,
              from: leg.from,
              to: leg.to,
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
              carrierTier: tier,
              scheduledTime: formatScheduledTime(h, minuteOfDay),
              isPlayer: false,
              flightIndex: null,
              direction: leg.dir,
              displayStatus: st,
            });
            if (out.length >= 260) break;
          }
          if (out.length >= 260) break;
        }
        if (out.length >= 260) break;
      }
    }

    const q = query.trim().toLowerCase();
    return out
      .filter((r) => {
        if (direction === 'dep' && r.direction !== 'DEP') return false;
        if (direction === 'arr' && r.direction !== 'ARR') return false;
        if (tierFilter !== 'all' && !r.isPlayer && r.carrierTier !== tierFilter) return false;
        if (statusFilter !== 'all' && r.displayStatus !== statusFilter) return false;
        if (q) {
          const hay = `${r.callsign} ${r.from} ${r.to} ${r.typeName} ${r.reg} ${r.carrierIata ?? ''} ${r.carrierName ?? ''} ${r.gate}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isPlayer) - Number(a.isPlayer) || a.scheduledTime.localeCompare(b.scheduledTime));
  }, [fids?.rows, gameState, scope, targetAirport, playerHubs, direction, tierFilter, statusFilter, query]);

  const gateStats = useMemo(() => {
    const contactTotal = targetAp?.contactGates ?? 0;
    const remoteTotal = targetAp?.remoteStands ?? 6;
    const depCount = rows.filter((r) => r.direction === 'DEP').length;
    const arrCount = rows.filter((r) => r.direction === 'ARR').length;
    const carriers = new Set<string>();
    for (const r of rows) {
      if (r.carrierIata) carriers.add(r.carrierIata);
    }
    const usedContact =
      contactTotal > 0 ? Math.min(contactTotal, Math.round(rows.length * 0.65)) : 0;
    const occPct = contactTotal > 0 ? Math.min(100, Math.round((usedContact / contactTotal) * 100)) : 0;
    return {
      contactTotal,
      remoteTotal,
      usedContact,
      occPct,
      depCount,
      arrCount,
      carriersCount: carriers.size,
    };
  }, [rows, targetAp]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 40,
    overscan: 10,
  });

  const rivalByKey = useMemo(() => {
    const byIata = new Map<string, string>();
    const byName = new Map<string, string>();
    for (const rv of gameState?.rivals ?? []) {
      if (rv.iata) byIata.set(rv.iata.toUpperCase(), rv.id);
      if (rv.name) byName.set(rv.name.toLowerCase(), rv.id);
    }
    return { byIata, byName };
  }, [gameState?.rivals]);

  const findRivalIdForRow = (r: DisplayFidsRow): string | null => {
    if (r.isPlayer) return null;
    if (r.carrierName) {
      const byNm = rivalByKey.byName.get(r.carrierName.toLowerCase());
      if (byNm) return byNm;
    }
    if (r.carrierIata) {
      const byIa = rivalByKey.byIata.get(r.carrierIata.toUpperCase());
      if (byIa) return byIa;
    }
    return null;
  };

  const handleRowClick = (r: DisplayFidsRow) => {
    if (r.isPlayer && r.flightIndex !== null) {
      trackFlight(r.callsign, r.flightIndex);
      requestMapFocus({ flightIndex: r.flightIndex });
      onClose();
      return;
    }
    const rivalId = findRivalIdForRow(r);
    if (rivalId) {
      openModal('airlineDossier', { rivalId });
    }
  };

  const hubList = useMemo(() => Array.from(playerHubs), [playerHubs]);

  return (
    <div className="modal-card fids-modal" style={{ maxWidth: 920 }}>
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
          {scope === 'airport' && (
            <span className={`tag mono ${slotLevel === 3 ? 'low' : slotLevel === 2 ? 'amber' : 'green'}`}>
              IATA L{slotLevel}
            </span>
          )}
          <span className="tag mono">{rows.length}</span>
        </h3>
        <button type="button" className="icon-btn" onClick={onClose} title={t('close')} aria-label={t('close')}>
          <X size={15} />
        </button>
      </div>

      {/* Live Gate / Stand & Traffic Header Strip */}
      {scope === 'airport' && (
        <div
          className="mono"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 6,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            borderRadius: 5,
            padding: '6px 10px',
            fontSize: 10.6,
          }}
        >
          <div>
            <span className="muted" style={{ display: 'block', fontSize: 9, textTransform: 'uppercase' }}>
              {t('carriersLbl')}
            </span>
            <b>{gateStats.carriersCount}</b>
          </div>
          <div>
            <span className="muted" style={{ display: 'block', fontSize: 9, textTransform: 'uppercase' }}>
              {lang === 'tr' ? 'KALKIŞ / VARIŞ' : 'DEP / ARR'}
            </span>
            <b>
              {gateStats.depCount} / {gateStats.arrCount}
            </b>
          </div>
          <div>
            <span className="muted" style={{ display: 'block', fontSize: 9, textTransform: 'uppercase' }}>
              {t('gatesLbl')}
            </span>
            <b className={gateStats.occPct >= 90 ? 'neg' : ''}>
              {gateStats.contactTotal === 0
                ? '0'
                : `${gateStats.usedContact}/${gateStats.contactTotal} (${gateStats.occPct}%)`}
            </b>
          </div>
          <div>
            <span className="muted" style={{ display: 'block', fontSize: 9, textTransform: 'uppercase' }}>
              {t('remoteStandsLbl')}
            </span>
            <b>{gateStats.remoteTotal}</b>
          </div>
        </div>
      )}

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

        <div className="row-gap" style={{ flexWrap: 'wrap' }}>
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
              <ArrowUpRight size={12} /> {lang === 'tr' ? 'DEP · Kalkış' : 'DEP'}
            </button>
            <button
              type="button"
              className={direction === 'arr' ? 'active' : ''}
              onClick={() => setDirection('arr')}
            >
              <ArrowDownLeft size={12} /> {lang === 'tr' ? 'ARR · Varış' : 'ARR'}
            </button>
          </div>

          {scope !== 'player' && (
            <div className="seg-switch compact">
              {(['all', 1, 2, 3] as Array<'all' | CarrierTier>).map((tr) => (
                <button
                  key={String(tr)}
                  type="button"
                  className={tierFilter === tr ? 'active' : ''}
                  onClick={() => setTierFilter(tr)}
                >
                  {tr === 'all' ? (lang === 'tr' ? 'TÜMÜ' : 'ALL') : `T${tr}`}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Secondary airport selector + search + status filter */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            scope === 'airport'
              ? 'minmax(78px, 0.55fr) 1.5fr minmax(110px, 0.75fr)'
              : '1.6fr minmax(120px, 0.8fr)',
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
            aria-label={lang === 'tr' ? 'Havalimanı IATA kodu' : 'Airport IATA code'}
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
            placeholder={
              lang === 'tr'
                ? 'Uçuş, havayolu, kapı veya uçak ara...'
                : 'Filter flight, carrier, gate, aircraft...'
            }
            style={{ paddingLeft: 26 }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | DisplayStatus)}
          aria-label={lang === 'tr' ? 'Durum filtresi' : 'Status filter'}
        >
          <option value="all">{lang === 'tr' ? 'Tüm Durumlar' : 'All Statuses'}</option>
          <option value="BOARDING">{lang === 'tr' ? 'BİNİŞ (BOARDING)' : 'BOARDING'}</option>
          <option value="AIRBORNE">{lang === 'tr' ? 'HAVADA (AIRBORNE)' : 'AIRBORNE'}</option>
          <option value="TURNAROUND">{lang === 'tr' ? 'HAZIRLIK (TURNAROUND)' : 'TURNAROUND'}</option>
          <option value="DELAYED">{lang === 'tr' ? 'GECİKMELİ (DELAYED)' : 'DELAYED'}</option>
        </select>
      </div>

      {/* Split-flap / digital departure & arrival board */}
      <div
        className="wk-table-wrap fids-wrap"
        style={{
          maxHeight: 400,
          overflowX: 'auto',
          overflowY: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-deep)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div style={{ minWidth: 740, display: 'flex', flexDirection: 'column' }}>
          <div
            className="mono"
            style={{
              display: 'grid',
              gridTemplateColumns: '48px 54px 128px 116px 1.2fr 58px 94px 104px',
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
            <span>{lang === 'tr' ? 'SAAT' : 'TIME'}</span>
            <span>{lang === 'tr' ? 'YÖN' : 'DIR'}</span>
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
                  const canOpenDossier = !r.isPlayer && Boolean(findRivalIdForRow(r));
                  const isClickable = canTrack || canOpenDossier;
                  const statusLbl =
                    lang === 'tr'
                      ? r.displayStatus === 'BOARDING'
                        ? 'BİNİŞ'
                        : r.displayStatus === 'AIRBORNE'
                          ? 'HAVADA'
                          : r.displayStatus === 'TURNAROUND'
                            ? 'HAZIRLIK'
                            : 'GECİKME'
                      : r.displayStatus;
                  return (
                    <div
                      key={r.uid}
                      onClick={() => handleRowClick(r)}
                      title={
                        canOpenDossier
                          ? lang === 'tr'
                            ? `${r.carrierName || r.carrierIata} dosyasını aç`
                            : `Open ${r.carrierName || r.carrierIata} dossier`
                          : undefined
                      }
                      className={`fids-row${isClickable ? ' live' : ''}`}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: `${vi.size}px`,
                        transform: `translateY(${vi.start}px)`,
                        display: 'grid',
                        gridTemplateColumns: '48px 54px 128px 116px 1.2fr 58px 94px 104px',
                        gap: 6,
                        alignItems: 'center',
                        padding: '0 10px',
                        borderBottom: '1px solid var(--border)',
                        background: r.isPlayer
                          ? 'var(--accent-soft)'
                          : vi.index % 2 === 0
                            ? 'var(--bg-card)'
                            : 'var(--bg-panel)',
                        fontSize: 11,
                        cursor: isClickable ? 'pointer' : 'default',
                      }}
                    >
                      <span className="mono muted" style={{ fontWeight: 700, fontSize: 10.5 }}>
                        {r.scheduledTime}
                      </span>

                      <span
                        className={`tag mono ${r.direction === 'DEP' ? 'blue' : 'amber'}`}
                        style={{ textAlign: 'center', fontSize: 9 }}
                      >
                        {r.direction}
                      </span>

                      <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                        <span
                          title={r.carrierName || r.carrierIata}
                          style={{
                            display: 'inline-block',
                            width: 9,
                            height: 9,
                            borderRadius: 2,
                            background: r.carrierColor,
                            flexShrink: 0,
                          }}
                        />
                        <b style={{ letterSpacing: '0.35px', whiteSpace: 'nowrap' }}>{r.callsign}</b>
                        {!r.isPlayer && (
                          <span className="tag mono" style={{ fontSize: 8.2, padding: '0 3px' }}>
                            {tierBadgeLabel(r.carrierTier)}
                          </span>
                        )}
                      </div>

                      <span className="mono" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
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
                          padding: '1px 4px',
                          background: 'var(--bg-subtle)',
                          border: '1px solid var(--border)',
                          borderRadius: 3,
                          textAlign: 'center',
                        }}
                      >
                        {r.gate}
                      </span>

                      <span className="mono small" style={{ whiteSpace: 'nowrap' }}>
                        {r.isFreighter
                          ? `${r.cargoOnboardTon}/${r.cargoTon}t`
                          : `${r.paxOnboard}/${r.seatsTotal}`}{' '}
                        <span className="muted">({r.lf}%)</span>
                      </span>

                      <span style={{ textAlign: 'right' }}>
                        <span
                          className={`tag mono ${statusBadgeClass(r.displayStatus)}`}
                          style={{ letterSpacing: '0.4px', fontWeight: 800, fontSize: 9 }}
                        >
                          {statusLbl}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="modal-foot" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="muted small">
          {lang === 'tr'
            ? 'Kendi uçuşlarınıza tıklayarak haritada takip edin; rakip satırlara tıklayarak havayolu dosyasını açın.'
            : 'Click player flights to track on map; click rival carrier rows to open Airline Dossier.'}
        </span>
        <button type="button" className="btn primary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </div>
  );
}

export default AirportFidsModal;
