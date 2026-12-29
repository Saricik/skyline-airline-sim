/**
 * Verbatim port of world metadata, hubs, airports hydration, waves, directors, FFP tiers,
 * currencies, crises, local events, livery patterns, milestones, metro groups & constants
 * from js/data.js.
 * ZERO react, react-dom, DOM, or window.FL dependencies.
 */
import { RAW_AIRPORTS } from './airports.raw';
import type {
  Airport,
  AllianceDef,
  ClimateZone,
  CountryMeta,
  CrisisDef,
  CurrencyDef,
  DirectorDef,
  FfpTierDef,
  GameConstants,
  HsrCorridor,
  HubOverride,
  LiveryPatternDef,
  LocalEventDef,
  MilestoneDef,
  RegionCode,
  SlotLevel,
  TrafficTier,
  WaveDef,
} from './types';

export function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export const COUNTRY_META: Readonly<Record<string, CountryMeta>> = {
  TR: { gdp: 0.92, tour: 1.48, cur: 'TRY', clim: 'med' },
  GB: { gdp: 1.46, tour: 1.44, cur: 'GBP', clim: 'temp' },
  FR: { gdp: 1.38, tour: 1.60, cur: 'EUR', clim: 'temp' },
  DE: { gdp: 1.45, tour: 1.10, cur: 'EUR', clim: 'temp' },
  NL: { gdp: 1.44, tour: 1.30, cur: 'EUR', clim: 'temp' },
  ES: { gdp: 1.18, tour: 1.58, cur: 'EUR', clim: 'med' },
  IT: { gdp: 1.20, tour: 1.62, cur: 'EUR', clim: 'med' },
  CH: { gdp: 1.64, tour: 1.18, cur: 'CHF', clim: 'temp' },
  AT: { gdp: 1.36, tour: 1.24, cur: 'EUR', clim: 'temp' },
  GR: { gdp: 0.96, tour: 1.54, cur: 'EUR', clim: 'med' },
  PT: { gdp: 1.04, tour: 1.50, cur: 'EUR', clim: 'med' },
  BE: { gdp: 1.34, tour: 1.05, cur: 'EUR', clim: 'temp' },
  PL: { gdp: 0.98, tour: 0.96, cur: 'EUR', clim: 'temp' },
  CZ: { gdp: 1.06, tour: 1.35, cur: 'EUR', clim: 'temp' },
  HU: { gdp: 0.94, tour: 1.20, cur: 'EUR', clim: 'temp' },
  RO: { gdp: 0.84, tour: 0.82, cur: 'EUR', clim: 'temp' },
  BG: { gdp: 0.80, tour: 0.94, cur: 'EUR', clim: 'med' },
  HR: { gdp: 0.92, tour: 1.46, cur: 'EUR', clim: 'med' },
  RS: { gdp: 0.80, tour: 0.84, cur: 'EUR', clim: 'temp' },
  UA: { gdp: 0.62, tour: 0.72, cur: 'EUR', clim: 'temp' },
  SE: { gdp: 1.44, tour: 0.98, cur: 'EUR', clim: 'nordic' },
  NO: { gdp: 1.56, tour: 0.96, cur: 'EUR', clim: 'nordic' },
  DK: { gdp: 1.46, tour: 1.08, cur: 'EUR', clim: 'nordic' },
  FI: { gdp: 1.38, tour: 0.92, cur: 'EUR', clim: 'nordic' },
  IE: { gdp: 1.54, tour: 1.20, cur: 'EUR', clim: 'temp' },
  IS: { gdp: 1.48, tour: 1.50, cur: 'EUR', clim: 'nordic' },
  RU: { gdp: 0.86, tour: 0.85, cur: 'USD', clim: 'nordic' },
  US: { gdp: 1.58, tour: 1.32, cur: 'USD', clim: 'temp' },
  CA: { gdp: 1.38, tour: 1.08, cur: 'CAD', clim: 'nordic' },
  MX: { gdp: 0.78, tour: 1.28, cur: 'USD', clim: 'trop' },
  BR: { gdp: 0.76, tour: 1.04, cur: 'BRL', clim: 'south' },
  AR: { gdp: 0.68, tour: 1.18, cur: 'USD', clim: 'south' },
  CL: { gdp: 0.84, tour: 1.10, cur: 'USD', clim: 'south' },
  CO: { gdp: 0.60, tour: 0.98, cur: 'USD', clim: 'trop' },
  PE: { gdp: 0.58, tour: 1.16, cur: 'USD', clim: 'south' },
  PA: { gdp: 0.88, tour: 1.18, cur: 'USD', clim: 'trop' },
  DO: { gdp: 0.66, tour: 1.44, cur: 'USD', clim: 'trop' },
  AE: { gdp: 1.54, tour: 1.60, cur: 'AED', clim: 'desert' },
  QA: { gdp: 1.58, tour: 1.20, cur: 'AED', clim: 'desert' },
  SA: { gdp: 1.18, tour: 0.92, cur: 'AED', clim: 'desert' },
  KW: { gdp: 1.42, tour: 0.76, cur: 'AED', clim: 'desert' },
  OM: { gdp: 1.18, tour: 1.14, cur: 'AED', clim: 'desert' },
  BH: { gdp: 1.28, tour: 0.96, cur: 'AED', clim: 'desert' },
  EG: { gdp: 0.56, tour: 1.42, cur: 'USD', clim: 'desert' },
  IL: { gdp: 1.36, tour: 1.16, cur: 'USD', clim: 'med' },
  JO: { gdp: 0.64, tour: 1.08, cur: 'USD', clim: 'desert' },
  LB: { gdp: 0.60, tour: 0.94, cur: 'USD', clim: 'med' },
  IR: { gdp: 0.66, tour: 0.84, cur: 'USD', clim: 'desert' },
  IQ: { gdp: 0.62, tour: 0.64, cur: 'USD', clim: 'desert' },
  AZ: { gdp: 0.78, tour: 0.94, cur: 'USD', clim: 'temp' },
  GE: { gdp: 0.74, tour: 1.18, cur: 'USD', clim: 'temp' },
  KZ: { gdp: 0.86, tour: 0.82, cur: 'USD', clim: 'temp' },
  UZ: { gdp: 0.58, tour: 0.92, cur: 'USD', clim: 'desert' },
  PK: { gdp: 0.44, tour: 0.68, cur: 'USD', clim: 'desert' },
  MA: { gdp: 0.62, tour: 1.20, cur: 'EUR', clim: 'med' },
  TN: { gdp: 0.60, tour: 1.24, cur: 'EUR', clim: 'med' },
  DZ: { gdp: 0.62, tour: 0.68, cur: 'EUR', clim: 'med' },
  ZA: { gdp: 0.74, tour: 1.20, cur: 'USD', clim: 'south' },
  NG: { gdp: 0.44, tour: 0.54, cur: 'USD', clim: 'trop' },
  ET: { gdp: 0.38, tour: 0.70, cur: 'USD', clim: 'trop' },
  KE: { gdp: 0.46, tour: 1.14, cur: 'USD', clim: 'trop' },
  TZ: { gdp: 0.42, tour: 1.20, cur: 'USD', clim: 'trop' },
  GH: { gdp: 0.46, tour: 0.68, cur: 'USD', clim: 'trop' },
  SN: { gdp: 0.44, tour: 0.82, cur: 'EUR', clim: 'trop' },
  JP: { gdp: 1.44, tour: 1.52, cur: 'JPY', clim: 'temp' },
  KR: { gdp: 1.36, tour: 1.30, cur: 'CNY', clim: 'temp' },
  CN: { gdp: 1.12, tour: 1.14, cur: 'CNY', clim: 'temp' },
  HK: { gdp: 1.48, tour: 1.36, cur: 'CNY', clim: 'trop' },
  TW: { gdp: 1.30, tour: 1.20, cur: 'CNY', clim: 'trop' },
  SG: { gdp: 1.62, tour: 1.46, cur: 'SGD', clim: 'trop' },
  TH: { gdp: 0.72, tour: 1.64, cur: 'SGD', clim: 'trop' },
  MY: { gdp: 0.80, tour: 1.30, cur: 'SGD', clim: 'trop' },
  ID: { gdp: 0.58, tour: 1.16, cur: 'SGD', clim: 'trop' },
  PH: { gdp: 0.54, tour: 1.10, cur: 'USD', clim: 'trop' },
  VN: { gdp: 0.56, tour: 1.30, cur: 'USD', clim: 'trop' },
  IN: { gdp: 0.58, tour: 1.00, cur: 'INR', clim: 'trop' },
  BD: { gdp: 0.46, tour: 0.64, cur: 'USD', clim: 'trop' },
  LK: { gdp: 0.54, tour: 1.22, cur: 'USD', clim: 'trop' },
  AU: { gdp: 1.48, tour: 1.38, cur: 'AUD', clim: 'south' },
  NZ: { gdp: 1.34, tour: 1.40, cur: 'AUD', clim: 'south' },
};

