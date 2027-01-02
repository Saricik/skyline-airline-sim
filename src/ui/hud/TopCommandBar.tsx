/**
 * Decongested Top Command Bar HUD.
 * - Brand badge rendering the player's chosen vector AirlineLogo
 * - 5 clickable KPI pills deep-linking to Finance, Fleet, Routes, Ops, Finance
 * - Isolated `<ClockText />` subscriber so only the date string re-renders on `CLOCK_TICK`
 * - Speed controls (Pause, 1x, 3x, 10x, 30x) + Skip Weeks shortcut
 * - Global Command Search trigger (`Ctrl+K` / `/`)
 * - Quick link to Ops -> Kriz Yönetimi (background crisis playbook)
 * - Save / Settings popover menu (Dünya Olayları opens news cleanly)
 * - Collapses cleanly to 2 KPIs + clock on mobile viewports (`<= 768px`)
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  FastForward,
  FolderOpen,
  Globe,
  Moon,
  Pause,
  Play,
  PlusCircle,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Volume2,
  VolumeX,
  Tv,
} from 'lucide-react';
import { AirlineLogo } from '../../art/airlineLogos';
import { useClock, useSimStore, useT } from '../../store/useSimStore';
import {
  getAmbienceVolume,
  getSfxVolume,
  isAmbienceEnabled,
  setAmbienceEnabled,
  setAmbienceVolume,
  setSfxVolume,
} from '../../audio/soundEngine';
import { fmtCompactMoney, getMonths, type Lang } from '../../i18n/i18n';
import type { ClockTickPayload, SimSpeed } from '../../worker/protocol';

const SPEEDS: readonly SimSpeed[] = [1, 3, 10, 30];

/** Local safe date formatter (guards against incomplete upstream fmtDate). */
function formatHudClock(clock: ClockTickPayload, lang: Lang): string {
  const months = getMonths(lang);
  const m = months[((clock.month || 1) - 1 + 12) % 12] ?? 'Jan';
  const hh = String(Math.floor((clock.minuteOfDay || 0) / 60)).padStart(2, '0');
  const mm = String(Math.floor((clock.minuteOfDay || 0) % 60)).padStart(2, '0');
  const day = clock.dayOfMonth || 1;
  const year = clock.year || 2026;
  return `${String(day).padStart(2, '0')} ${m} ${year} · ${hh}:${mm}`;
}

/**
 * Isolated clock text node — the ONLY component subscribing to high-frequency `CLOCK_TICK`.
 */
export const ClockText: React.FC = React.memo(() => {
  const clock = useClock();
  const lang = useSimStore((s) => s.lang);
  return (
    <span className="clock-date mono" id="hud-clock-text" title={`Day ${clock.day} · W${clock.week}`}>
      {formatHudClock(clock, lang)}
    </span>
  );
});
ClockText.displayName = 'ClockText';

