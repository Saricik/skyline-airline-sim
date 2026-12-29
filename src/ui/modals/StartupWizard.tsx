/**
 * Startup Career Wizard matching all legacy options:
 * - Theme (Light / Dark) & Language (TR / EN)
 * - Airline Name & 2-char IATA Code
 * - Brand Color swatch picker
 * - Starting Hub search among all 5,233 airports + featured chips + runway check
 * - AI Rival count slider (0..100) + preset chips
 * - Difficulty preset (easy / normal / hard)
 * - "Resume Saved Career" when saves exist (+ open Save Manager button)
 */

import React, { useMemo, useState } from 'react';
import { AlertTriangle, FolderOpen, Moon, Plane, Sun } from 'lucide-react';
import { AIRCRAFT_MAP } from '../../data/aircraft';
import { AIRPORTS, AIRPORT_MAP, BRAND_COLORS, FEATURED_HUBS, GAME_CONSTANTS } from '../../data/worldData';
import { useSimStore, useT } from '../../store/useSimStore';
import type { Difficulty } from '../../worker/protocol';

const AI_PRESETS: ReadonlyArray<{ count: number; key: string }> = [
  { count: 0, key: 'aiOff' },
  { count: 15, key: 'aiLow' },
  { count: 40, key: 'aiNormal' },
  { count: 70, key: 'aiHigh' },
  { count: 100, key: 'aiMax' },
];

function pickStarterTypeForRunway(difficulty: Difficulty, runwayM: number): string {
  const defaultId = difficulty === 'hard' ? 'e195e2' : 'a320neo';
  const defAc = AIRCRAFT_MAP[defaultId];
  if (defAc && defAc.minRunwayM <= runwayM) return defaultId;
  // Find best passenger regional/narrow aircraft that fits runwayM
  const candidates = Object.values(AIRCRAFT_MAP).filter(
    (a) => !a.isFreighter && a.minRunwayM <= runwayM,
  );
  candidates.sort((a, b) => b.maxSeats - a.maxSeats);
  return candidates[0]?.id ?? 'atr72600';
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

  const [name, setName] = useState('Anadolu Air');
  const [iata, setIata] = useState('AA');
  const [color, setColor] = useState<string>(BRAND_COLORS[0] ?? '#1d4f91');
  const [hubCode, setHubCode] = useState('IST');
  const [hubQuery, setHubQuery] = useState('IST — Istanbul');
  const [hubDropdownOpen, setHubDropdownOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [aiCount, setAiCount] = useState(30);

  const hasSavedCareer = hasAutosave || slots.length > 0;
  const selectedAp = AIRPORT_MAP[hubCode];
  const runwayM = selectedAp?.runwayM ?? 0;
  const runwayTooShort = runwayM < GAME_CONSTANTS.MIN_RUNWAY_M;

  const starterAdaptMsg = useMemo(() => {
    if (!selectedAp || runwayTooShort) return null;
    const baseId = difficulty === 'hard' ? 'e195e2' : 'a320neo';
    const baseAc = AIRCRAFT_MAP[baseId];
    if (baseAc && baseAc.minRunwayM > runwayM) {
      const adaptedId = pickStarterTypeForRunway(difficulty, runwayM);
      const adaptedName = AIRCRAFT_MAP[adaptedId]?.name ?? adaptedId;
      return t('hubRunwayWarn', { rw: runwayM, ac: adaptedName });
    }
    return null;
  }, [selectedAp, runwayTooShort, difficulty, runwayM, t]);

  const hubResults = useMemo(() => {
    if (!hubDropdownOpen) return [];
    const q = hubQuery.trim().toLowerCase();
    const out = [];
    for (let i = 0; i < AIRPORTS.length && out.length < 30; i++) {
      const ap = AIRPORTS[i];
      if (
        !q ||
        q === `${hubCode.toLowerCase()} — ${selectedAp?.city.toLowerCase() ?? ''}` ||
        ap.code.toLowerCase().includes(q) ||
        ap.city.toLowerCase().includes(q) ||
        ap.name.toLowerCase().includes(q) ||
        ap.country.toLowerCase().includes(q)
      ) {
        out.push(ap);
      }
    }
    return out;
  }, [hubQuery, hubDropdownOpen, hubCode, selectedAp]);

  const pickHub = (code: string) => {
    const ap = AIRPORT_MAP[code];
    setHubCode(code);
    setHubQuery(ap ? `${code} — ${ap.city}` : code);
    setHubDropdownOpen(false);
  };

  const handleStart = () => {
    if (runwayTooShort) return;
    newGame(
      {
        name: name.trim() || 'Anadolu Air',
        iata: (iata.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2) || 'AA'),
        color,
        hubCode,
        difficulty,
        aiCount,
      },
      'autosave',
    );
  };

  const handleResume = () => {
    const targetSlot = slots.find((s) => s.slotId === 'autosave')?.slotId ?? slots[0]?.slotId ?? 'autosave';
    loadSlot(targetSlot);
  };

  return (
    <div className="wizard-card" role="dialog" aria-modal="true" aria-labelledby="wiz-title">
      <div className="wizard-top-switches">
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

      <div className="wizard-head">
        <div className="wizard-logo" style={{ background: color }}>
          <Plane size={20} />
        </div>
        <div>
          <h1 id="wiz-title">{t('wizardTitle')}</h1>
          <p>{t('wizardDesc')}</p>
        </div>
      </div>

      <div className="wizard-grid">
        <label className="field">
          <span>{t('airlineName')}</span>
          <input
            type="text"
            maxLength={28}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{t('airlineIata')}</span>
          <input
            type="text"
            maxLength={2}
            value={iata}
            onChange={(e) => setIata(e.target.value.toUpperCase().slice(0, 2))}
            style={{ textTransform: 'uppercase' }}
          />
        </label>
      </div>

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
        <span>{t('startingHub')}</span>
        <div className="chip-row">
          {FEATURED_HUBS.map((code) => {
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
                  {lang === 'tr' ? 'Havalimanı bulunamadı' : 'No airport found'}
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

      <div className="field">
        <span>
          {t('aiCountLabel')}: <b className="mono">{aiCount}</b> / 100
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={aiCount}
          onChange={(e) => setAiCount(Number(e.target.value))}
        />
        <div className="chip-row">
          {AI_PRESETS.map((p) => (
            <button
              key={p.count}
              type="button"
              className={`chip-btn${aiCount === p.count ? ' active' : ''}`}
              onClick={() => setAiCount(p.count)}
            >
              {t(p.key)}
            </button>
          ))}
        </div>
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
              <FolderOpen size={13} /> {lang === 'tr' ? 'Kayıtlar' : 'Saves'}
            </button>
            <button type="button" className="btn ghost" onClick={handleResume}>
              {t('continueSaved')}
            </button>
          </>
        )}
        <button
          type="button"
          className="btn primary lg"
          disabled={runwayTooShort}
          onClick={handleStart}
        >
          {t('startAirline')}
        </button>
      </div>
    </div>
  );
};