// Real-world annualPaxM (ACI / DHMİ 2024), trafficTier (3=High >=10M, 2=Med 2-10M, 1=Low <2M), contactGates, remoteStands, curfew
export const HUB_OVERRIDES: Readonly<Record<string, HubOverride>> = {
  // Turkey — exact DHMİ 2024 passenger figures
  IST: { city: 'Istanbul', pop: 15.8, gdp: 0.96, tour: 1.52, slotCap: 92, fee: 680, tax: 18, annualPaxM: 80.4, trafficTier: 3, contactGates: 143, remoteStands: 62 },
  SAW: { city: 'Istanbul Sabiha', pop: 8.6, gdp: 0.90, tour: 1.32, slotCap: 56, fee: 490, tax: 14, annualPaxM: 41.4, trafficTier: 3, contactGates: 52, remoteStands: 44 },
  AYT: { city: 'Antalya', pop: 3.1, gdp: 0.84, tour: 1.68, slotCap: 54, fee: 440, tax: 13, annualPaxM: 38.1, trafficTier: 3, contactGates: 58, remoteStands: 50 },
  ESB: { city: 'Ankara', pop: 5.8, gdp: 0.88, tour: 0.68, slotCap: 38, fee: 410, tax: 11, annualPaxM: 12.9, trafficTier: 3, contactGates: 26, remoteStands: 24 },
  ADB: { city: 'Izmir', pop: 4.5, gdp: 0.86, tour: 1.26, slotCap: 36, fee: 390, tax: 11, annualPaxM: 11.5, trafficTier: 3, contactGates: 24, remoteStands: 22 },
  DLM: { city: 'Dalaman', pop: 1.6, gdp: 0.82, tour: 1.58, slotCap: 24, fee: 350, tax: 12, annualPaxM: 5.6, trafficTier: 2, contactGates: 12, remoteStands: 16 },
  COV: { city: 'Adana / Çukurova', pop: 2.3, gdp: 0.78, tour: 0.80, slotCap: 22, fee: 310, tax: 10, annualPaxM: 4.8, trafficTier: 2, contactGates: 8, remoteStands: 14 },
  BJV: { city: 'Bodrum', pop: 1.8, gdp: 0.86, tour: 1.62, slotCap: 22, fee: 360, tax: 12, annualPaxM: 4.3, trafficTier: 2, contactGates: 10, remoteStands: 14 },
  TZX: { city: 'Trabzon', pop: 1.6, gdp: 0.74, tour: 1.02, slotCap: 20, fee: 290, tax: 9, annualPaxM: 3.7, trafficTier: 2, contactGates: 6, remoteStands: 12 },
  GZT: { city: 'Gaziantep', pop: 2.1, gdp: 0.76, tour: 0.82, slotCap: 18, fee: 275, tax: 9, annualPaxM: 2.9, trafficTier: 2, contactGates: 6, remoteStands: 10 },
  ASR: { city: 'Kayseri', pop: 1.5, gdp: 0.76, tour: 1.06, slotCap: 16, fee: 265, tax: 9, annualPaxM: 2.5, trafficTier: 2, contactGates: 6, remoteStands: 10 },
  DIY: { city: 'Diyarbakir', pop: 1.8, gdp: 0.68, tour: 0.76, slotCap: 16, fee: 255, tax: 8, annualPaxM: 2.1, trafficTier: 2, contactGates: 6, remoteStands: 10 },
  VAN: { city: 'Van', pop: 1.1, gdp: 0.64, tour: 0.80, slotCap: 12, fee: 225, tax: 8, annualPaxM: 1.6, trafficTier: 1, contactGates: 2, remoteStands: 8 },
  SZF: { city: 'Samsun', pop: 1.3, gdp: 0.72, tour: 0.78, slotCap: 12, fee: 230, tax: 8, annualPaxM: 1.5, trafficTier: 1, contactGates: 4, remoteStands: 8 },
  ERZ: { city: 'Erzurum', pop: 0.8, gdp: 0.68, tour: 0.88, slotCap: 10, fee: 215, tax: 7, annualPaxM: 1.2, trafficTier: 1, contactGates: 2, remoteStands: 8 },
  GZP: { city: 'Alanya Gazipasa', pop: 0.6, gdp: 0.80, tour: 1.55, slotCap: 10, fee: 240, tax: 9, annualPaxM: 1.0, trafficTier: 1, contactGates: 0, remoteStands: 8 },
  HTY: { city: 'Hatay', pop: 1.5, gdp: 0.68, tour: 0.76, slotCap: 10, fee: 210, tax: 7, annualPaxM: 1.0, trafficTier: 1, contactGates: 2, remoteStands: 6 },
  KYA: { city: 'Konya', pop: 1.4, gdp: 0.76, tour: 0.84, slotCap: 12, fee: 220, tax: 7, annualPaxM: 0.9, trafficTier: 1, contactGates: 3, remoteStands: 8 },
  EZS: { city: 'Elazig', pop: 0.6, gdp: 0.66, tour: 0.70, slotCap: 10, fee: 205, tax: 7, annualPaxM: 0.9, trafficTier: 1, contactGates: 2, remoteStands: 6 },
  MLX: { city: 'Malatya', pop: 0.8, gdp: 0.66, tour: 0.72, slotCap: 10, fee: 205, tax: 7, annualPaxM: 0.8, trafficTier: 1, contactGates: 2, remoteStands: 6 },

  // Europe
  LHR: { city: 'London', pop: 14.5, gdp: 1.48, tour: 1.52, slotCap: 92, fee: 1180, tax: 38, annualPaxM: 84.0, trafficTier: 3, contactGates: 115, remoteStands: 45, curfew: true },
  CDG: { city: 'Paris', pop: 11.4, gdp: 1.40, tour: 1.62, slotCap: 86, fee: 980, tax: 28, annualPaxM: 70.0, trafficTier: 3, contactGates: 120, remoteStands: 55 },
  AMS: { city: 'Amsterdam', pop: 5.6, gdp: 1.45, tour: 1.34, slotCap: 76, fee: 890, tax: 29, annualPaxM: 66.0, trafficTier: 3, contactGates: 96, remoteStands: 40 },
  MAD: { city: 'Madrid', pop: 6.9, gdp: 1.18, tour: 1.40, slotCap: 78, fee: 720, tax: 19, annualPaxM: 66.0, trafficTier: 3, contactGates: 104, remoteStands: 44 },
  FRA: { city: 'Frankfurt', pop: 6.4, gdp: 1.44, tour: 1.02, slotCap: 80, fee: 920, tax: 26, annualPaxM: 62.0, trafficTier: 3, contactGates: 88, remoteStands: 56, curfew: true },
  BCN: { city: 'Barcelona', pop: 5.6, gdp: 1.20, tour: 1.60, slotCap: 66, fee: 690, tax: 18, annualPaxM: 55.0, trafficTier: 3, contactGates: 72, remoteStands: 42 },
  FCO: { city: 'Rome', pop: 4.5, gdp: 1.18, tour: 1.62, slotCap: 64, fee: 740, tax: 21, annualPaxM: 49.0, trafficTier: 3, contactGates: 68, remoteStands: 40 },
  LGW: { city: 'London Gatwick', pop: 7.4, gdp: 1.38, tour: 1.36, slotCap: 56, fee: 780, tax: 30, annualPaxM: 43.0, trafficTier: 3, contactGates: 62, remoteStands: 34 },
  MUC: { city: 'Munich', pop: 4.6, gdp: 1.48, tour: 1.14, slotCap: 62, fee: 820, tax: 24, annualPaxM: 41.0, trafficTier: 3, contactGates: 64, remoteStands: 38, curfew: true },
  LIS: { city: 'Lisbon', pop: 3.1, gdp: 1.04, tour: 1.48, slotCap: 46, fee: 590, tax: 18, annualPaxM: 35.0, trafficTier: 3, contactGates: 38, remoteStands: 30 },
  DUB: { city: 'Dublin', pop: 2.5, gdp: 1.52, tour: 1.18, slotCap: 48, fee: 560, tax: 18, annualPaxM: 34.0, trafficTier: 3, contactGates: 44, remoteStands: 32 },
  ORY: { city: 'Paris Orly', pop: 6.2, gdp: 1.34, tour: 1.40, slotCap: 48, fee: 720, tax: 24, annualPaxM: 33.0, trafficTier: 3, contactGates: 42, remoteStands: 28, curfew: true },
  ATH: { city: 'Athens', pop: 3.9, gdp: 0.94, tour: 1.50, slotCap: 46, fee: 560, tax: 17, annualPaxM: 32.0, trafficTier: 3, contactGates: 32, remoteStands: 34 },
  ZRH: { city: 'Zurich', pop: 3.3, gdp: 1.64, tour: 1.14, slotCap: 50, fee: 940, tax: 28, annualPaxM: 31.0, trafficTier: 3, contactGates: 42, remoteStands: 30, curfew: true },
  VIE: { city: 'Vienna', pop: 3.2, gdp: 1.36, tour: 1.26, slotCap: 48, fee: 710, tax: 22, annualPaxM: 31.0, trafficTier: 3, contactGates: 36, remoteStands: 28 },
  MAN: { city: 'Manchester', pop: 3.2, gdp: 1.30, tour: 1.16, slotCap: 46, fee: 650, tax: 26, annualPaxM: 31.0, trafficTier: 3, contactGates: 40, remoteStands: 28 },
  CPH: { city: 'Copenhagen', pop: 3.0, gdp: 1.46, tour: 1.10, slotCap: 46, fee: 680, tax: 21, annualPaxM: 30.0, trafficTier: 3, contactGates: 42, remoteStands: 24 },
  MXP: { city: 'Milan', pop: 5.2, gdp: 1.34, tour: 1.38, slotCap: 50, fee: 720, tax: 20, annualPaxM: 29.0, trafficTier: 3, contactGates: 44, remoteStands: 32 },
  STN: { city: 'London Stansted', pop: 5.2, gdp: 1.28, tour: 1.24, slotCap: 46, fee: 540, tax: 24, annualPaxM: 29.0, trafficTier: 3, contactGates: 28, remoteStands: 44, curfew: true },
  OSL: { city: 'Oslo', pop: 2.0, gdp: 1.56, tour: 0.94, slotCap: 40, fee: 660, tax: 21, annualPaxM: 26.0, trafficTier: 3, contactGates: 38, remoteStands: 20 },
  ARN: { city: 'Stockholm', pop: 2.6, gdp: 1.44, tour: 0.98, slotCap: 42, fee: 640, tax: 20, annualPaxM: 23.0, trafficTier: 3, contactGates: 36, remoteStands: 20 },
  BRU: { city: 'Brussels', pop: 2.4, gdp: 1.34, tour: 1.05, slotCap: 42, fee: 690, tax: 22, annualPaxM: 23.0, trafficTier: 3, contactGates: 38, remoteStands: 26, curfew: true },
  BER: { city: 'Berlin', pop: 4.5, gdp: 1.38, tour: 1.32, slotCap: 46, fee: 720, tax: 22, annualPaxM: 25.5, trafficTier: 3, contactGates: 36, remoteStands: 28 },
  WAW: { city: 'Warsaw', pop: 3.6, gdp: 0.98, tour: 0.96, slotCap: 40, fee: 520, tax: 15, annualPaxM: 21.0, trafficTier: 3, contactGates: 27, remoteStands: 24 },
  DUS: { city: 'Dusseldorf', pop: 3.5, gdp: 1.42, tour: 0.98, slotCap: 38, fee: 690, tax: 22, annualPaxM: 20.0, trafficTier: 3, contactGates: 32, remoteStands: 24, curfew: true },
  GVA: { city: 'Geneva', pop: 1.6, gdp: 1.62, tour: 1.20, slotCap: 34, fee: 840, tax: 26, annualPaxM: 18.0, trafficTier: 3, contactGates: 24, remoteStands: 22, curfew: true },
  BUD: { city: 'Budapest', pop: 3.0, gdp: 0.94, tour: 1.24, slotCap: 34, fee: 460, tax: 14, annualPaxM: 17.0, trafficTier: 3, contactGates: 18, remoteStands: 26 },
  PRG: { city: 'Prague', pop: 2.2, gdp: 1.06, tour: 1.38, slotCap: 34, fee: 510, tax: 15, annualPaxM: 16.0, trafficTier: 3, contactGates: 24, remoteStands: 20 },
  HEL: { city: 'Helsinki', pop: 1.9, gdp: 1.38, tour: 0.92, slotCap: 36, fee: 620, tax: 19, annualPaxM: 16.0, trafficTier: 3, contactGates: 30, remoteStands: 18 },
  OTP: { city: 'Bucharest', pop: 2.3, gdp: 0.84, tour: 0.84, slotCap: 30, fee: 430, tax: 13, annualPaxM: 16.0, trafficTier: 3, contactGates: 18, remoteStands: 22 },
  HAM: { city: 'Hamburg', pop: 2.5, gdp: 1.44, tour: 1.06, slotCap: 32, fee: 660, tax: 21, annualPaxM: 15.0, trafficTier: 3, contactGates: 24, remoteStands: 20, curfew: true },
  EDI: { city: 'Edinburgh', pop: 1.3, gdp: 1.38, tour: 1.34, slotCap: 28, fee: 580, tax: 24, annualPaxM: 15.0, trafficTier: 3, contactGates: 22, remoteStands: 18 },
  LTN: { city: 'London Luton', pop: 3.2, gdp: 1.24, tour: 1.12, slotCap: 32, fee: 500, tax: 24, annualPaxM: 16.7, trafficTier: 3, contactGates: 8, remoteStands: 28 },
  BSL: { city: 'Basel', pop: 1.1, gdp: 1.56, tour: 1.06, slotCap: 22, fee: 590, tax: 19, annualPaxM: 8.9, trafficTier: 2, contactGates: 14, remoteStands: 16 },
  LCA: { city: 'Larnaca', pop: 0.8, gdp: 1.08, tour: 1.46, slotCap: 20, fee: 440, tax: 15, annualPaxM: 8.5, trafficTier: 2, contactGates: 16, remoteStands: 14 },
  BEG: { city: 'Belgrade', pop: 1.7, gdp: 0.80, tour: 0.88, slotCap: 22, fee: 410, tax: 12, annualPaxM: 8.4, trafficTier: 2, contactGates: 15, remoteStands: 16 },
  KEF: { city: 'Reykjavik', pop: 0.4, gdp: 1.48, tour: 1.52, slotCap: 22, fee: 580, tax: 18, annualPaxM: 8.3, trafficTier: 2, contactGates: 14, remoteStands: 16 },

  // Middle East, Caucasus & Central Asia
  DXB: { city: 'Dubai', pop: 6.2, gdp: 1.54, tour: 1.64, slotCap: 90, fee: 860, tax: 25, annualPaxM: 92.0, trafficTier: 3, contactGates: 132, remoteStands: 64 },
  DOH: { city: 'Doha', pop: 3.2, gdp: 1.58, tour: 1.20, slotCap: 66, fee: 780, tax: 22, annualPaxM: 52.0, trafficTier: 3, contactGates: 72, remoteStands: 44 },
  JED: { city: 'Jeddah', pop: 4.8, gdp: 1.10, tour: 1.32, slotCap: 56, fee: 560, tax: 15, annualPaxM: 49.0, trafficTier: 3, contactGates: 56, remoteStands: 38 },
  RUH: { city: 'Riyadh', pop: 7.9, gdp: 1.18, tour: 0.88, slotCap: 54, fee: 590, tax: 16, annualPaxM: 37.0, trafficTier: 3, contactGates: 48, remoteStands: 34 },
  AUH: { city: 'Abu Dhabi', pop: 3.0, gdp: 1.50, tour: 1.26, slotCap: 50, fee: 720, tax: 21, annualPaxM: 29.0, trafficTier: 3, contactGates: 46, remoteStands: 32 },
  CAI: { city: 'Cairo', pop: 19.5, gdp: 0.56, tour: 1.40, slotCap: 48, fee: 480, tax: 14, annualPaxM: 28.0, trafficTier: 3, contactGates: 40, remoteStands: 34 },
  KWI: { city: 'Kuwait City', pop: 3.2, gdp: 1.42, tour: 0.78, slotCap: 34, fee: 580, tax: 16, annualPaxM: 15.0, trafficTier: 3, contactGates: 24, remoteStands: 20 },
  TLV: { city: 'Tel Aviv', pop: 4.2, gdp: 1.36, tour: 1.18, slotCap: 36, fee: 690, tax: 21, annualPaxM: 14.0, trafficTier: 3, contactGates: 28, remoteStands: 22 },
  MCT: { city: 'Muscat', pop: 1.8, gdp: 1.18, tour: 1.14, slotCap: 30, fee: 520, tax: 15, annualPaxM: 12.8, trafficTier: 3, contactGates: 24, remoteStands: 20 },
  ALA: { city: 'Almaty', pop: 2.3, gdp: 0.86, tour: 0.84, slotCap: 28, fee: 440, tax: 12, annualPaxM: 11.4, trafficTier: 3, contactGates: 14, remoteStands: 20 },
  BAH: { city: 'Bahrain', pop: 1.5, gdp: 1.28, tour: 0.96, slotCap: 24, fee: 520, tax: 15, annualPaxM: 9.3, trafficTier: 2, contactGates: 18, remoteStands: 16 },
  AMM: { city: 'Amman', pop: 4.2, gdp: 0.64, tour: 1.08, slotCap: 24, fee: 430, tax: 13, annualPaxM: 9.0, trafficTier: 2, contactGates: 18, remoteStands: 18 },
  GYD: { city: 'Baku', pop: 2.6, gdp: 0.78, tour: 0.96, slotCap: 24, fee: 420, tax: 12, annualPaxM: 7.5, trafficTier: 2, contactGates: 16, remoteStands: 18 },
  TBS: { city: 'Tbilisi', pop: 1.3, gdp: 0.74, tour: 1.20, slotCap: 18, fee: 350, tax: 11, annualPaxM: 4.7, trafficTier: 2, contactGates: 8, remoteStands: 12 },

  // Africa
  JNB: { city: 'Johannesburg', pop: 6.4, gdp: 0.74, tour: 1.04, slotCap: 46, fee: 580, tax: 17, annualPaxM: 18.0, trafficTier: 3, contactGates: 36, remoteStands: 28 },
  ADD: { city: 'Addis Ababa', pop: 5.5, gdp: 0.38, tour: 0.66, slotCap: 40, fee: 380, tax: 12, annualPaxM: 15.0, trafficTier: 3, contactGates: 24, remoteStands: 28 },
  CMN: { city: 'Casablanca', pop: 4.4, gdp: 0.62, tour: 1.16, slotCap: 36, fee: 420, tax: 13, annualPaxM: 10.5, trafficTier: 3, contactGates: 22, remoteStands: 24 },
  CPT: { city: 'Cape Town', pop: 4.8, gdp: 0.76, tour: 1.40, slotCap: 34, fee: 520, tax: 16, annualPaxM: 10.4, trafficTier: 3, contactGates: 18, remoteStands: 20 },
  NBO: { city: 'Nairobi', pop: 5.5, gdp: 0.46, tour: 1.12, slotCap: 30, fee: 440, tax: 14, annualPaxM: 8.5, trafficTier: 2, contactGates: 16, remoteStands: 20 },
  ALG: { city: 'Algiers', pop: 3.9, gdp: 0.62, tour: 0.70, slotCap: 28, fee: 390, tax: 11, annualPaxM: 8.5, trafficTier: 2, contactGates: 18, remoteStands: 18 },
  LOS: { city: 'Lagos', pop: 15.6, gdp: 0.44, tour: 0.52, slotCap: 32, fee: 460, tax: 14, annualPaxM: 7.5, trafficTier: 2, contactGates: 16, remoteStands: 22 },
  TUN: { city: 'Tunis', pop: 2.5, gdp: 0.60, tour: 1.24, slotCap: 24, fee: 370, tax: 12, annualPaxM: 7.0, trafficTier: 2, contactGates: 12, remoteStands: 16 },
  ACC: { city: 'Accra', pop: 2.7, gdp: 0.46, tour: 0.70, slotCap: 18, fee: 360, tax: 12, annualPaxM: 3.3, trafficTier: 2, contactGates: 8, remoteStands: 12 },
  DAR: { city: 'Dar es Salaam', pop: 7.4, gdp: 0.42, tour: 1.18, slotCap: 18, fee: 350, tax: 12, annualPaxM: 3.0, trafficTier: 2, contactGates: 6, remoteStands: 12 },

  // North & South America
  ATL: { city: 'Atlanta', pop: 6.5, gdp: 1.42, tour: 0.98, slotCap: 108, fee: 820, tax: 22, annualPaxM: 108.0, trafficTier: 3, contactGates: 192, remoteStands: 40 },
  DFW: { city: 'Dallas', pop: 7.9, gdp: 1.44, tour: 0.94, slotCap: 92, fee: 840, tax: 22, annualPaxM: 85.0, trafficTier: 3, contactGates: 171, remoteStands: 36 },
  DEN: { city: 'Denver', pop: 3.4, gdp: 1.48, tour: 1.20, slotCap: 88, fee: 780, tax: 22, annualPaxM: 82.0, trafficTier: 3, contactGates: 146, remoteStands: 32 },
  ORD: { city: 'Chicago', pop: 9.6, gdp: 1.48, tour: 1.06, slotCap: 90, fee: 960, tax: 26, annualPaxM: 80.0, trafficTier: 3, contactGates: 191, remoteStands: 36 },
  LAX: { city: 'Los Angeles', pop: 13.4, gdp: 1.56, tour: 1.48, slotCap: 84, fee: 1080, tax: 28, annualPaxM: 76.0, trafficTier: 3, contactGates: 146, remoteStands: 40 },
  JFK: { city: 'New York', pop: 19.6, gdp: 1.64, tour: 1.52, slotCap: 78, fee: 1260, tax: 34, annualPaxM: 63.0, trafficTier: 3, contactGates: 128, remoteStands: 38 },
  CLT: { city: 'Charlotte', pop: 2.8, gdp: 1.42, tour: 0.92, slotCap: 72, fee: 760, tax: 20, annualPaxM: 58.0, trafficTier: 3, contactGates: 115, remoteStands: 24 },
  LAS: { city: 'Las Vegas', pop: 2.4, gdp: 1.38, tour: 1.68, slotCap: 70, fee: 780, tax: 22, annualPaxM: 58.0, trafficTier: 3, contactGates: 110, remoteStands: 24 },
  MCO: { city: 'Orlando', pop: 2.8, gdp: 1.36, tour: 1.72, slotCap: 68, fee: 760, tax: 22, annualPaxM: 57.0, trafficTier: 3, contactGates: 108, remoteStands: 26 },
  MIA: { city: 'Miami', pop: 6.4, gdp: 1.40, tour: 1.56, slotCap: 68, fee: 860, tax: 25, annualPaxM: 56.0, trafficTier: 3, contactGates: 131, remoteStands: 32 },
  SFO: { city: 'San Francisco', pop: 7.8, gdp: 1.68, tour: 1.34, slotCap: 64, fee: 1050, tax: 28, annualPaxM: 52.0, trafficTier: 3, contactGates: 115, remoteStands: 26 },
  SEA: { city: 'Seattle', pop: 4.1, gdp: 1.56, tour: 1.18, slotCap: 62, fee: 860, tax: 24, annualPaxM: 52.0, trafficTier: 3, contactGates: 100, remoteStands: 24 },
  PHX: { city: 'Phoenix', pop: 5.0, gdp: 1.38, tour: 1.24, slotCap: 64, fee: 740, tax: 20, annualPaxM: 52.0, trafficTier: 3, contactGates: 116, remoteStands: 22 },
  EWR: { city: 'Newark', pop: 11.2, gdp: 1.58, tour: 1.18, slotCap: 62, fee: 1080, tax: 30, annualPaxM: 49.0, trafficTier: 3, contactGates: 114, remoteStands: 28 },
  YYZ: { city: 'Toronto', pop: 6.5, gdp: 1.38, tour: 1.08, slotCap: 58, fee: 880, tax: 27, annualPaxM: 46.0, trafficTier: 3, contactGates: 106, remoteStands: 30 },
  MEX: { city: 'Mexico City', pop: 21.8, gdp: 0.78, tour: 1.22, slotCap: 58, fee: 620, tax: 18, annualPaxM: 45.0, trafficTier: 3, contactGates: 62, remoteStands: 38 },
  BOG: { city: 'Bogota', pop: 11.4, gdp: 0.60, tour: 0.98, slotCap: 52, fee: 520, tax: 16, annualPaxM: 45.0, trafficTier: 3, contactGates: 48, remoteStands: 32 },
  BOS: { city: 'Boston', pop: 4.9, gdp: 1.60, tour: 1.26, slotCap: 54, fee: 920, tax: 26, annualPaxM: 43.0, trafficTier: 3, contactGates: 102, remoteStands: 24 },
  GRU: { city: 'Sao Paulo', pop: 22.0, gdp: 0.76, tour: 0.98, slotCap: 56, fee: 690, tax: 19, annualPaxM: 43.0, trafficTier: 3, contactGates: 56, remoteStands: 40 },
  IAD: { city: 'Washington Dulles', pop: 6.4, gdp: 1.56, tour: 1.20, slotCap: 48, fee: 890, tax: 24, annualPaxM: 27.0, trafficTier: 3, contactGates: 96, remoteStands: 24 },
  YVR: { city: 'Vancouver', pop: 2.9, gdp: 1.42, tour: 1.32, slotCap: 44, fee: 780, tax: 24, annualPaxM: 26.0, trafficTier: 3, contactGates: 68, remoteStands: 20 },
  SCL: { city: 'Santiago', pop: 7.1, gdp: 0.84, tour: 1.08, slotCap: 42, fee: 560, tax: 16, annualPaxM: 26.0, trafficTier: 3, contactGates: 44, remoteStands: 24 },
  LIM: { city: 'Lima', pop: 11.0, gdp: 0.58, tour: 1.14, slotCap: 42, fee: 510, tax: 15, annualPaxM: 24.0, trafficTier: 3, contactGates: 32, remoteStands: 26 },
  YUL: { city: 'Montreal', pop: 4.3, gdp: 1.36, tour: 1.18, slotCap: 40, fee: 760, tax: 24, annualPaxM: 22.0, trafficTier: 3, contactGates: 56, remoteStands: 20 },
  PTY: { city: 'Panama City', pop: 2.4, gdp: 0.88, tour: 1.18, slotCap: 38, fee: 540, tax: 16, annualPaxM: 19.0, trafficTier: 3, contactGates: 42, remoteStands: 18 },
  SAN: { city: 'San Diego', pop: 3.3, gdp: 1.48, tour: 1.32, slotCap: 38, fee: 790, tax: 22, annualPaxM: 24.2, trafficTier: 3, contactGates: 51, remoteStands: 14, curfew: true },
  EZE: { city: 'Buenos Aires', pop: 15.3, gdp: 0.68, tour: 1.18, slotCap: 38, fee: 610, tax: 18, annualPaxM: 12.0, trafficTier: 3, contactGates: 28, remoteStands: 24 },

  // Asia-Pacific & Oceania
  HND: { city: 'Tokyo Haneda', pop: 36.0, gdp: 1.44, tour: 1.52, slotCap: 88, fee: 1090, tax: 29, annualPaxM: 86.0, trafficTier: 3, contactGates: 96, remoteStands: 48, curfew: true },
  PVG: { city: 'Shanghai', pop: 27.0, gdp: 1.22, tour: 1.18, slotCap: 84, fee: 820, tax: 22, annualPaxM: 80.0, trafficTier: 3, contactGates: 118, remoteStands: 62 },
  CAN: { city: 'Guangzhou', pop: 16.5, gdp: 1.16, tour: 1.06, slotCap: 82, fee: 760, tax: 20, annualPaxM: 77.0, trafficTier: 3, contactGates: 110, remoteStands: 58 },
  DEL: { city: 'Delhi', pop: 30.0, gdp: 0.58, tour: 0.98, slotCap: 80, fee: 580, tax: 16, annualPaxM: 77.0, trafficTier: 3, contactGates: 96, remoteStands: 54 },
  ICN: { city: 'Seoul', pop: 25.0, gdp: 1.34, tour: 1.28, slotCap: 76, fee: 820, tax: 22, annualPaxM: 71.0, trafficTier: 3, contactGates: 108, remoteStands: 44 },
  PEK: { city: 'Beijing', pop: 21.5, gdp: 1.12, tour: 1.12, slotCap: 78, fee: 780, tax: 21, annualPaxM: 67.0, trafficTier: 3, contactGates: 112, remoteStands: 52 },
  SIN: { city: 'Singapore', pop: 5.9, gdp: 1.62, tour: 1.46, slotCap: 78, fee: 920, tax: 26, annualPaxM: 67.0, trafficTier: 3, contactGates: 92, remoteStands: 48 },
  BKK: { city: 'Bangkok', pop: 11.4, gdp: 0.72, tour: 1.62, slotCap: 72, fee: 560, tax: 18, annualPaxM: 60.0, trafficTier: 3, contactGates: 72, remoteStands: 50 },
  KUL: { city: 'Kuala Lumpur', pop: 8.4, gdp: 0.80, tour: 1.28, slotCap: 68, fee: 490, tax: 14, annualPaxM: 57.0, trafficTier: 3, contactGates: 78, remoteStands: 44 },
  BOM: { city: 'Mumbai', pop: 21.0, gdp: 0.60, tour: 0.94, slotCap: 64, fee: 560, tax: 16, annualPaxM: 55.0, trafficTier: 3, contactGates: 52, remoteStands: 42 },
  CGK: { city: 'Jakarta', pop: 11.6, gdp: 0.58, tour: 1.02, slotCap: 64, fee: 450, tax: 13, annualPaxM: 54.0, trafficTier: 3, contactGates: 62, remoteStands: 44 },
  HKG: { city: 'Hong Kong', pop: 7.5, gdp: 1.48, tour: 1.34, slotCap: 70, fee: 940, tax: 26, annualPaxM: 53.0, trafficTier: 3, contactGates: 78, remoteStands: 44 },
  MNL: { city: 'Manila', pop: 14.4, gdp: 0.54, tour: 1.06, slotCap: 56, fee: 460, tax: 14, annualPaxM: 50.0, trafficTier: 3, contactGates: 48, remoteStands: 38 },
  TPE: { city: 'Taipei', pop: 7.1, gdp: 1.30, tour: 1.18, slotCap: 56, fee: 740, tax: 20, annualPaxM: 45.0, trafficTier: 3, contactGates: 52, remoteStands: 32 },
  SGN: { city: 'Ho Chi Minh', pop: 9.2, gdp: 0.56, tour: 1.30, slotCap: 50, fee: 460, tax: 14, annualPaxM: 41.0, trafficTier: 3, contactGates: 32, remoteStands: 38 },
  SYD: { city: 'Sydney', pop: 5.5, gdp: 1.48, tour: 1.42, slotCap: 54, fee: 920, tax: 28, annualPaxM: 41.0, trafficTier: 3, contactGates: 58, remoteStands: 28, curfew: true },
  BLR: { city: 'Bengaluru', pop: 13.6, gdp: 0.62, tour: 0.90, slotCap: 52, fee: 500, tax: 15, annualPaxM: 40.0, trafficTier: 3, contactGates: 44, remoteStands: 34 },
  NRT: { city: 'Tokyo Narita', pop: 22.0, gdp: 1.40, tour: 1.40, slotCap: 56, fee: 940, tax: 25, annualPaxM: 39.0, trafficTier: 3, contactGates: 68, remoteStands: 34 },
  MEL: { city: 'Melbourne', pop: 5.2, gdp: 1.44, tour: 1.24, slotCap: 48, fee: 840, tax: 25, annualPaxM: 35.0, trafficTier: 3, contactGates: 50, remoteStands: 24 },
  AKL: { city: 'Auckland', pop: 1.8, gdp: 1.34, tour: 1.38, slotCap: 34, fee: 720, tax: 21, annualPaxM: 19.0, trafficTier: 3, contactGates: 28, remoteStands: 18 },
};