/** Minimal memoized speed control cluster (never re-renders on `minuteOfDay` ticks). */
const SpeedControls: React.FC = React.memo(() => {
  const paused = useSimStore((s) => s.clock.paused);
  const speed = useSimStore((s) => s.clock.speed);
  const setSpeed = useSimStore((s) => s.setSpeed);
  const togglePause = useSimStore((s) => s.togglePause);
  const openModal = useSimStore((s) => s.openModal);
  const t = useT();

  return (
    <div className="clock-box">
      <ClockText />
      <div className="speed-group" role="group" aria-label={t('pauseBtn')}>
        <button
          type="button"
          className={`spd-btn${paused ? ' active warn' : ''}`}
          onClick={() => togglePause()}
          title={`${t('pauseBtn')} (Space)`}
          aria-label={t('pauseBtn')}
          aria-pressed={paused}
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
        </button>
        {SPEEDS.map((sp) => (
          <button
            key={sp}
            type="button"
            className={`spd-btn${!paused && speed === sp ? ' active' : ''}`}
            onClick={() => setSpeed(sp)}
            title={`${sp}x`}
            aria-pressed={!paused && speed === sp}
          >
            {sp}x
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn xs primary"
        onClick={() => openModal('skipWeeks')}
        title={t('skipWeeksBtn')}
        aria-label={t('skipWeeksBtn')}
      >
        <FastForward size={12} />
        <span className="hide-sm">{t('skipWeeksBtn')}</span>
      </button>
    </div>
  );
});
SpeedControls.displayName = 'SpeedControls';

export const TopCommandBar: React.FC = () => {
  const airlineName = useSimStore((s) => s.gameState?.airline.name ?? 'SkyLine Airways');
  const iata = useSimStore((s) => s.gameState?.airline.iata ?? 'SL');
  const hubCode = useSimStore((s) => s.gameState?.airline.hubCode ?? 'LHR');
  const logoId = useSimStore((s) => s.gameState?.airline.logoId);
  const primaryColor = useSimStore((s) => s.gameState?.airline.livery.primary ?? '#1d4f91');
  const secondaryColor = useSimStore((s) => s.gameState?.airline.livery.secondary ?? '#f59e0b');
  const cash = useSimStore((s) => s.gameState?.airline.cash ?? 0);
  const netProfit = useSimStore((s) => s.gameState?.lastPL?.netProfit ?? 0);
  const fleetCount = useSimStore((s) => s.gameState?.fleet.length ?? 0);
  const routeCount = useSimStore((s) => s.gameState?.routes.length ?? 0);
  const otpPct = useSimStore((s) => s.gameState?.airline.otpPct ?? 92);
  const rating = useSimStore((s) => s.gameState?.airline.rating ?? 3.5);
  const fuelPrice = useSimStore((s) => s.gameState?.fuelPrice ?? 0.88);
  const activeEventsCount = useSimStore((s) => s.gameState?.activeEvents.length ?? 0);
  const savePhase = useSimStore((s) => s.saveStatus?.phase ?? 'idle');

  const activeTab = useSimStore((s) => s.activeTab);
  const setActiveTab = useSimStore((s) => s.setActiveTab);
  const openModal = useSimStore((s) => s.openModal);
  const setCommandPaletteOpen = useSimStore((s) => s.setCommandPaletteOpen);
  const lang = useSimStore((s) => s.lang);
  const theme = useSimStore((s) => s.theme);
  const muted = useSimStore((s) => s.muted);
  const setLang = useSimStore((s) => s.setLang);
  const setTheme = useSimStore((s) => s.setTheme);
  const toggleMute = useSimStore((s) => s.toggleMute);
  const listSlots = useSimStore((s) => s.listSlots);
  const t = useT();

  const [menuOpen, setMenuOpen] = useState(false);
  const [sfxVol, setSfxVolState] = useState<number>(() => getSfxVolume());
  const [ambEnabled, setAmbEnabledState] = useState<boolean>(() => isAmbienceEnabled());
  const [ambVol, setAmbVolState] = useState<number>(() => getAmbienceVolume());
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  const netCls = netProfit > 0 ? 'pos' : netProfit < 0 ? 'neg' : 'muted';
  const kpiBtnStyle: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    color: 'inherit',
  };

  return (
    <header className="top-hud" role="banner">
      <div className="hud-left">
        <button
          type="button"
          className="brand-badge"
          style={{
            background: 'transparent',
            borderTop: 'none',
            borderBottom: 'none',
            borderLeft: 'none',
            cursor: 'pointer',
            textAlign: 'left',
          }}
          onClick={() => setActiveTab('brand')}
          title={t('navBrand')}
        >
          <span
            className="brand-dot"
            style={{
              background: 'var(--bg-subtle)',
              border: `1.5px solid ${primaryColor}`,
              display: 'grid',
              placeItems: 'center',
              width: 30,
              height: 30,
              borderRadius: 7,
              flexShrink: 0,
            }}
          >
            <AirlineLogo logoId={logoId} primary={primaryColor} secondary={secondaryColor} size={22} />
          </span>
          <div className="brand-text">
            <span className="brand-name">{airlineName}</span>
            <span className="brand-hub mono">
              {iata} · {hubCode} · ★ {rating.toFixed(1)}
            </span>
          </div>
        </button>

        {/* 1. Cash KPI -> Finance */}
        <button
          type="button"
          className={`hud-stat kpi-cash${activeTab === 'finance' ? ' active-kpi' : ''}`}
          style={kpiBtnStyle}
          onClick={() => setActiveTab('finance')}
          title={`${t('cash')} · ${t('dailyNet')}: ${netProfit > 0 ? '+' : ''}${fmtCompactMoney(netProfit)}`}
        >
          <span className="lbl">{t('cash')}</span>
          <span className="val mono">
            {fmtCompactMoney(cash)}{' '}
            <small className={`${netCls} hide-sm`} style={{ fontSize: 9.5, fontWeight: 600 }}>
              {netProfit > 0 ? '+' : ''}
              {fmtCompactMoney(netProfit)}
            </small>
          </span>
        </button>

        {/* 2. Fleet KPI -> Fleet (hidden on narrow mobile to keep 2 KPIs + clock) */}
        <button
          type="button"
          className="hud-stat hide-sm"
          style={kpiBtnStyle}
          onClick={() => setActiveTab('fleet')}
          title={t('navFleet')}
        >
          <span className="lbl">{t('fleet')}</span>
          <span className="val mono">{fleetCount}</span>
        </button>

        {/* 3. Routes KPI -> Routes (visible on mobile as 2nd KPI) */}
        <button
          type="button"
          className="hud-stat"
          style={kpiBtnStyle}
          onClick={() => setActiveTab('routes')}
          title={t('navRoutes')}
        >
          <span className="lbl">{t('routes')}</span>
          <span className="val mono">{routeCount}</span>
        </button>

        {/* 4. OTP / Rating KPI -> Ops */}
        <button
          type="button"
          className="hud-stat hide-md"
          style={kpiBtnStyle}
          onClick={() => setActiveTab('ops')}
          title={`${t('otp')} · ${t('rating')}`}
        >
          <span className="lbl">{t('otp')}</span>
          <span className="val mono">
            {otpPct}% · ★{rating.toFixed(1)}
          </span>
        </button>

        {/* 5. Fuel KPI -> Finance */}
        <button
          type="button"
          className="hud-stat hide-md"
          style={kpiBtnStyle}
          onClick={() => setActiveTab('finance')}
          title={t('fuel')}
        >
          <span className="lbl">{t('fuel')}</span>
          <span className="val mono fuel">${fuelPrice.toFixed(2)}</span>
        </button>
      </div>

      <div className="hud-right">
        <SpeedControls />

        <div className="util-group">
          {/* Global Search / Command Palette trigger */}
          <button
            type="button"
            className="btn xs ghost"
            onClick={() => setCommandPaletteOpen(true)}
            title={lang === 'tr' ? 'Komut Ara (Ctrl+K / /)' : 'Search & Commands (Ctrl+K / /)'}
            aria-label="Search commands"
          >
            <Search size={12} />
            <span className="hide-md mono" style={{ fontSize: 10 }}>
              Ctrl+K
            </span>
          </button>

          {/* Ops -> Crisis Management Playbook quick link */}
          <button
            type="button"
            className="icon-btn"
            onClick={() => setActiveTab('ops')}
            title={lang === 'tr' ? 'Ops → Kriz Yönetimi' : 'Ops → Crisis Playbook'}
            aria-label={lang === 'tr' ? 'Kriz Yönetimi' : 'Crisis Playbook'}
          >
            <ShieldAlert size={13} />
          </button>

          {/* Save / Settings menu */}
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-btn badge-host"
              onClick={() => setMenuOpen((o) => !o)}
              title={lang === 'tr' ? 'Kayıt ve Ayarlar' : 'Save & Settings'}
              aria-label="Save and settings menu"
              aria-expanded={menuOpen}
            >
              <Settings size={14} />
              {savePhase === 'error' ? (
                <span className="notif-dot">!</span>
              ) : activeEventsCount > 0 ? (
                <span className="notif-dot" style={{ background: 'var(--accent)' }}>
                  {activeEventsCount}
                </span>
              ) : null}
            </button>

            {menuOpen && (
              <div
                className="alerts-popover hud-menu-pop"
                role="menu"
                style={{
                  top: 'calc(100% + 6px)',
                  right: 0,
                  width: 236,
                  zIndex: 65,
                  maxHeight: 'calc(100dvh - 84px)',
                  overflowY: 'auto',
                }}
              >
                <div className="pop-head">
                  <b>{lang === 'tr' ? 'Menü & Ayarlar' : 'Menu & Settings'}</b>
                  <span className="tag mono">{savePhase === 'saving' ? '...' : 'IDB'}</span>
                </div>

                <div className="seg-switch full">
                  <button
                    type="button"
                    className={theme === 'light' ? 'active' : ''}
                    onClick={() => setTheme('light')}
                  >
                    <Sun size={12} /> {t('themeLight')}
                  </button>
                  <button
                    type="button"
                    className={theme === 'dark' ? 'active' : ''}
                    onClick={() => setTheme('dark')}
                  >
                    <Moon size={12} /> {t('themeDark')}
                  </button>
                </div>

                <div className="seg-switch full">
                  <button
                    type="button"
                    className={lang === 'tr' ? 'active' : ''}
                    onClick={() => setLang('tr')}
                  >
                    <Globe size={12} /> TR
                  </button>
                  <button
                    type="button"
                    className={lang === 'en' ? 'active' : ''}
                    onClick={() => setLang('en')}
                  >
                    <Globe size={12} /> EN
                  </button>
                </div>

                <button
                  type="button"
                  className="btn full ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    listSlots();
                    openModal('saves');
                    setMenuOpen(false);
                  }}
                >
                  <FolderOpen size={13} /> {lang === 'tr' ? 'Kayıt Yöneticisi' : 'Save Manager'}
                </button>

                <button
                  type="button"
                  className="btn full ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    openModal('fids');
                    setMenuOpen(false);
                  }}
                >
                  <Tv size={13} /> {t('fidsBtn')} (F)
                </button>

                <button
                  type="button"
                  className="btn full ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    openModal('skipWeeks');
                    setMenuOpen(false);
                  }}
                >
                  <FastForward size={13} /> {t('skipWeeksBtn')}
                </button>

                <button
                  type="button"
                  className="btn full ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    toggleMute();
                  }}
                >
                  {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  {muted ? t('soundOff') : t('soundOn')}
                </button>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '6px 8px',
                    background: 'var(--bg-subtle)',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    fontSize: 10.6,
                  }}
                >
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{lang === 'tr' ? 'Efekt (SFX)' : 'SFX Volume'}</span>
                      <b className="mono">{Math.round(sfxVol * 100)}%</b>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(sfxVol * 100)}
                      onChange={(e) => {
                        const v = Number(e.target.value) / 100;
                        setSfxVolState(setSfxVolume(v));
                      }}
                    />
                  </label>

                  <label className="toggle-row" style={{ fontSize: 10.6 }}>
                    <input
                      type="checkbox"
                      checked={ambEnabled}
                      onChange={(e) => {
                        setAmbEnabledState(setAmbienceEnabled(e.target.checked));
                      }}
                    />
                    <span>{lang === 'tr' ? 'Terminal / Kokpit Ambiyansı' : 'Terminal / Cockpit Ambience'}</span>
                  </label>

                  {ambEnabled && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{lang === 'tr' ? 'Ambiyans' : 'Ambience'}</span>
                        <b className="mono">{Math.round(ambVol * 100)}%</b>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(ambVol * 100)}
                        onChange={(e) => {
                          const v = Number(e.target.value) / 100;
                          setAmbVolState(setAmbienceVolume(v));
                        }}
                      />
                    </label>
                  )}
                </div>

                <button
                  type="button"
                  className="btn full ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    openModal('news');
                    setMenuOpen(false);
                  }}
                >
                  <Bell size={13} /> {lang === 'tr' ? 'Dünya Olayları' : 'World Events'} (
                  {activeEventsCount})
                </button>

                <button
                  type="button"
                  className="btn full danger-ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setMenuOpen(false);
                    openModal('wizard');
                  }}
                >
                  <PlusCircle size={13} /> {t('newGame')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
