/**
 * Startup Career Wizard — Global Multi-Model Overhaul:
 * - Neutral global defaults ("SkyLine Airways" / "SL" / "LHR") + Random Global starter
 * - 4 Airline Business Model cards (Full-Service, ULCC, Regional, Cargo) with real perks
 * - 20 free vector Airline Emblems (AIRLINE_LOGOS) tinted dynamically in primary & secondary colors
 * - Balanced multi-continent featured hubs + smart search across 5,233 airports (STOL >= 550m)
 * - Strict letters-only [A-Z] IATA validation
 * - Historical Starting Era selector (1970 | 1995 | 2010 | 2026) & Open Skies Sandbox toggle
 * - Resume Saved Career & Save Manager shortcuts
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Dices,
  FolderOpen,
  Globe2,
  Moon,
  Package,
  Plane,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { AIRCRAFT_MAP } from '../../data/aircraft';
import { AIRPORTS, AIRPORT_MAP, BRAND_COLORS, GAME_CONSTANTS } from '../../data/worldData';
import { searchAirportsSmart } from '../../data/search';
import { AIRLINE_LOGOS, AirlineLogo, DEFAULT_LOGO_ID } from '../../art/airlineLogos';
import {
  BUSINESS_MODEL_SPECS,
  type AirlineBusinessModel,
} from '../../sim/types';
import { useSimStore, useT } from '../../store/useSimStore';
import type { Difficulty } from '../../worker/protocol';

const ERA_OPTIONS: ReadonlyArray<{ year: number; en: string; tr: string }> = [
  { year: 1970, en: '1970 Classic', tr: '1970 Klasik' },
  { year: 1995, en: '1995 Hub Boom', tr: '1995 Hub Çağı' },
  { year: 2010, en: '2010 ULCC Wave', tr: '2010 ULCC' },
  { year: 2026, en: '2026 Modern', tr: '2026 Modern' },
];

const GLOBAL_FEATURED_HUBS: readonly string[] = [
  'LHR',
  'JFK',
  'FRA',
  'DXB',
  'SIN',
  'HND',
  'IST',
  'SYD',
  'GRU',
  'JNB',
];

const SECONDARY_COLORS: readonly string[] = [
  '#e2e8f0',
  '#f59e0b',
  '#38bdf8',
  '#34d399',
  '#fb7185',
  '#c084fc',
  '#1e293b',
  '#fbbf24',
];

const BUSINESS_MODEL_ORDER: readonly AirlineBusinessModel[] = [
  'full_service',
  'ulcc',
  'regional',
  'cargo',
];

interface RandomStarterPreset {
  name: string;
  iata: string;
  hubCode: string;
  logoId: string;
  primary: string;
  secondary: string;
  model: AirlineBusinessModel;
}

const RANDOM_GLOBAL_PRESETS: readonly RandomStarterPreset[] = [
  { name: 'Meridian Airways', iata: 'MA', hubCode: 'LHR', logoId: 'compass', primary: '#1d4f91', secondary: '#f59e0b', model: 'full_service' },
  { name: 'Atlantic Horizon', iata: 'AH', hubCode: 'JFK', logoId: 'horizon', primary: '#0f766e', secondary: '#38bdf8', model: 'full_service' },
  { name: 'Straits Aero', iata: 'SA', hubCode: 'SIN', logoId: 'globe_arc', primary: '#1c7c54', secondary: '#fbbf24', model: 'full_service' },
  { name: 'RhineExpress', iata: 'RX', hubCode: 'FRA', logoId: 'turbine', primary: '#4b5563', secondary: '#38bdf8', model: 'cargo' },
  { name: 'Desert Falcon', iata: 'DF', hubCode: 'DXB', logoId: 'falcon', primary: '#b4690e', secondary: '#e2e8f0', model: 'full_service' },
  { name: 'Pacific Swift', iata: 'PS', hubCode: 'HND', logoId: 'origami_swift', primary: '#b83232', secondary: '#e2e8f0', model: 'ulcc' },
  { name: 'Bosphorus Wings', iata: 'BW', hubCode: 'IST', logoId: 'crescent_aero', primary: '#9f1239', secondary: '#fbbf24', model: 'full_service' },
  { name: 'Southern Cross Air', iata: 'SC', hubCode: 'SYD', logoId: 'southern_cross', primary: '#1d4f91', secondary: '#34d399', model: 'regional' },
  { name: 'Cruzeiro Skies', iata: 'CS', hubCode: 'GRU', logoId: 'phoenix', primary: '#1c7c54', secondary: '#f59e0b', model: 'ulcc' },
  { name: 'Highveld Connect', iata: 'HC', hubCode: 'JNB', logoId: 'alpine_peak', primary: '#6d28d9', secondary: '#fbbf24', model: 'regional' },
];

function getBusinessModelIcon(model: AirlineBusinessModel) {
  switch (model) {
    case 'full_service':
      return <Sparkles size={14} />;
    case 'ulcc':
      return <Zap size={14} />;
    case 'regional':
      return <Plane size={14} />;
    case 'cargo':
      return <Package size={14} />;
  }
}

function getStarterAircraftForModel(model: AirlineBusinessModel, runwayM: number): string {
  const spec = BUSINESS_MODEL_SPECS[model];
  const baseId = spec.starterAircraftId;
  const baseAc = AIRCRAFT_MAP[baseId];
  if (baseAc && baseAc.minRunwayM <= runwayM) return baseId;
  if (spec.shortRunwayStarterId) {
    const shortAc = AIRCRAFT_MAP[spec.shortRunwayStarterId];
    if (shortAc && shortAc.minRunwayM <= runwayM) return spec.shortRunwayStarterId;
  }
  const wantFreighter = model === 'cargo';
  const candidates = Object.values(AIRCRAFT_MAP).filter(
    (a) => Boolean(a.isFreighter) === wantFreighter && a.minRunwayM <= runwayM,
  );
  if (candidates.length > 0) {
    candidates.sort((a, b) => (wantFreighter ? (b.maxPayloadKg || 0) - (a.maxPayloadKg || 0) : b.maxSeats - a.maxSeats));
    return candidates[0].id;
  }
  const fallback = Object.values(AIRCRAFT_MAP).filter((a) => !a.isFreighter && a.minRunwayM <= runwayM);
  fallback.sort((a, b) => b.maxSeats - a.maxSeats);
  return fallback[0]?.id ?? 'dhc6';
}

export const StartupWizard: React.FC = () => {
  const hasAutosave = useSimStore((s) => s.hasAutosave);
  const slots = useSimStore((s) => s.slots);
  const gameState = useSimStore((s) => s.gameState);
  const lang = useSimStore((s) => s.lang);
  const theme = useSimStore((s) => s.theme);
  const setLang = useSimStore((s) => s.setLang);
  const setTheme = useSimStore((s) => s.setTheme);
  const newGame = useSimStore((s) => s.newGame);
  const loadSlot = useSimStore((s) => s.loadSlot);
  const openModal = useSimStore((s) => s.openModal);
  const closeModal = useSimStore((s) => s.closeModal);
  const listSlots = useSimStore((s) => s.listSlots);
  const t = useT();
  const isTr = lang === 'tr';

  const [name, setName] = useState('SkyLine Airways');
  const [iata, setIata] = useState('SL');
  const [color, setColor] = useState<string>(BRAND_COLORS[0] ?? '#1d4f91');
  const [secondaryColor, setSecondaryColor] = useState<string>(SECONDARY_COLORS[1] ?? '#f59e0b');
  const [logoId, setLogoId] = useState<string>(DEFAULT_LOGO_ID);
  const [businessModel, setBusinessModel] = useState<AirlineBusinessModel>('full_service');
  const [hubCode, setHubCode] = useState('LHR');
  const [hubQuery, setHubQuery] = useState(() => {
    const ap = AIRPORT_MAP['LHR'];
    return ap ? `LHR — ${ap.city}` : 'LHR';
  });
  const [hubDropdownOpen, setHubDropdownOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [startYear, setStartYear] = useState<number>(2026);
  const [openSkies, setOpenSkies] = useState<boolean>(true);
  const [lastRandIdx, setLastRandIdx] = useState<number>(-1);

  const iataClean = iata.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
  const iataValid = iataClean.length >= 2 && iataClean.length <= 3;

  const hasSavedCareer = hasAutosave || slots.length > 0;
  const selectedAp = AIRPORT_MAP[hubCode];
  const runwayM = selectedAp?.runwayM ?? 0;
  const runwayTooShort = runwayM < GAME_CONSTANTS.MIN_RUNWAY_M;

  const starterAdaptMsg = useMemo(() => {
    if (!selectedAp || runwayTooShort) return null;
    const baseId = BUSINESS_MODEL_SPECS[businessModel].starterAircraftId;
    const baseAc = AIRCRAFT_MAP[baseId];
    if (baseAc && baseAc.minRunwayM > runwayM) {
      const adaptedId = getStarterAircraftForModel(businessModel, runwayM);
      const adaptedName = AIRCRAFT_MAP[adaptedId]?.name ?? adaptedId;
      return t('hubRunwayWarn', { rw: runwayM, ac: adaptedName });
    }
    return null;
  }, [selectedAp, runwayTooShort, businessModel, runwayM, t]);

  const hubResults = useMemo(() => {
    if (!hubDropdownOpen) return [];
    const trimmed = hubQuery.trim();
    const defaultLabel = selectedAp ? `${hubCode} — ${selectedAp.city}` : hubCode;
    const effectiveQuery = trimmed === defaultLabel ? '' : trimmed;
    return searchAirportsSmart(AIRPORTS, effectiveQuery, 20);
  }, [hubQuery, hubDropdownOpen, hubCode, selectedAp]);

  const pickHub = (code: string) => {
    const ap = AIRPORT_MAP[code];
    setHubCode(code);
    setHubQuery(ap ? `${code} — ${ap.city}` : code);
    setHubDropdownOpen(false);
  };

  const handleRandomGlobal = () => {
    let idx = Math.floor(Math.random() * RANDOM_GLOBAL_PRESETS.length);
    if (idx === lastRandIdx) {
      idx = (idx + 1) % RANDOM_GLOBAL_PRESETS.length;
    }
    setLastRandIdx(idx);
    const preset = RANDOM_GLOBAL_PRESETS[idx];
    const ap = AIRPORT_MAP[preset.hubCode];
    setName(preset.name);
    setIata(preset.iata);
    setColor(preset.primary);
    setSecondaryColor(preset.secondary);
    setLogoId(preset.logoId);
    setBusinessModel(preset.model);
    if (ap) {
      setHubCode(ap.code);
      setHubQuery(`${ap.code} — ${ap.city}`);
      setHubDropdownOpen(false);
    }
  };

  const handleStart = () => {
    if (runwayTooShort || !iataValid) return;
    newGame(
      {
        name: name.trim() || 'SkyLine Airways',
        iata: iataClean,
        color,
        hubCode,
        difficulty,
        startYear,
        startEra: String(startYear) as '1970' | '1995' | '2010' | '2026',
        openSkiesSandbox: openSkies,
        aiCount: 454,
        businessModel,
        logoId,
      },
      'autosave',
    );
  };

  const handleResume = () => {
    const targetSlot =
      slots.find((s) => s.slotId === 'autosave')?.slotId ??
      slots[0]?.slotId ??
      'autosave';
    loadSlot(targetSlot);
  };

  const selectedLogo = AIRLINE_LOGOS.find((l) => l.id === logoId) ?? AIRLINE_LOGOS[0];

  return (
    <div
      className="wizard-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wiz-title"
      style={{
        width: 'min(95vw, 720px)',
        maxHeight: '92dvh',
        overflowY: 'auto',
      }}
    >
      <div className="wizard-top-switches" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 8px 3px 4px',
              borderRadius: 8,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: '0.02em',
            }}
          >
            <img
              src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
              alt="SkyLine"
              width={20}
              height={20}
              style={{ borderRadius: 5, display: 'block' }}
            />
            <span>SkyLine</span>
          </div>
          <button
            type="button"
            className="btn xs ghost"
            onClick={handleRandomGlobal}
            title={isTr ? 'Rastgele uluslararası havayolu oluştur' : 'Generate random global starter airline'}
          >
            <Dices size={13} />
            {isTr ? 'Rastgele Global' : 'Random Global'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <div className="seg-switch">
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
          <div className="seg-switch">
            <button
              type="button"
              className={lang === 'tr' ? 'active' : ''}
              onClick={() => setLang('tr')}
            >
              TR
            </button>
            <button
              type="button"
              className={lang === 'en' ? 'active' : ''}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      {/* Live Header Preview with Chosen Logo & Brand Colors */}
      <div className="wizard-head" style={{ alignItems: 'center' }}>
        <div
          className="wizard-logo"
          style={{
            width: 48,
            height: 48,
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            border: `2px solid ${color}`,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <AirlineLogo logoId={logoId} primary={color} secondary={secondaryColor} size={32} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <h1 id="wiz-title" style={{ margin: 0 }}>{name.trim() || 'SkyLine Airways'}</h1>
            <span
              className="tag mono"
              style={{ background: color, color: '#fff', fontWeight: 700, border: 'none' }}
            >
              {iataClean || 'SL'}
            </span>
            <span className="tag mono">{hubCode}</span>
            <span className="tag">
              {isTr
                ? BUSINESS_MODEL_SPECS[businessModel].shortLabelTr
                : BUSINESS_MODEL_SPECS[businessModel].shortLabelEn}
            </span>
          </div>
          <p style={{ marginTop: 2 }}>{t('wizardDesc')}</p>
        </div>
      </div>

      {/* Airline Name & IATA */}
      <div className="wizard-grid">
        <label className="field">
          <span>{t('airlineName')}</span>
          <input
            type="text"
            maxLength={28}
            placeholder="SkyLine Airways"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{t('airlineIata')}</span>
          <input
            type="text"
            maxLength={3}
            value={iata}
            onChange={(e) =>
              setIata(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))
            }
            placeholder="SL"
            style={{ textTransform: 'uppercase' }}
            aria-invalid={!iataValid}
          />
          <small
            className={iataValid ? 'muted' : 'neg'}
            style={{ fontSize: 10.2, marginTop: 2 }}
          >
            {isTr ? 'Sadece harf, 2–3 karakter' : 'Letters only, 2–3 chars'}
          </small>
        </label>
      </div>

      {/* Business Model Selector (4 rich visual cards) */}
      <div className="field">
        <span>{isTr ? 'İş Modeli & Strateji' : 'Airline Business Model & Strategy'}</span>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
            marginTop: 2,
          }}
        >
          {BUSINESS_MODEL_ORDER.map((bmId) => {
            const spec = BUSINESS_MODEL_SPECS[bmId];
            const active = businessModel === bmId;
            const starterId = getStarterAircraftForModel(bmId, Math.max(runwayM, 2000));
            const starterAc = AIRCRAFT_MAP[starterId];
            const caskDelta = Math.round((spec.caskMult - 1) * 100);
            const turnDelta = Math.round((spec.turnaroundMult - 1) * 100);
            const premDelta = Math.round((spec.premDemandMult - 1) * 100);
            const cargoDelta = Math.round((spec.cargoYieldMult - 1) * 100);

            return (
              <button
                key={bmId}
                type="button"
                onClick={() => setBusinessModel(bmId)}
                style={{
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: 6,
                  border: active ? `2px solid ${color}` : '1px solid var(--border)',
                  background: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                  transition: 'border-color 0.12s, background 0.12s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: 11.4 }}>
                    <span style={{ color: active ? color : 'var(--accent)' }}>
                      {getBusinessModelIcon(bmId)}
                    </span>
                    {isTr ? spec.labelTr : spec.labelEn}
                  </span>
                </div>
                <div className="sub" style={{ fontSize: 10.1, lineHeight: 1.3 }}>
                  {isTr ? spec.descTr : spec.descEn}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 'auto' }}>
                  <span className="tag mono" style={{ fontSize: 9.2 }}>
                    ✈ {starterAc?.name ?? spec.starterAircraftId}
                    {spec.starterEcoSeats ? ` (${spec.starterEcoSeats}Y)` : ''}
                  </span>
                  <span
                    className={`tag mono ${caskDelta <= 0 ? 'green' : 'amber'}`}
                    style={{ fontSize: 9.2 }}
                  >
                    CASK {caskDelta >= 0 ? '+' : ''}{caskDelta}%
                  </span>
                  {bmId === 'cargo' ? (
                    <span className="tag green mono" style={{ fontSize: 9.2 }}>
                      Cargo {cargoDelta >= 0 ? '+' : ''}{cargoDelta}%
                    </span>
                  ) : bmId === 'regional' ? (
                    <span className="tag green mono" style={{ fontSize: 9.2 }}>
                      PSO +{Math.round((spec.psoBonusMult - 1) * 100)}%
                    </span>
                  ) : (
                    <span
                      className={`tag mono ${premDelta >= 0 ? 'green' : ''}`}
                      style={{ fontSize: 9.2 }}
                    >
                      Yield {premDelta >= 0 ? '+' : ''}{premDelta}%
                    </span>
                  )}
                  <span className="tag mono" style={{ fontSize: 9.2 }}>
                    Turn {turnDelta >= 0 ? '+' : ''}{turnDelta}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brand Primary & Secondary Colors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
        <div className="field">
          <span>{t('brandColor')}</span>
          <div className="color-row">
            {BRAND_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-dot${color === c ? ' active' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={t('colorSwatchLbl', { c })}
                title={c}
              />
            ))}
          </div>
        </div>
        <div className="field">
          <span>{isTr ? 'İkincil Vurgu Rengi' : 'Secondary Accent Color'}</span>
          <div className="color-row">
            {SECONDARY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-dot${secondaryColor === c ? ' active' : ''}`}
                style={{ background: c, border: '1px solid var(--border)' }}
                onClick={() => setSecondaryColor(c)}
                aria-label={t('colorSwatchLbl', { c })}
                title={c}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 20 Free Vector Airline Emblem Picker */}
      <div className="field">
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{isTr ? 'Havayolu Logosu / Amblem (20 Vektör)' : 'Airline Emblem / Logo (20 Free Vectors)'}</span>
          <small className="muted">
            {isTr ? selectedLogo?.nameTr : selectedLogo?.nameEn}
          </small>
        </span>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))',
            gap: 6,
            maxHeight: 138,
            overflowY: 'auto',
            padding: 6,
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'var(--bg-subtle)',
          }}
        >
          {AIRLINE_LOGOS.map((logo) => {
            const active = logoId === logo.id;
            return (
              <button
                key={logo.id}
                type="button"
                onClick={() => setLogoId(logo.id)}
                title={isTr ? logo.nameTr : logo.nameEn}
                aria-label={isTr ? logo.nameTr : logo.nameEn}
                aria-pressed={active}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  padding: '6px 4px',
                  borderRadius: 6,
                  border: active ? `2px solid ${color}` : '1px solid var(--border)',
                  background: active ? 'var(--accent-soft)' : 'var(--bg-panel, var(--surface))',
                  cursor: 'pointer',
                  minHeight: 52,
                }}
              >
                <AirlineLogo logoId={logo.id} primary={color} secondary={secondaryColor} size={26} />
                <span
                  style={{
                    fontSize: 8.5,
                    color: active ? 'var(--text)' : 'var(--text-muted)',
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {(isTr ? logo.nameTr : logo.nameEn).split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Starting Hub (Balanced Multi-Continent Featured Hubs + 5,233 Smart Search) */}
      <div className="field">
        <span>{t('startingHub')}</span>
        <div className="chip-row">
          {GLOBAL_FEATURED_HUBS.map((code) => {
            const ap = AIRPORT_MAP[code];
            if (!ap) return null;
            return (
              <button
                key={code}
                type="button"
                className={`chip-btn${hubCode === code ? ' active' : ''}`}
                onClick={() => pickHub(code)}
              >
                {code} · {ap.city.split(',')[0]}
              </button>
            );
          })}
        </div>

        <div className="ap-picker mt-6">
          <input
            type="text"
            value={hubQuery}
            autoComplete="off"
            placeholder={t('searchAirportPlaceholder')}
            onFocus={() => setHubDropdownOpen(true)}
            onBlur={() => setTimeout(() => setHubDropdownOpen(false), 160)}
            onChange={(e) => {
              setHubQuery(e.target.value);
              setHubDropdownOpen(true);
            }}
          />
          {hubDropdownOpen && (
            <div className="ap-dropdown" role="listbox">
              {hubResults.length === 0 ? (
                <div className="ap-empty small">
                  {isTr ? 'Havalimanı bulunamadı' : 'No airport found'}
                </div>
              ) : (
                hubResults.map((ap) => (
                  <div
                    key={ap.code}
                    className="ap-opt"
                    role="option"
                    aria-selected={ap.code === hubCode}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickHub(ap.code);
                    }}
                  >
                    <span>
                      <b className="mono">{ap.code}</b> — {ap.city} ({ap.country})
                    </span>
                    <small>
                      {ap.name} · {ap.runwayM}m
                      {ap.runwayM < 1200 ? ' · STOL' : ''}
                    </small>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {runwayTooShort && (
          <div className="warn-strip mt-6">
            <AlertTriangle size={14} /> {t('hubRunwayTooShort', { rw: runwayM })}
          </div>
        )}
        {!runwayTooShort && starterAdaptMsg && (
          <div className="info-strip small mt-6">
            <AlertTriangle size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {starterAdaptMsg}
          </div>
        )}
      </div>

      {/* Living World Ecosystem Info Pill */}
      <div className="field">
        <span>{isTr ? 'Dünya Ekosistemi' : 'World Ecosystem'}</span>
        <div
          className="info-strip small"
          style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}
        >
          <Globe2 size={14} style={{ flexShrink: 0 }} />
          <span>
            {isTr
              ? 'Yaşayan Dünya · 454 Havayolu · 5.233 Havalimanı'
              : 'Living World · 454 Carriers · 5,233 Airports'}
          </span>
        </div>
      </div>

      {/* Historical Starting Era & Open Skies Sandbox */}
      <div className="field">
        <span>{isTr ? 'Başlangıç Dönemi (EIS Üretim Takvimi)' : 'Starting Era (EIS Production Window)'}</span>
        <div className="chip-row">
          {ERA_OPTIONS.map((era) => (
            <button
              key={era.year}
              type="button"
              className={`chip-btn${startYear === era.year ? ' active' : ''}`}
              onClick={() => setStartYear(era.year)}
            >
              {isTr ? era.tr : era.en}
            </button>
          ))}
        </div>
        <label className="toggle-row" style={{ marginTop: 3 }}>
          <input
            type="checkbox"
            checked={openSkies}
            onChange={(e) => setOpenSkies(e.target.checked)}
          />
          <span>
            {isTr
              ? 'Açık Semalar Sandbox (Kısıtlamasız uluslararası haklar)'
              : 'Open Skies Sandbox (Unrestricted international traffic rights)'}
          </span>
        </label>
      </div>

      <div className="field">
        <span>{t('difficulty')}</span>
        <div className="diff-row">
          {(['easy', 'normal', 'hard'] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`diff-btn${difficulty === d ? ' active' : ''}`}
              onClick={() => setDifficulty(d)}
            >
              {t(d === 'easy' ? 'diffEasy' : d === 'normal' ? 'diffNormal' : 'diffHard')}
            </button>
          ))}
        </div>
      </div>

      <div className="wizard-actions" style={{ flexWrap: 'wrap' }}>
        {gameState && (
          <button type="button" className="btn ghost" onClick={closeModal}>
            {t('close')}
          </button>
        )}
        {hasSavedCareer && (
          <>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                listSlots();
                openModal('saves');
              }}
            >
              <FolderOpen size={13} /> {isTr ? 'Kayıtlar' : 'Saves'}
            </button>
            <button type="button" className="btn ghost" onClick={handleResume}>
              {t('continueSaved')}
            </button>
          </>
        )}
        <button
          type="button"
          className="btn primary lg"
          disabled={runwayTooShort || !iataValid}
          onClick={handleStart}
        >
          {t('startAirline')}
        </button>
      </div>
    </div>
  );
};