function resolveRegion(cont: string, isoC: string): RegionCode {
  if (cont === 'EU' || isoC === 'TR') return 'EU';
  if (cont === 'AS') return 'AS';
  if (cont === 'NA') return 'NA';
  if (cont === 'SA') return 'SA';
  if (cont === 'OC') return 'OC';
  return 'AF';
}

function defaultClimate(lat: number): ClimateZone {
  if (lat < -10) return 'south';
  if (Math.abs(lat) < 23) return 'trop';
  if (Math.abs(lat) > 55) return 'nordic';
  return 'temp';
}

function hydrateAirports(): {
  airports: Airport[];
  airportRecord: Record<string, Airport>;
  airportMap: Map<string, Airport>;
} {
  const airports: Airport[] = [];
  const airportRecord: Record<string, Airport> = {};
  const airportMap = new Map<string, Airport>();

  for (let i = 0; i < RAW_AIRPORTS.length; i++) {
    const r = RAW_AIRPORTS[i];
    const [code, name, city, isoC, cont, lat, lon, tier, rwM] = r;
    const cm: CountryMeta = COUNTRY_META[isoC] ?? {
      gdp: 0.65,
      tour: 0.82,
      cur: 'USD',
      clim: defaultClimate(lat),
    };
    const ov = HUB_OVERRIDES[code];
    const jitter = (hashStr(code) % 100) / 100;
    // STRICT non-random traffic tiers: un-overridden airports can NEVER become High Traffic (tier 3)!
    const trafficTier: TrafficTier = ov ? ov.trafficTier : (tier === 1 ? 2 : 1);
    const pop = ov
      ? ov.pop
      : (tier === 1 ? 1.2 + jitter * 1.6 : (tier === 2 ? 0.35 + jitter * 0.95 : 0.10 + jitter * 0.30));
    const annualPaxM = ov
      ? ov.annualPaxM
      : (tier === 1
          ? Math.round((2.1 + jitter * 3.8) * 10) / 10
          : (tier === 2
              ? Math.round((0.25 + jitter * 1.45) * 10) / 10
              : Math.round((0.04 + jitter * 0.25) * 100) / 100));
    const contactGates = ov
      ? ov.contactGates
      : (trafficTier === 2 ? Math.round(6 + jitter * 10) : (tier === 2 ? Math.round(1 + jitter * 4) : 0));
    const remoteStands = ov
      ? ov.remoteStands
      : (trafficTier === 2 ? Math.round(10 + jitter * 12) : Math.round(4 + jitter * 8));
    const effectiveTier: TrafficTier = ov
      ? (ov.trafficTier === 3 ? 1 : (ov.trafficTier === 2 ? 2 : 3))
      : tier;

    const ap: Airport = {
      code,
      name,
      city: ov?.city ?? city,
      country: isoC,
      region: resolveRegion(cont, isoC),
      lat,
      lon,
      tier: effectiveTier,
      trafficTier,
      annualPaxM,
      contactGates,
      remoteStands,
      curfew: !!ov?.curfew,
      runwayM: rwM,
      pop: Math.round(pop * 10) / 10,
      gdp: ov ? ov.gdp : cm.gdp,
      tourism: ov ? ov.tour : cm.tour,
      currency: cm.cur,
      climate: cm.clim,
      slotCap: ov ? ov.slotCap : (trafficTier === 2 ? Math.round(18 + jitter * 10) : (tier === 2 ? 12 : 7)),
      landingFee: ov
        ? ov.fee
        : Math.round((trafficTier === 2 ? 420 : (tier === 2 ? 260 : 140)) * (0.7 + cm.gdp * 0.35)),
      slotFee: ov
        ? Math.round(ov.fee * 0.42)
        : Math.round((trafficTier === 2 ? 165 : (tier === 2 ? 85 : 35)) * (0.65 + cm.gdp * 0.4)),
      taxPerPax: ov
        ? ov.tax
        : Math.round((trafficTier === 2 ? 12 : 8) * (0.7 + cm.gdp * 0.4)),
    };
    airports.push(ap);
    airportRecord[code] = ap;
    airportMap.set(code, ap);
  }

  return { airports, airportRecord, airportMap };
}

