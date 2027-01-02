/**
 * Pure TypeScript station infrastructure investments (Check-In/Bag Drop, GSE,
 * Cargo/Cold-Chain Facility, Dedicated Contact Gates).
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type { AirportRef } from './types';

export type StationInvestmentTier = 0 | 1 | 2;
export type StationInvestmentKind = 'checkIn' | 'gse' | 'cargoFacility' | 'dedicatedGate';

export interface StationInvestmentState {
  airportCode: string;
  checkInTier: StationInvestmentTier;
  gseTier: StationInvestmentTier;
  cargoFacilityTier: StationInvestmentTier;
  dedicatedGates: number;
}

export interface StationTierSpec {
  tier: StationInvestmentTier;
  labelEn: string;
  labelTr: string;
  baseCostUsd: number;
  dailyUpkeepUsd: number;
  handlingCostDelta: number;
  turnaroundDeltaMin: number;
  weatherDelayDelta: number;
  cargoCaptureDelta: number;
  cargoFeeDelta: number;
  satisfactionDelta: number;
}

export interface DedicatedGateSpec {
  baseCostByTrafficTier: Readonly<Record<1 | 2 | 3, number>>;
  dailyUpkeepByTrafficTier: Readonly<Record<1 | 2 | 3, number>>;
  maxShareOfContactGates: number;
  hardCap: number;
  satisfactionDeltaPerGate: number;
}

export interface StationInvestmentQuote {
  ok: boolean;
  reason?: 'maxTier' | 'noContactGates' | 'maxGates';
  kind: StationInvestmentKind;
  currentLevel: number;
  nextLevel: number;
  costUsd: number;
  dailyUpkeepDeltaUsd: number;
  monthlyUpkeepDeltaUsd: number;
}

export interface StationInvestmentBenefits {
  handlingCostMult: number;
  turnaroundDeltaMin: number;
  weatherDelayMult: number;
  cargoCaptureMult: number;
  cargoFeeMult: number;
  satisfactionDelta: number;
  dedicatedGates: number;
  dailyUpkeepUsd: number;
}

export const STATION_INVESTMENT_CATALOG: {
  checkIn: readonly StationTierSpec[];
  gse: readonly StationTierSpec[];
  cargoFacility: readonly StationTierSpec[];
  dedicatedGate: DedicatedGateSpec;
} = {
  checkIn: [
    {
      tier: 0,
      labelEn: 'Shared Terminal Desks',
      labelTr: 'Ortak Terminal Bankoları',
      baseCostUsd: 0,
      dailyUpkeepUsd: 0,
      handlingCostDelta: 0,
      turnaroundDeltaMin: 0,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0,
    },
    {
      tier: 1,
      labelEn: 'Self-Check-In & Auto Bag Drop',
      labelTr: 'Self Check-In & Otomatik Bagaj',
      baseCostUsd: 450_000,
      dailyUpkeepUsd: 900,
      handlingCostDelta: -0.06,
      turnaroundDeltaMin: -2,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0.1,
    },
    {
      tier: 2,
      labelEn: 'Biometric Counters & Priority Lanes',
      labelTr: 'Biyometrik Banko & Hızlı Geçiş',
      baseCostUsd: 1_150_000,
      dailyUpkeepUsd: 2_200,
      handlingCostDelta: -0.14,
      turnaroundDeltaMin: -4,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0.24,
    },
  ],
  gse: [
    {
      tier: 0,
      labelEn: 'Contracted Ground Equipment',
      labelTr: 'Sözleşmeli Yer Ekipmanı',
      baseCostUsd: 0,
      dailyUpkeepUsd: 0,
      handlingCostDelta: 0,
      turnaroundDeltaMin: 0,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0,
    },
    {
      tier: 1,
      labelEn: 'Owned Tugs & Belt Loaders',
      labelTr: 'Özmal Pushback & Bagaj Konveyörü',
      baseCostUsd: 650_000,
      dailyUpkeepUsd: 1_200,
      handlingCostDelta: -0.05,
      turnaroundDeltaMin: -4,
      weatherDelayDelta: -0.1,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0.04,
    },
    {
      tier: 2,
      labelEn: 'Electric GSE & De-Icing Fleet',
      labelTr: 'Elektrikli GSE & De-Icing Filosu',
      baseCostUsd: 1_600_000,
      dailyUpkeepUsd: 2_800,
      handlingCostDelta: -0.12,
      turnaroundDeltaMin: -8,
      weatherDelayDelta: -0.28,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0.1,
    },
  ],
  cargoFacility: [
    {
      tier: 0,
      labelEn: 'Shared Ramp Shed',
      labelTr: 'Ortak Apron Deposu',
      baseCostUsd: 0,
      dailyUpkeepUsd: 0,
      handlingCostDelta: 0,
      turnaroundDeltaMin: 0,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0,
      cargoFeeDelta: 0,
      satisfactionDelta: 0,
    },
    {
      tier: 1,
      labelEn: 'Dedicated ULD Warehouse',
      labelTr: 'Özel ULD Kargo Terminali',
      baseCostUsd: 750_000,
      dailyUpkeepUsd: 1_400,
      handlingCostDelta: 0,
      turnaroundDeltaMin: 0,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0.18,
      cargoFeeDelta: -0.1,
      satisfactionDelta: 0,
    },
    {
      tier: 2,
      labelEn: 'Automated Cold-Chain & Pharma Hub',
      labelTr: 'Otomatik Soğuk Zincir & Pharma Merkezi',
      baseCostUsd: 1_950_000,
      dailyUpkeepUsd: 3_400,
      handlingCostDelta: 0,
      turnaroundDeltaMin: -1,
      weatherDelayDelta: 0,
      cargoCaptureDelta: 0.4,
      cargoFeeDelta: -0.22,
      satisfactionDelta: 0.02,
    },
  ],
  dedicatedGate: {
    baseCostByTrafficTier: {
      1: 1_050_000,
      2: 2_100_000,
      3: 4_200_000,
    },
    dailyUpkeepByTrafficTier: {
      1: 380,
      2: 650,
      3: 1_100,
    },
    maxShareOfContactGates: 0.25,
    hardCap: 12,
    satisfactionDeltaPerGate: 0.02,
  },
};

export function createDefaultStationInvestment(airportCode: string): StationInvestmentState {
  return {
    airportCode: airportCode.toUpperCase(),
    checkInTier: 0,
    gseTier: 0,
    cargoFacilityTier: 0,
    dedicatedGates: 0,
  };
}

function getTierScale(airport: AirportRef | null | undefined): number {
  const tt = airport?.trafficTier ?? 2;
  if (tt >= 3) return 1.35;
  if (tt === 2) return 1.0;
  return 0.72;
}

export function getMaxDedicatedGates(airport: AirportRef | null | undefined): number {
  if (!airport || (airport.contactGates || 0) <= 0) return 0;
  const spec = STATION_INVESTMENT_CATALOG.dedicatedGate;
  return Math.min(
    spec.hardCap,
    Math.max(1, Math.floor(airport.contactGates * spec.maxShareOfContactGates))
  );
}

export function getStationInvestmentQuote(
  airport: AirportRef,
  current: StationInvestmentState | null | undefined,
  kind: StationInvestmentKind
): StationInvestmentQuote {
  const inv = current ?? createDefaultStationInvestment(airport.code);
  const scale = getTierScale(airport);

  if (kind === 'dedicatedGate') {
    const maxGates = getMaxDedicatedGates(airport);
    const currentGates = Math.max(0, Math.floor(inv.dedicatedGates || 0));
    if (maxGates <= 0) {
      return {
        ok: false,
        reason: 'noContactGates',
        kind,
        currentLevel: currentGates,
        nextLevel: currentGates,
        costUsd: 0,
        dailyUpkeepDeltaUsd: 0,
        monthlyUpkeepDeltaUsd: 0,
      };
    }
    if (currentGates >= maxGates) {
      return {
        ok: false,
        reason: 'maxGates',
        kind,
        currentLevel: currentGates,
        nextLevel: currentGates,
        costUsd: 0,
        dailyUpkeepDeltaUsd: 0,
        monthlyUpkeepDeltaUsd: 0,
      };
    }
    const tt: 1 | 2 | 3 = airport.trafficTier >= 3 ? 3 : airport.trafficTier === 2 ? 2 : 1;
    const gateSpec = STATION_INVESTMENT_CATALOG.dedicatedGate;
    // Slight scarcity escalation as an airline concentrates more gates at one airport
    const costUsd = Math.round(gateSpec.baseCostByTrafficTier[tt] * (1 + currentGates * 0.08));
    const dailyUpkeepDeltaUsd = gateSpec.dailyUpkeepByTrafficTier[tt];
    return {
      ok: true,
      kind,
      currentLevel: currentGates,
      nextLevel: currentGates + 1,
      costUsd,
      dailyUpkeepDeltaUsd,
      monthlyUpkeepDeltaUsd: dailyUpkeepDeltaUsd * 30,
    };
  }

  const tiers = STATION_INVESTMENT_CATALOG[kind];
  const curTier = Math.max(0, Math.min(2, Math.floor(inv[`${kind}Tier`] || 0))) as StationInvestmentTier;
  if (curTier >= 2) {
    return {
      ok: false,
      reason: 'maxTier',
      kind,
      currentLevel: curTier,
      nextLevel: curTier,
      costUsd: 0,
      dailyUpkeepDeltaUsd: 0,
      monthlyUpkeepDeltaUsd: 0,
    };
  }

  const nextTier = (curTier + 1) as StationInvestmentTier;
  const curSpec = tiers[curTier];
  const nextSpec = tiers[nextTier];
  const rawUpgradeCost = Math.max(0, nextSpec.baseCostUsd - curSpec.baseCostUsd * 0.25);
  const costUsd = Math.round(rawUpgradeCost * scale);
  const dailyUpkeepDeltaUsd = Math.round(
    (nextSpec.dailyUpkeepUsd - curSpec.dailyUpkeepUsd) * (0.85 + scale * 0.15)
  );

  return {
    ok: true,
    kind,
    currentLevel: curTier,
    nextLevel: nextTier,
    costUsd,
    dailyUpkeepDeltaUsd,
    monthlyUpkeepDeltaUsd: dailyUpkeepDeltaUsd * 30,
  };
}

export function computeStationInvestmentBenefits(
  inv: StationInvestmentState | null | undefined
): StationInvestmentBenefits {
  if (!inv) {
    return {
      handlingCostMult: 1,
      turnaroundDeltaMin: 0,
      weatherDelayMult: 1,
      cargoCaptureMult: 1,
      cargoFeeMult: 1,
      satisfactionDelta: 0,
      dedicatedGates: 0,
      dailyUpkeepUsd: 0,
    };
  }

  const checkIn = STATION_INVESTMENT_CATALOG.checkIn[Math.max(0, Math.min(2, inv.checkInTier || 0))];
  const gse = STATION_INVESTMENT_CATALOG.gse[Math.max(0, Math.min(2, inv.gseTier || 0))];
  const cargo =
    STATION_INVESTMENT_CATALOG.cargoFacility[Math.max(0, Math.min(2, inv.cargoFacilityTier || 0))];
  const dedicatedGates = Math.max(0, Math.floor(inv.dedicatedGates || 0));

  const handlingCostMult = Math.max(
    0.65,
    1 + checkIn.handlingCostDelta + gse.handlingCostDelta + cargo.handlingCostDelta
  );
  const turnaroundDeltaMin =
    checkIn.turnaroundDeltaMin + gse.turnaroundDeltaMin + cargo.turnaroundDeltaMin;
  const weatherDelayMult = Math.max(
    0.5,
    1 + checkIn.weatherDelayDelta + gse.weatherDelayDelta + cargo.weatherDelayDelta
  );
  const cargoCaptureMult =
    1 + checkIn.cargoCaptureDelta + gse.cargoCaptureDelta + cargo.cargoCaptureDelta;
  const cargoFeeMult = Math.max(
    0.6,
    1 + checkIn.cargoFeeDelta + gse.cargoFeeDelta + cargo.cargoFeeDelta
  );
  const gateSatBoost = Math.min(
    0.16,
    dedicatedGates * STATION_INVESTMENT_CATALOG.dedicatedGate.satisfactionDeltaPerGate
  );
  const satisfactionDelta =
    checkIn.satisfactionDelta + gse.satisfactionDelta + cargo.satisfactionDelta + gateSatBoost;
  const gateUpkeep =
    dedicatedGates * STATION_INVESTMENT_CATALOG.dedicatedGate.dailyUpkeepByTrafficTier[2];
  const dailyUpkeepUsd =
    checkIn.dailyUpkeepUsd + gse.dailyUpkeepUsd + cargo.dailyUpkeepUsd + gateUpkeep;

  return {
    handlingCostMult: Math.round(handlingCostMult * 1000) / 1000,
    turnaroundDeltaMin,
    weatherDelayMult: Math.round(weatherDelayMult * 1000) / 1000,
    cargoCaptureMult: Math.round(cargoCaptureMult * 1000) / 1000,
    cargoFeeMult: Math.round(cargoFeeMult * 1000) / 1000,
    satisfactionDelta: Math.round(satisfactionDelta * 1000) / 1000,
    dedicatedGates,
    dailyUpkeepUsd: Math.round(dailyUpkeepUsd),
  };
}
