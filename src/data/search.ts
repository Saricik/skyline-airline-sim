/**
 * Shared smart airport search & human-readable aircraft family formatting helpers.
 * Pure TypeScript — ZERO DOM, React, or Worker dependencies.
 */

import type { Airport } from './types';

export type SearchLang = 'tr' | 'en';

/**
 * Airports that are closed, cargo-only, or legacy secondary airports
 * which should never outrank primary hubs (e.g. ISL below IST).
 */
const PENALIZED_SECONDARY_CODES = new Set([
  'ISL', // Istanbul Atatürk (closed to scheduled pax)
  'TXL', // Berlin Tegel (closed)
  'SXF', // Berlin Schönefeld (merged into BER)
  'THF', // Berlin Tempelhof (closed)
  'CGX', // Meigs Field (closed)
  'STN', // keep below LHR/LGW naturally via pax; not heavily penalized
  'KMG',
]);

// Explicitly penalize closed/legacy airports heavily; keep STN out so searching STN still ranks it #1
PENALIZED_SECONDARY_CODES.delete('STN');
PENALIZED_SECONDARY_CODES.delete('KMG');

/**
 * Fold Turkish letters (İ/ı/Ş/ş/Ğ/ğ/Ü/ü/Ö/ö/Ç/ç) and general Latin diacritics
 * into lowercase ASCII for reliable substring & prefix search.
 *
 * e.g. `"İstanbul Airport"` -> `"istanbul airport"`
 *      `"Mönchengladbach"` -> `"monchengladbach"`
 */