const hydrated = hydrateAirports();

export const AIRPORTS: readonly Airport[] = hydrated.airports;
export const AIRPORT_MAP: Readonly<Record<string, Airport>> = hydrated.airportRecord;
export const AIRPORT_LOOKUP: ReadonlyMap<string, Airport> = hydrated.airportMap;

export function getAirportByCode(code: string): Airport | undefined {
  return AIRPORT_LOOKUP.get(code.toUpperCase());
}

export const TOP_HUBS: readonly Airport[] = AIRPORTS.slice()
  .sort((a, b) => {
    if (b.annualPaxM !== a.annualPaxM) return b.annualPaxM - a.annualPaxM;
    return b.pop * b.gdp - a.pop * a.gdp;
  })
  .slice(0, 220);

export const WAVES: readonly WaveDef[] = [
  { id: 'morning', depHour: 7,  key: 'waveMorning', curfewSafe: true },
  { id: 'midday',  depHour: 13, key: 'waveMidday',  curfewSafe: true },
  { id: 'evening', depHour: 18, key: 'waveEvening', curfewSafe: true },
  { id: 'night',   depHour: 23, key: 'waveNight',   curfewSafe: false },
];

export const DIRECTORS: readonly DirectorDef[] = [
  { id: 'vp_pricing', key: 'dirPricing', monthlySalary: 48000, autoFlag: 'autoPricing' },
  { id: 'vp_maint',   key: 'dirMaint',   monthlySalary: 42000, autoFlag: 'autoMaint' },
  { id: 'vp_ops',     key: 'dirOps',     monthlySalary: 44000, autoFlag: 'autoCrew' },
  { id: 'vp_fuel',    key: 'dirFuel',    monthlySalary: 52000, autoFlag: 'autoHedge' },
];

