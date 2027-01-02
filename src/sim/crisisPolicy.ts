/**
 * Pure TypeScript background crisis management playbook.
 * Replaces interrupting crisis popups with pre-configured standing orders:
 *   0 = Conservative / Safe
 *   1 = Balanced / Average (DEFAULT for every crisis)
 *   2 = Aggressive / Cost-focused
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import type { ActiveCrisis, CrisisChoice } from './types';

export type CrisisPolicyChoiceIndex = 0 | 1 | 2;
export type CrisisPolicyMode = 'conservative' | 'balanced' | 'aggressive';

export interface CrisisLogEntry {
  id: string;
  day: number;
  crisisId: string;
  icon: string;
  titleEn: string;
  titleTr: string;
  choiceIndex: CrisisPolicyChoiceIndex;
  choiceId: string;
  choiceEn: string;
  choiceTr: string;
  cashDelta: number;
  repDelta: number;
  fuelMult?: number;
  demandMult?: number;
  delayBoost?: number;
  demandDays?: number;
  autoApplied: boolean;
}

export interface CrisisLike {
  id: string;
  icon?: string;
  trTitle?: string;
  enTitle?: string;
  choices: readonly CrisisChoice[];
}

export interface ResolvedCrisisPolicy {
  choiceIndex: CrisisPolicyChoiceIndex;
  rawChoiceIndex: number;
  mode: CrisisPolicyMode;
  choice: CrisisChoice;
}

export interface CrisisPolicySummary {
  choiceIndex: CrisisPolicyChoiceIndex;
  rawChoiceIndex: number;
  mode: CrisisPolicyMode;
  labelEn: string;
  labelTr: string;
  detailEn: string;
  detailTr: string;
  cash: number;
  rep: number;
}

export const CRISIS_POLICY_LABELS: Readonly<
  Record<CrisisPolicyChoiceIndex, { mode: CrisisPolicyMode; en: string; tr: string }>
> = {
  0: { mode: 'conservative', en: 'Conservative / Safe', tr: 'Temkinli / Güvenli' },
  1: { mode: 'balanced', en: 'Balanced / Average', tr: 'Dengeli / Ortalama' },
  2: { mode: 'aggressive', en: 'Aggressive / Cost-Focused', tr: 'Agresif / Maliyet Odaklı' },
};

function clampPolicyIndex(value: number | undefined | null): CrisisPolicyChoiceIndex {
  if (value === 0) return 0;
  if (value === 2) return 2;
  return 1;
}

/**
 * Rank a crisis's choice array from safest/most conservative (index 0)
 * to riskiest/most cost-aggressive (last index).
 */
function rankChoiceIndicesBySafety(choices: readonly CrisisChoice[]): number[] {
  return choices
    .map((c, idx) => {
      const safetyScore =
        (c.rep || 0) * 100 -
        (c.delayBoost || 0) * 35 -
        ((c.fuelMult ?? 1) - 1) * 120 +
        ((c.demandMult ?? 1) - 1) * 40 -
        Math.min(0, c.cash || 0) / 1_000_000;
      return { idx, safetyScore };
    })
    .sort((a, b) => b.safetyScore - a.safetyScore)
    .map((item) => item.idx);
}

/**
 * Create default crisis policy map where EVERY crisis defaults to `1` (Balanced / Average).
 */
export function createDefaultCrisisPolicies(
  crises: ReadonlyArray<Pick<ActiveCrisis | CrisisLike, 'id'>>
): Record<string, CrisisPolicyChoiceIndex> {
  const policies: Record<string, CrisisPolicyChoiceIndex> = {};
  for (let i = 0; i < crises.length; i++) {
    policies[crises[i].id] = 1;
  }
  return policies;
}

/**
 * Resolve the active policy choice for a crisis using the player's standing playbook.
 * Always defaults to `1` (Balanced / Average) when unset.
 */
export function getCrisisPolicyChoice(
  crisis: CrisisLike,
  policies?: Record<string, number> | null
): ResolvedCrisisPolicy {
  const choiceIndex = clampPolicyIndex(policies?.[crisis.id]);
  const ranked = rankChoiceIndicesBySafety(crisis.choices);
  const len = ranked.length;

  let rawChoiceIndex = 0;
  if (len === 0) {
    throw new Error(`Crisis "${crisis.id}" has no choices`);
  } else if (len === 1) {
    rawChoiceIndex = ranked[0];
  } else if (choiceIndex === 0) {
    rawChoiceIndex = ranked[0];
  } else if (choiceIndex === 2) {
    rawChoiceIndex = ranked[len - 1];
  } else {
    // Balanced / Average: exact middle option for 3-choice crises, moderate/second for 2-choice
    rawChoiceIndex = ranked[Math.floor(len / 2)];
  }

  return {
    choiceIndex,
    rawChoiceIndex,
    mode: CRISIS_POLICY_LABELS[choiceIndex].mode,
    choice: crisis.choices[rawChoiceIndex],
  };
}

export function formatCrisisPolicySummary(
  crisis: CrisisLike,
  choiceIdx: number = 1
): CrisisPolicySummary {
  const normalized = clampPolicyIndex(choiceIdx);
  const resolved = getCrisisPolicyChoice(crisis, { [crisis.id]: normalized });
  const meta = CRISIS_POLICY_LABELS[normalized];
  const ch = resolved.choice;

  return {
    choiceIndex: normalized,
    rawChoiceIndex: resolved.rawChoiceIndex,
    mode: meta.mode,
    labelEn: meta.en,
    labelTr: meta.tr,
    detailEn: ch.en || ch.id,
    detailTr: ch.tr || ch.id,
    cash: ch.cash || 0,
    rep: ch.rep || 0,
  };
}