export function normalizeSearchText(str: string): string {
  if (!str) return '';
  return str
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSearchableTierScore(ap: Airport): number {
  const tier = Number(ap.trafficTier || 1);
  const pax = Number(ap.annualPaxM || 0);
  const closedPenalty = PENALIZED_SECONDARY_CODES.has(ap.code) ? -250 : 0;
  // Tie-break by traffic tier (0–3000) and annual pax (0–1000+)
  return tier * 1000 + Math.min(pax, 200) * 5 + closedPenalty;
}

/**
 * Rank airports intelligently for search inputs (Hub picker, Command Palette, Route Studio).
 * Priority buckets:
 * 1. Exact IATA code match (e.g. `ADB` -> `ADB — Izmir` #1, never `Mönchengladbach`!)
 * 2. IATA code prefix match (e.g. `IS` -> `IST`, `ISB`, ...)
 * 3. Exact city match (folded, e.g. `istanbul` -> `IST` #1 above `ISL`!)
 * 4. City or Airport name startsWith (tie-broken by trafficTier desc, annualPaxM desc, penalizing closed/secondary `ISL`)
 * 5. Substring match on city, name, country, or code
 */
export function searchAirportsSmart(
  airports: readonly Airport[],
  query: string,
  limit = 15,
): Airport[] {
  const q = normalizeSearchText(query);
  if (!q) {
    // Return top hubs by traffic tier & passenger volume when query is empty
    const top = [...airports].sort(
      (a, b) => getSearchableTierScore(b) - getSearchableTierScore(a),
    );
    return top.slice(0, limit);
  }

  const scored: Array<{ ap: Airport; score: number }> = [];

  for (let i = 0; i < airports.length; i++) {
    const ap = airports[i];
    const code = normalizeSearchText(ap.code);
    const city = normalizeSearchText(ap.city);
    const cityPrimary = city.split(/[,(]/)[0].trim();
    const name = normalizeSearchText(ap.name);
    const country = normalizeSearchText(ap.country);
    const isPenalized = PENALIZED_SECONDARY_CODES.has(ap.code);

    let bucket = 0;
    if (code === q) {
      bucket = 100_000;
    } else if (code.startsWith(q)) {
      bucket = 80_000;
    } else if (city === q || cityPrimary === q) {
      bucket = 65_000;
    } else if (name === q) {
      bucket = 62_000;
    } else if (city.startsWith(q) || name.startsWith(q)) {
      bucket = 45_000;
      if (name.startsWith(q) && q.includes(' ')) {
        bucket += 4_000; // e.g. "istanbul airport" prefers exact name prefix over "istanbul sabiha..."
      }
    } else if (
      city.includes(q) ||
      name.includes(q) ||
      country === q ||
      country.startsWith(q) ||
      code.includes(q)
    ) {
      // Strictly rank word-boundary matches above mid-word substring matches (e.g. "adb" in "mönchengladbach")
      const wordBoundaryRe = new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
      if (wordBoundaryRe.test(city) || wordBoundaryRe.test(name)) {
        bucket = 28_000;
      } else if (country === q || country.startsWith(q)) {
        bucket = 20_000;
      } else if (code.includes(q)) {
        bucket = 15_000;
      } else {
        bucket = 10_000;
      }
    } else {
      continue;
    }

    // Penalize closed/legacy airports so SAW outranks closed ISL on "Istanbul", while exact "ISL" still ranks #1
    const closedOffset = isPenalized && code !== q ? -22_000 : isPenalized ? -500 : 0;
    const score = bucket + getSearchableTierScore(ap) + closedOffset;
    scored.push({ ap, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.ap);
}

const FAMILY_LABELS: Readonly<Record<string, { en: string; tr: string }>> = {
  a220: { en: 'Airbus A220 Family', tr: 'Airbus A220 Ailesi' },
  a300_310: { en: 'Airbus A300 / A310', tr: 'Airbus A300 / A310' },
  a320_fam: { en: 'Airbus A320 Family', tr: 'Airbus A320 Ailesi' },
  a330: { en: 'Airbus A330', tr: 'Airbus A330' },
  a330_fam: { en: 'Airbus A330 Family', tr: 'Airbus A330 Ailesi' },
  a340_fam: { en: 'Airbus A340 Family', tr: 'Airbus A340 Ailesi' },
  a350: { en: 'Airbus A350', tr: 'Airbus A350' },
  a380: { en: 'Airbus A380', tr: 'Airbus A380' },
  atr_42_72: { en: 'ATR 42/72', tr: 'ATR 42/72' },
  b1900: { en: 'Beechcraft 1900', tr: 'Beechcraft 1900' },
  b727: { en: 'Boeing 727', tr: 'Boeing 727' },
  b737_orig: { en: 'Boeing 737 Original', tr: 'Boeing 737 Original' },
  b737_cl: { en: 'Boeing 737 Classic', tr: 'Boeing 737 Classic' },
  b737_ng: { en: 'Boeing 737 NG', tr: 'Boeing 737 NG' },
  b737_max: { en: 'Boeing 737 MAX', tr: 'Boeing 737 MAX' },
  b737_fam: { en: 'Boeing 737 Family', tr: 'Boeing 737 Ailesi' },
  b747: { en: 'Boeing 747', tr: 'Boeing 747' },
  b747_cl: { en: 'Boeing 747 Classic', tr: 'Boeing 747 Classic' },
  b757_767: { en: 'Boeing 757 / 767', tr: 'Boeing 757 / 767' },
  b777: { en: 'Boeing 777', tr: 'Boeing 777' },
  b777_classic: { en: 'Boeing 777 Classic', tr: 'Boeing 777 Classic' },
  b777x: { en: 'Boeing 777X', tr: 'Boeing 777X' },
  b787: { en: 'Boeing 787 Dreamliner', tr: 'Boeing 787 Dreamliner' },
  bae146: { en: 'BAe 146 / Avro RJ', tr: 'BAe 146 / Avro RJ' },
  bn2: { en: 'Britten-Norman Islander', tr: 'Britten-Norman Islander' },
  c408: { en: 'Cessna 408 SkyCourier', tr: 'Cessna 408 SkyCourier' },
  c909: { en: 'COMAC C909 (ARJ21)', tr: 'COMAC C909 (ARJ21)' },
  c919: { en: 'COMAC C919', tr: 'COMAC C919' },
  caravan: { en: 'Cessna 208 Caravan', tr: 'Cessna 208 Caravan' },
  concorde: { en: 'Concorde', tr: 'Concorde' },
  crj: { en: 'Bombardier CRJ', tr: 'Bombardier CRJ' },
  d228: { en: 'Dornier 228', tr: 'Dornier 228' },
  d328: { en: 'Dornier 328', tr: 'Dornier 328' },
  dash8: { en: 'Dash 8 / Q-Series', tr: 'Dash 8 / Q-Serisi' },
  dc8: { en: 'Douglas DC-8', tr: 'Douglas DC-8' },
  dc9_md: { en: 'DC-9 / MD-80 Family', tr: 'DC-9 / MD-80 Ailesi' },
  dc10_md11: { en: 'DC-10 / MD-11', tr: 'DC-10 / MD-11' },
  ejet: { en: 'Embraer E-Jet', tr: 'Embraer E-Jet' },
  ejet_e2: { en: 'Embraer E-Jet E2', tr: 'Embraer E-Jet E2' },
  emb120: { en: 'Embraer EMB 120', tr: 'Embraer EMB 120' },
  erj: { en: 'Embraer ERJ', tr: 'Embraer ERJ' },
  es30: { en: 'Heart ES-30 Electric', tr: 'Heart ES-30 Elektrikli' },
  fokker50: { en: 'Fokker 50', tr: 'Fokker 50' },
  fokker100: { en: 'Fokker 70 / 100', tr: 'Fokker 70 / 100' },
  il96: { en: 'Ilyushin Il-96', tr: 'İlyuşin Il-96' },
  jetstream: { en: 'BAe Jetstream', tr: 'BAe Jetstream' },
  l410: { en: 'Let L-410', tr: 'Let L-410' },
  l1011: { en: 'Lockheed L-1011 TriStar', tr: 'Lockheed L-1011 TriStar' },
  mc21: { en: 'Irkut MC-21', tr: 'Irkut MC-21' },
  pc12: { en: 'Pilatus PC-12', tr: 'Pilatus PC-12' },
  saab: { en: 'Saab 340 / 2000', tr: 'Saab 340 / 2000' },
  ssj100: { en: 'Sukhoi Superjet 100', tr: 'Sukhoi Superjet 100' },
  tu154: { en: 'Tupolev Tu-154', tr: 'Tupolev Tu-154' },
  tu204: { en: 'Tupolev Tu-204', tr: 'Tupolev Tu-204' },
  twino: { en: 'DHC-6 Twin Otter', tr: 'DHC-6 Twin Otter' },
};

/**
 * Format an internal aircraft `familyId` into a clean human-readable TR/EN label.
 * e.g. `a320_fam` -> `"Airbus A320 Ailesi"` / `"Airbus A320 Family"`
 */
export function formatFamilyName(familyId: string | undefined | null, lang: SearchLang = 'en'): string {
  if (!familyId) return lang === 'tr' ? 'Bilinmeyen Aile' : 'Unknown Family';
  const known = FAMILY_LABELS[familyId];
  if (known) return lang === 'tr' ? known.tr : known.en;

  // Clean fallback title-casing for unknown future IDs
  const tokens = familyId
    .replace(/_fam$/i, '')
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((tok) => {
      if (/^[a-z]?\d+[a-z0-9]*$/i.test(tok)) return tok.toUpperCase();
      return tok.charAt(0).toUpperCase() + tok.slice(1).toLowerCase();
    });
  const base = tokens.join(' ');
  if (/_fam$/i.test(familyId)) {
    return lang === 'tr' ? `${base} Ailesi` : `${base} Family`;
  }
  return base;
}