export const FFP_TIERS: readonly FfpTierDef[] = [
  { id: 'none',   setupCost: 0,       dailyOpCost: 0,    bizBoost: 0,    milesRevPerMember: 0 },
  { id: 'basic',  setupCost: 450000,  dailyOpCost: 1200, bizBoost: 0.12, milesRevPerMember: 0.08 },
  { id: 'silver', setupCost: 1400000, dailyOpCost: 3400, bizBoost: 0.24, milesRevPerMember: 0.16 },
  { id: 'elite',  setupCost: 3200000, dailyOpCost: 7500, bizBoost: 0.38, milesRevPerMember: 0.28 },
];

export const CURRENCIES: readonly CurrencyDef[] = [
  { code: 'EUR', base: 0.92, vol: 0.012 },
  { code: 'GBP', base: 0.79, vol: 0.013 },
  { code: 'TRY', base: 34.50, vol: 0.032 },
  { code: 'CHF', base: 0.88, vol: 0.010 },
  { code: 'JPY', base: 152.0, vol: 0.020 },
  { code: 'CNY', base: 7.22, vol: 0.010 },
  { code: 'AED', base: 3.67, vol: 0.001 },
  { code: 'CAD', base: 1.38, vol: 0.011 },
  { code: 'BRL', base: 5.65, vol: 0.028 },
  { code: 'INR', base: 84.1, vol: 0.012 },
  { code: 'SGD', base: 1.34, vol: 0.009 },
  { code: 'AUD', base: 1.52, vol: 0.015 },
];

