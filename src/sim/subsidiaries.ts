/**
 * Phase 3.3b Route & Hub Launch Marketing Campaigns / Event Sponsorships
 * & Airline-Within-an-Airline Subsidiaries (Regional Feeder / ULCC Leisure Holding).
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { pairKey } from './indexes';
import type { Livery } from './types';

export type MarketingScope = 'route' | 'hub' | 'event_sponsorship';

export interface MarketingCampaign {
  id: string;
  scope: MarketingScope;
  target: string; // route pairKey or airportCode or eventId
  costPaid: number;
  durationDays: number;
  daysLeft: number;
  /** Peak additive brand/awareness boost (0.08..0.28) */
  awarenessBoost: number;
}

export type SubsidiaryArchetype = 'regional_feeder' | 'ulcc_leisure' | 'cargo_express';

export interface AirlineSubsidiary {
  id: string;
  name: string;
  iata: string;
  archetype: SubsidiaryArchetype;
  aocCountry: string;
  hubCode: string;
  livery: Livery;
  /** Cost multiplier vs. mainline parent (e.g. ULCC 0.78, regional 0.86) */
  unitCostMult: number;
  /** Default cabin density multiplier (e.g. ULCC 1.12) */
  cabinDensityMult: number;
  capitalInjected: number;
  cash: number;
  dailyRevenue: number;
  dailyCost: number;
  active: boolean;
}

export function quoteMarketingCampaign(
  scope: MarketingScope,
  durationDays = 30
): { cost: number; awarenessBoost: number; durationDays: number } {
  const days = Math.max(14, Math.min(180, Math.round(durationDays)));
  const dailyRate =
    scope === 'event_sponsorship' ? 18000 : scope === 'hub' ? 12000 : 4500;
  const awarenessBoost =
    scope === 'event_sponsorship' ? 0.28 : scope === 'hub' ? 0.22 : 0.16;
  return {
    cost: Math.round(dailyRate * days),
    awarenessBoost,
    durationDays: days,
  };
}

export function createMarketingCampaign(params: {
  id: string;
  scope: MarketingScope;
  target: string;
  durationDays?: number;
}): MarketingCampaign {
  const q = quoteMarketingCampaign(params.scope, params.durationDays);
  return {
    id: params.id,
    scope: params.scope,
    target: params.target,
    costPaid: q.cost,
    durationDays: q.durationDays,
    daysLeft: q.durationDays,
    awarenessBoost: q.awarenessBoost,
  };
}

export function stepMarketingCampaigns(campaigns: MarketingCampaign[]): MarketingCampaign[] {
  const active: MarketingCampaign[] = [];
  for (let i = 0; i < campaigns.length; i++) {
    const c = campaigns[i];
    const nextDays = c.daysLeft - 1;
    if (nextDays > 0) active.push({ ...c, daysLeft: nextDays });
  }
  return active;
}

/**
 * Compute demand awareness ramp-up boost for a route given active marketing campaigns
 * (helps penetrate foreign markets where local incumbents enjoy loyalty).
 */
export function getMarketingAwarenessBoost(
  campaigns: MarketingCampaign[],
  fromCode: string,
  toCode: string
): number {
  const pk = pairKey(fromCode, toCode);
  let boost = 0;
  for (let i = 0; i < campaigns.length; i++) {
    const c = campaigns[i];
    if (c.daysLeft <= 0) continue;
    const match =
      (c.scope === 'route' && c.target === pk) ||
      (c.scope === 'hub' && (c.target === fromCode || c.target === toCode)) ||
      c.scope === 'event_sponsorship';
    if (match) {
      // Smooth ramp-in/decay curve over campaign lifetime
      const progress = 1 - c.daysLeft / Math.max(1, c.durationDays);
      const envelope = progress < 0.25 ? progress / 0.25 : progress > 0.8 ? (1 - progress) / 0.2 : 1.0;
      boost += c.awarenessBoost * Math.max(0.25, envelope);
    }
  }
  return Math.round((1 + Math.min(0.4, boost)) * 1000) / 1000;
}

export function getSubsidiarySetupCost(archetype: SubsidiaryArchetype): number {
  if (archetype === 'ulcc_leisure') return 8_500_000;
  if (archetype === 'cargo_express') return 7_000_000;
  return 4_500_000;
}

export function createSubsidiary(params: {
  id: string;
  name: string;
  iata: string;
  archetype: SubsidiaryArchetype;
  aocCountry: string;
  hubCode: string;
  livery: Livery;
  capitalInjected?: number;
}): AirlineSubsidiary {
  const minCap = getSubsidiarySetupCost(params.archetype);
  const capital = Math.max(minCap, params.capitalInjected ?? minCap);
  const unitCostMult =
    params.archetype === 'ulcc_leisure' ? 0.78 : params.archetype === 'cargo_express' ? 0.84 : 0.86;
  const cabinDensityMult = params.archetype === 'ulcc_leisure' ? 1.12 : 1.0;

  return {
    id: params.id,
    name: params.name.trim(),
    iata: params.iata.toUpperCase().slice(0, 2),
    archetype: params.archetype,
    aocCountry: params.aocCountry,
    hubCode: params.hubCode,
    livery: params.livery,
    unitCostMult,
    cabinDensityMult,
    capitalInjected: capital,
    cash: capital,
    dailyRevenue: 0,
    dailyCost: 0,
    active: true,
  };
}

/** Consolidate parent airline and all active subsidiaries into a Holding Group P&L. */
export function consolidateHoldingPL(
  parentRev: number,
  parentCost: number,
  subsidiaries: AirlineSubsidiary[]
): {
  totalRev: number;
  totalCost: number;
  netProfit: number;
  subsidiaryNet: number;
  subsidiaryCount: number;
} {
  let subRev = 0;
  let subCost = 0;
  let count = 0;
  for (let i = 0; i < subsidiaries.length; i++) {
    const s = subsidiaries[i];
    if (!s.active) continue;
    subRev += s.dailyRevenue;
    subCost += s.dailyCost;
    count += 1;
  }
  const totalRev = Math.round(parentRev + subRev);
  const totalCost = Math.round(parentCost + subCost);
  return {
    totalRev,
    totalCost,
    netProfit: totalRev - totalCost,
    subsidiaryNet: Math.round(subRev - subCost),
    subsidiaryCount: count,
  };
}