export const CRISES: readonly CrisisDef[] = [
  {
    id: 'ash_cloud', icon: 'warn', region: 'EU',
    trTitle: 'Volkanik Kül Bulutu', enTitle: 'Volcanic Ash Cloud',
    trDesc: 'Kuzey Avrupa hava sahasında kül bulutu tespit edildi. Uçuş güvenliği riski nedeniyle rotalarınızda gecikme ve iptaller yaşanabilir.',
    enDesc: 'Volcanic ash detected over Northern Europe. Risk of route delays and diversions.',
    choices: [
      { id: 'reroute', tr: 'Güney koridordan dolan (-$85K, OTP korunur)', en: 'Reroute south (-$85K, keeps OTP)', cash: -85000, rep: 0.02, delayBoost: 0, demandDays: 5, demandMult: 0.94 },
      { id: 'cancel', tr: 'Riskli uçuşları durdur (-$160K tazminat, güvenli)', en: 'Ground affected flights (-$160K comp, safe)', cash: -160000, rep: 0.04, delayBoost: -0.02, demandDays: 4, demandMult: 0.85 },
      { id: 'wait', tr: 'Normal planla devam et (Bedava, rötar & itibar riski)', en: 'Continue as planned (Free, delay & PR risk)', cash: 0, rep: -0.06, delayBoost: 0.25, demandDays: 6, demandMult: 0.90 },
    ],
  },
  {
    id: 'crew_strike', icon: 'warn', region: null,
    trTitle: 'Kabin Ekibi Grev Uyarısı', enTitle: 'Cabin Crew Strike Alert',
    trDesc: 'Sendika maaş iyileştirmesi talep ediyor. Uzlaşı sağlanmazsa seferlerin aksama ihtimali yüksek.',
    enDesc: 'Union demands wage adjustments. Risk of flight disruptions.',
    choices: [
      { id: 'settle', tr: 'Talebi kabul et (-$140K, ekip memnuniyeti artar)', en: 'Accept raise (-$140K, morale boost)', cash: -140000, rep: 0.04, delayBoost: -0.04, demandDays: 5, demandMult: 1.02 },
      { id: 'temp_crew', tr: 'Geçici yedek ekip kirala (-$65K, hafif rötar)', en: 'Hire temp reserve crew (-$65K, minor delay)', cash: -65000, rep: -0.01, delayBoost: 0.08, demandDays: 4, demandMult: 0.96 },
      { id: 'refuse', tr: 'Reddet (Bedava, ağır rötar & itibar kaybı)', en: 'Refuse (Free, heavy delays & PR hit)', cash: 0, rep: -0.08, delayBoost: 0.30, demandDays: 6, demandMult: 0.86 },
    ],
  },
  {
    id: 'viral_pr', icon: 'warn', region: null,
    trTitle: 'Viral Sosyal Medya Krizi', enTitle: 'Viral Social Media Storm',
    trDesc: 'Bir yolcunun gecikme ve bagaj videosu milyonlarca görüntülendi. Hızlı PR hamlesi gerekiyor.',
    enDesc: 'A passenger video about a lost bag went viral. Fast PR action needed.',
    choices: [
      { id: 'apologize', tr: 'Kamuoyu özrü + mil kampanyası (-$55K)', en: 'Apologize + free miles (-$55K)', cash: -55000, rep: 0.05, delayBoost: 0, demandDays: 6, demandMult: 1.05 },
      { id: 'refund', tr: 'Tüm yolculara tazminat çeki (-$90K, büyük güven)', en: 'Issue vouchers (-$90K, strong trust)', cash: -90000, rep: 0.08, delayBoost: 0, demandDays: 7, demandMult: 1.08 },
      { id: 'ignore', tr: 'Sessiz kal (Bedava, itibar düşüşü)', en: 'Ignore (Free, reputation drop)', cash: 0, rep: -0.09, delayBoost: 0, demandDays: 7, demandMult: 0.88 },
    ],
  },
  {
    id: 'bird_strike', icon: 'warn', region: null,
    trTitle: 'Kuş Çarpması Vakası', enTitle: 'Bird Strike Incident',
    trDesc: 'Kalkış sonrası bir uçağınızın motoruna kuş sürüsü çarptı. Teknik inceleme gerekiyor.',
    enDesc: 'A flock struck an engine after takeoff. Inspection required.',
    choices: [
      { id: 'express', tr: 'Hızlı OEM onarım (-$95K, 0 gün bekleme)', en: 'Express OEM repair (-$95K, zero downtime)', cash: -95000, rep: 0.01, delayBoost: 0, demandDays: 2, demandMult: 1.0 },
      { id: 'standard', tr: 'Standart bakım (-$38K, hafif gecikmeler)', en: 'Standard check (-$38K, minor delays)', cash: -38000, rep: -0.02, delayBoost: 0.14, demandDays: 4, demandMult: 0.96 },
    ],
  },
  {
    id: 'fuel_squeeze', icon: 'warn', region: null,
    trTitle: 'Rafineri Arz Kesintisi', enTitle: 'Refinery Supply Disruption',
    trDesc: 'Büyük bir rafinerideki arıza Jet-A1 spot fiyatlarını geçici olarak sıçrattı.',
    enDesc: 'A refinery outage caused a temporary Jet-A1 spot spike.',
    choices: [
      { id: 'spot_buy', tr: 'Spot piyasadan devam et (Yüksek yakıt riski)', en: 'Ride out spot prices', cash: 0, rep: 0, fuelMult: 1.18, demandDays: 8, demandMult: 0.98 },
      { id: 'reserve_fuel', tr: 'Acil rezerv yakıt anlaşması (-$110K, sabit fiyat)', en: 'Emergency fuel reserve (-$110K, stabilized)', cash: -110000, rep: 0.01, fuelMult: 0.96, demandDays: 8, demandMult: 1.0 },
    ],
  },
];

export const LOCAL_EVENTS: readonly LocalEventDef[] = [
  { region: 'EU', mult: 1.24, days: 10, tr: "Akdeniz'de yaz erken başladı: sahil rotalarında talep %24 arttı.", en: 'Early Mediterranean summer: coastal demand up +24%.' },
  { region: 'EU', mult: 1.18, days: 8,  tr: 'Avrupa Şampiyonası & festivaller bölgesel talebi %18 yükseltti.', en: 'European finals & festivals boost regional demand +18%.' },
  { region: 'AS', mult: 1.22, days: 10, tr: 'Asya teknoloji fuarı Business talebini +%22 artırdı.', en: 'Asian tech expo boosts Business demand by +22%.' },
  { region: 'NA', mult: 1.20, days: 9,  tr: 'Kuzey Amerika tatil dönemi uçuşları +%20 canlandırdı.', en: 'North American holiday travel surges +20%.' },
  { region: null, mult: 1.12, days: 7,  tr: 'Küresel turizm kampanyası ekonomi talebini +%12 artırdı.', en: 'Global tourism campaign lifts leisure demand by +12%.' },
  { region: null, mult: 0.90, days: 8,  tr: 'Küresel enflasyon endişeleri tatil talebini -%10 gevşetti.', en: 'Inflation fears soften leisure demand by -10%.' },
];

export const LIVERY_PATTERNS: readonly LiveryPatternDef[] = [
  { id: 'stripe',          tr: 'Klasik Çizgi',      en: 'Classic Cheatline' },
  { id: 'wave',            tr: 'Modern Dalga',      en: 'Modern Wave' },
  { id: 'chevron',         tr: 'Kuyruk Şerit',      en: 'Tail Chevron' },
  { id: 'minimal',         tr: 'Minimalist Euro',   en: 'Minimalist Euro' },
  { id: 'belly_paint',     tr: 'Alt Gövde Boyalı',  en: 'Painted Belly' },
  { id: 'retro_cheatline', tr: 'Retro Çift Şerit',  en: 'Retro Cheatline' },
  { id: 'ribbon',          tr: 'Akıcı Kurdele',     en: 'Sweeping Ribbon' },
];

export const BRAND_COLORS: readonly string[] = [
  '#1d4f91', '#1c7c54', '#b83232', '#b4690e', '#4b5563', '#0f766e', '#6d28d9', '#9f1239',
];

export const FEATURED_HUBS: readonly string[] = [
  'IST', 'SAW', 'ESB', 'AYT', 'LHR', 'FRA', 'DXB', 'JFK', 'SIN', 'HND',
];

export const MILESTONES: readonly MilestoneDef[] = [
  { id: 'first_route',      reward: 150000, key: 'msFirstRoute' },
  { id: 'fleet_5',          reward: 350000, key: 'msFleet5' },
  { id: 'intercontinental', reward: 400000, key: 'msIntercont' },
  { id: 'hub_architect',    reward: 300000, key: 'msHubArch' },
  { id: 'rating_45',        reward: 450000, key: 'msRating45' },
  { id: 'weekly_1m',        reward: 600000, key: 'msWeekly1m' },
  { id: 'top_10',           reward: 750000, key: 'msTop10' },
];

export const METRO_GROUPS: readonly (readonly string[])[] = [
  ['IST', 'SAW'],
  ['LHR', 'LGW', 'STN', 'LTN', 'LCY'],
  ['CDG', 'ORY'],
  ['JFK', 'EWR', 'LGA'],
  ['HND', 'NRT'],
  ['PEK', 'PKX'],
  ['PVG', 'SHA'],
  ['DXB', 'AUH'],
  ['FCO', 'CIA'],
  ['MXP', 'LIN', 'BGY'],
];

/**
 * Real-world High-Speed Rail (HSR) corridors (< 750 km) competing directly with short-haul aviation.
 */
export const HSR_CORRIDORS: readonly HsrCorridor[] = [
  // Europe
  { from: 'CDG', to: 'BRU', railMinutes: 82,  railFareUsd: 68,  railFreqPerDay: 24, distanceKm: 251, name: 'Eurostar Red (Thalys)' },
  { from: 'ORY', to: 'BRU', railMinutes: 98,  railFareUsd: 65,  railFreqPerDay: 20, distanceKm: 266, name: 'Eurostar Red (Thalys)' },
  { from: 'CDG', to: 'LYS', railMinutes: 118, railFareUsd: 72,  railFreqPerDay: 26, distanceKm: 390, name: 'TGV INOUI' },
  { from: 'CDG', to: 'LHR', railMinutes: 137, railFareUsd: 115, railFreqPerDay: 18, distanceKm: 348, name: 'Eurostar Channel Tunnel' },
  { from: 'CDG', to: 'AMS', railMinutes: 198, railFareUsd: 95,  railFreqPerDay: 14, distanceKm: 398, name: 'Eurostar Red' },
  { from: 'CDG', to: 'FRA', railMinutes: 230, railFareUsd: 98,  railFreqPerDay: 10, distanceKm: 448, name: 'TGV / ICE' },
  { from: 'CDG', to: 'MRS', railMinutes: 185, railFareUsd: 88,  railFreqPerDay: 16, distanceKm: 628, name: 'TGV Méditerranée' },
  { from: 'CDG', to: 'GVA', railMinutes: 192, railFareUsd: 92,  railFreqPerDay: 10, distanceKm: 405, name: 'TGV Lyria' },
  { from: 'AMS', to: 'BRU', railMinutes: 110, railFareUsd: 54,  railFreqPerDay: 28, distanceKm: 158, name: 'Eurostar / IC Direct' },
  { from: 'LHR', to: 'MAN', railMinutes: 128, railFareUsd: 74,  railFreqPerDay: 32, distanceKm: 244, name: 'Avanti West Coast' },
  { from: 'LHR', to: 'EDI', railMinutes: 265, railFareUsd: 96,  railFreqPerDay: 22, distanceKm: 534, name: 'LNER Azuma' },
  { from: 'MAD', to: 'BCN', railMinutes: 150, railFareUsd: 58,  railFreqPerDay: 38, distanceKm: 483, name: 'AVE / Iryo / Ouigo' },
  { from: 'MAD', to: 'SVQ', railMinutes: 155, railFareUsd: 48,  railFreqPerDay: 24, distanceKm: 395, name: 'AVE / Iryo' },
  { from: 'MAD', to: 'AGP', railMinutes: 165, railFareUsd: 52,  railFreqPerDay: 20, distanceKm: 430, name: 'AVE' },
  { from: 'MAD', to: 'VLC', railMinutes: 110, railFareUsd: 38,  railFreqPerDay: 26, distanceKm: 285, name: 'AVE / Avlo' },
  { from: 'FCO', to: 'MXP', railMinutes: 179, railFareUsd: 62,  railFreqPerDay: 36, distanceKm: 511, name: 'Frecciarossa / Italo' },
  { from: 'FCO', to: 'LIN', railMinutes: 175, railFareUsd: 62,  railFreqPerDay: 36, distanceKm: 474, name: 'Frecciarossa / Italo' },
  { from: 'FCO', to: 'NAP', railMinutes: 70,  railFareUsd: 34,  railFreqPerDay: 32, distanceKm: 189, name: 'Frecciarossa' },
  { from: 'FCO', to: 'VCE', railMinutes: 225, railFareUsd: 68,  railFreqPerDay: 18, distanceKm: 413, name: 'Frecciarossa' },
  { from: 'FRA', to: 'MUC', railMinutes: 195, railFareUsd: 66,  railFreqPerDay: 24, distanceKm: 299, name: 'DB ICE' },
  { from: 'FRA', to: 'CGN', railMinutes: 64,  railFareUsd: 44,  railFreqPerDay: 34, distanceKm: 137, name: 'DB ICE Sprinter' },
  { from: 'FRA', to: 'BER', railMinutes: 235, railFareUsd: 78,  railFreqPerDay: 18, distanceKm: 432, name: 'DB ICE Sprinter' },
  { from: 'FRA', to: 'ZRH', railMinutes: 240, railFareUsd: 82,  railFreqPerDay: 14, distanceKm: 285, name: 'DB ICE' },
  { from: 'FRA', to: 'BRU', railMinutes: 185, railFareUsd: 74,  railFreqPerDay: 10, distanceKm: 306, name: 'DB ICE' },
  { from: 'VIE', to: 'BUD', railMinutes: 162, railFareUsd: 38,  railFreqPerDay: 16, distanceKm: 205, name: 'Railjet' },
  { from: 'WAW', to: 'KRK', railMinutes: 140, railFareUsd: 36,  railFreqPerDay: 18, distanceKm: 245, name: 'PKP Pendolino' },
  // Turkey
  { from: 'IST', to: 'ESB', railMinutes: 255, railFareUsd: 26,  railFreqPerDay: 18, distanceKm: 362, name: 'TCDD YHT' },
  { from: 'SAW', to: 'ESB', railMinutes: 230, railFareUsd: 24,  railFreqPerDay: 18, distanceKm: 318, name: 'TCDD YHT' },
  { from: 'ESB', to: 'KYA', railMinutes: 108, railFareUsd: 16,  railFreqPerDay: 16, distanceKm: 215, name: 'TCDD YHT' },
  { from: 'IST', to: 'KYA', railMinutes: 295, railFareUsd: 32,  railFreqPerDay: 8,  distanceKm: 486, name: 'TCDD YHT' },
  { from: 'IST', to: 'KCO', railMinutes: 75,  railFareUsd: 12,  railFreqPerDay: 16, distanceKm: 95,  name: 'TCDD YHT' },
  // Asia
  { from: 'HND', to: 'NGO', railMinutes: 98,  railFareUsd: 78,  railFreqPerDay: 64, distanceKm: 268, name: 'Tokaido Shinkansen' },
  { from: 'HND', to: 'KIX', railMinutes: 150, railFareUsd: 104, railFreqPerDay: 60, distanceKm: 428, name: 'Tokaido Shinkansen' },
  { from: 'HND', to: 'ITM', railMinutes: 148, railFareUsd: 102, railFreqPerDay: 60, distanceKm: 403, name: 'Tokaido Shinkansen' },
  { from: 'HND', to: 'FUK', railMinutes: 300, railFareUsd: 156, railFreqPerDay: 24, distanceKm: 882, name: 'Tokaido-Sanyo Shinkansen' },
  { from: 'NRT', to: 'NGO', railMinutes: 155, railFareUsd: 92,  railFreqPerDay: 30, distanceKm: 310, name: 'N\'EX + Shinkansen' },
  { from: 'PEK', to: 'PVG', railMinutes: 268, railFareUsd: 84,  railFreqPerDay: 42, distanceKm: 1098, name: 'Fuxing CR400' },
  { from: 'PEK', to: 'SHA', railMinutes: 265, railFareUsd: 82,  railFreqPerDay: 42, distanceKm: 1075, name: 'Fuxing CR400' },
  { from: 'PVG', to: 'HGH', railMinutes: 55,  railFareUsd: 22,  railFreqPerDay: 48, distanceKm: 166, name: 'CRH G-Series' },
  { from: 'SHA', to: 'HGH', railMinutes: 45,  railFareUsd: 18,  railFreqPerDay: 56, distanceKm: 148, name: 'CRH G-Series' },
  { from: 'PVG', to: 'NKG', railMinutes: 72,  railFareUsd: 28,  railFreqPerDay: 44, distanceKm: 280, name: 'CRH G-Series' },
  { from: 'CAN', to: 'HKG', railMinutes: 52,  railFareUsd: 32,  railFreqPerDay: 48, distanceKm: 136, name: 'Vibrant Express HSR' },
  { from: 'CAN', to: 'SZX', railMinutes: 36,  railFareUsd: 16,  railFreqPerDay: 60, distanceKm: 98,  name: 'CRH G-Series' },
  { from: 'ICN', to: 'PUS', railMinutes: 165, railFareUsd: 48,  railFreqPerDay: 36, distanceKm: 334, name: 'KTX Gyeongbu' },
  { from: 'TPE', to: 'KHH', railMinutes: 96,  railFareUsd: 46,  railFreqPerDay: 44, distanceKm: 300, name: 'Taiwan HSR' },
  // North America
  { from: 'JFK', to: 'BOS', railMinutes: 225, railFareUsd: 92,  railFreqPerDay: 22, distanceKm: 301, name: 'Amtrak Acela' },
  { from: 'JFK', to: 'DCA', railMinutes: 180, railFareUsd: 96,  railFreqPerDay: 26, distanceKm: 342, name: 'Amtrak Acela' },
  { from: 'EWR', to: 'PHL', railMinutes: 68,  railFareUsd: 42,  railFreqPerDay: 34, distanceKm: 129, name: 'Amtrak Northeast' },
  { from: 'EWR', to: 'DCA', railMinutes: 165, railFareUsd: 88,  railFreqPerDay: 26, distanceKm: 320, name: 'Amtrak Acela' },
  { from: 'LGA', to: 'BOS', railMinutes: 220, railFareUsd: 90,  railFreqPerDay: 22, distanceKm: 297, name: 'Amtrak Acela' },
  { from: 'LGA', to: 'DCA', railMinutes: 175, railFareUsd: 94,  railFreqPerDay: 26, distanceKm: 345, name: 'Amtrak Acela' },
  { from: 'YYZ', to: 'YUL', railMinutes: 305, railFareUsd: 78,  railFreqPerDay: 10, distanceKm: 506, name: 'VIA Rail Corridor' },
];

export const HSR_CORRIDOR_MAP: ReadonlyMap<string, HsrCorridor> = (() => {
  const map = new Map<string, HsrCorridor>();
  for (const c of HSR_CORRIDORS) {
    const pk = c.from < c.to ? `${c.from}_${c.to}` : `${c.to}_${c.from}`;
    map.set(pk, c);
  }
  return map;
})();

export function getHsrCorridor(a: string, b: string): HsrCorridor | undefined {
  const pk = a < b ? `${a}_${b}` : `${b}_${a}`;
  return HSR_CORRIDOR_MAP.get(pk);
}

/**
 * IATA Level 3 Slot-Coordinated Mega-Hubs worldwide.
 */
export const LEVEL3_SLOT_AIRPORTS: ReadonlySet<string> = new Set([
  'LHR', 'LGW', 'STN', 'LTN', 'LCY', 'MAN',
  'CDG', 'ORY', 'AMS', 'FRA', 'MUC', 'DUS', 'BER', 'HAM', 'ZRH', 'GVA', 'VIE',
  'MAD', 'BCN', 'FCO', 'MXP', 'LIN', 'LIS', 'DUB', 'CPH', 'OSL', 'ARN', 'HEL', 'BRU', 'ATH', 'WAW', 'PRG', 'BUD',
  'IST', 'SAW', 'AYT', 'ESB', 'ADB',
  'DXB', 'AUH', 'DOH', 'RUH', 'JED', 'TLV', 'CAI',
  'JFK', 'EWR', 'LGA', 'DCA', 'ORD', 'LAX', 'SFO', 'ATL', 'BOS', 'MIA', 'YYZ', 'MEX', 'GRU',
  'HND', 'NRT', 'ICN', 'PEK', 'PKX', 'PVG', 'SHA', 'CAN', 'HKG', 'TPE', 'SIN', 'BKK', 'KUL', 'DEL', 'BOM', 'CGK', 'MNL', 'SYD', 'MEL',
  'JNB',
]);

/**
 * Classifies any airport into IATA Slot Coordination Level:
 * - Level 3: Slot-Coordinated (scarce peak slots, 80/20 use-it-or-lose-it)
 * - Level 2: Facilitated (medium/high congestion management)
 * - Level 1: Open
 */
export function getAirportSlotLevel(airport: Pick<Airport, 'code' | 'trafficTier' | 'annualPaxM'>): SlotLevel {
  if (LEVEL3_SLOT_AIRPORTS.has(airport.code) || airport.annualPaxM >= 25) return 3;
  if (airport.trafficTier >= 2 || airport.annualPaxM >= 3.5) return 2;
  return 1;
}

/**
 * Real-world elevations (meters MSL) for notable hot-and-high airports (used by payload-runway physics).
 */
export const AIRPORT_ELEVATIONS_M: Readonly<Record<string, number>> = {
  LPB: 4061,
  CUZ: 3310,
  UIO: 2400,
  BOG: 2548,
  ADD: 2334,
  MEX: 2230,
  NBO: 1624,
  JNB: 1694,
  DEN: 1655,
  SLC: 1288,
  KTM: 1338,
  ABQ: 1632,
  COS: 1881,
  THR: 1208,
  ERZ: 1757,
  VAN: 1670,
  GZT: 706,
  ESB: 953,
  ASR: 1054,
  KYA: 1031,
  MAD: 610,
  MUC: 453,
  ZRH: 432,
  LAS: 665,
  PHX: 346,
  GRU: 750,
  PTY: 41,
  DXB: 19,
};

export function getAirportElevationM(code: string): number {
  return AIRPORT_ELEVATIONS_M[code.toUpperCase()] ?? 40;
}

/** Global alliance templates prepared for Phase 2/3 integration */
export const ALLIANCES: readonly AllianceDef[] = [
  { id: 'starline', name: 'Starline Alliance', color: '#1d4f91', hubBonus: 0.14, minRating: 3.8, joinFee: 1800000 },
  { id: 'onesky',   name: 'OneSky Global',     color: '#9f1239', hubBonus: 0.13, minRating: 4.0, joinFee: 2100000 },
  { id: 'aeroteam', name: 'AeroTeam',          color: '#0f766e', hubBonus: 0.12, minRating: 3.6, joinFee: 1500000 },
];

export const GAME_CONSTANTS: Readonly<GameConstants> = {
  SAVE_KEY: 'skyline_airline_sim_v3',
  CURRENT_YEAR: 2026,
  MAX_DAILY_H: 23.6,
  MAX_DAILY_H_ULH: 23.8,
  DEFAULT_START_YEAR: 2026,
  DEFAULT_FUEL_PRICE: 0.88,
  AIRPORT_COUNT: AIRPORTS.length,
  MIN_RUNWAY_M: 550,
  USED_MARKET_REFRESH_DAYS: 7,
  ORDER_DEPOSIT_RATIO: 0.15,
  OEM_DELIVERY_DAYS_REGIONAL: [45, 75],
  OEM_DELIVERY_DAYS_NARROW: [60, 120],
  OEM_DELIVERY_DAYS_WIDE: [90, 180],
  CABIN_REFIT_DAYS_MIN: 2,
  CABIN_REFIT_DAYS_MAX: 5,
  DIFFICULTY_PRESETS: {
    easy:   { cash: 28000000, starterAircraft: 'a320neo' },
    normal: { cash: 15000000, starterAircraft: 'a320neo' },
    hard:   { cash: 8000000,  starterAircraft: 'e195e2' },
  },
  AI_COUNT_OPTIONS: [0, 15, 40, 70, 100],
};
