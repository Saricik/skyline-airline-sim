/**
 * Phase 2.7 Dry Lease Terms (6/12/24/48m), Buyouts, Expiry Alerts,
 * Booking-Curve Revenue Management Policies, Corporate Bonds &
 * Full Income Statement + Exact Balanced Balance Sheet.
 * ZERO react, react-dom, DOM, or window.FL imports.
 */

import { sizeCategory } from './cabin';
import type {
  Aircraft,
  AircraftTypeRef,
  BalanceSheet,
  CorporateBond,
  CreditRating,
  DryLeaseTermMonths,
  FinancialStatements,
  GameState,
  IncomeStatement,
  LeaseBuyoutQuote,
  LeaseExpiryAlert,
  OverbookingPct,
  RmPolicy,
} from './types';

export const DRY_LEASE_TERMS: readonly DryLeaseTermMonths[] = [6, 12, 24, 48];

/** Rate discount by commitment length: longer term lowers monthly lease. */
export const DRY_LEASE_DISCOUNTS: Record<DryLeaseTermMonths, number> = {
  6: 0.0,
  12: 0.05,
  24: 0.1,
  48: 0.16,
};

/** Early return penalty fraction of remaining lease payments (15%–30%). */
export const DRY_LEASE_EARLY_RETURN_PCT: Record<DryLeaseTermMonths, number> = {
  6: 0.15,
  12: 0.2,
  24: 0.25,
  48: 0.3,
};

/** Compute discounted monthly dry lease rate for the selected contract term. */
export function computeDryLeaseMonthly(
  baseMonthlyLease: number,
  termMonths: DryLeaseTermMonths = 12
): number {
  const disc = DRY_LEASE_DISCOUNTS[termMonths] ?? 0;
  return Math.max(40000, Math.round(baseMonthlyLease * (1 - disc)));
}

/** Compute depreciated fair market book value of an owned airframe. */
export function computeAircraftBookValue(ac: Aircraft, acType: AircraftTypeRef | null | undefined): number {
  if (ac.ownership !== 'owned' || !acType) return 0;
  const ageFactor = Math.max(0.2, 0.78 - (ac.ageYears || 0) * 0.036);
  const condFactor = Math.max(0.55, (ac.condition ?? 95) / 100);
  const baseVal = Math.round(acType.listPrice * ageFactor * condFactor);
  if (ac.purchasePrice && ac.purchasePrice > 0) {
    return Math.min(Math.round(ac.purchasePrice * Math.max(0.25, 1 - (ac.ageYears || 0) * 0.03)), baseVal);
  }
  return baseVal;
}

/** Compute mid-lease buyout valuation & early-return penalty quote for a leased aircraft. */
export function computeLeaseBuyoutQuote(
  ac: Aircraft | null | undefined,
  acType: AircraftTypeRef | null | undefined
): LeaseBuyoutQuote {
  if (!ac || !acType) {
    return {
      ok: false,
      reason: 'notFound',
      aircraftId: ac?.id || '',
      termMonths: 12,
      daysRemaining: 0,
      buyoutPrice: 0,
      earlyReturnPenalty: 0,
      monthlyLease: 0,
    };
  }
  if (ac.ownership !== 'lease') {
    return {
      ok: false,
      reason: 'notLeased',
      aircraftId: ac.id,
      termMonths: 12,
      daysRemaining: 0,
      buyoutPrice: 0,
      earlyReturnPenalty: 0,
      monthlyLease: 0,
    };
  }
  const termMonths: DryLeaseTermMonths = ac.leaseTermMonths ?? 24;
  const daysRemaining = Math.max(0, ac.leaseDaysLeft ?? termMonths * 30);
  const marketVal = Math.round(
    acType.listPrice * Math.max(0.24, 0.78 - (ac.ageYears || 0) * 0.036) * Math.max(0.6, (ac.condition ?? 95) / 100)
  );
  const remainingRent = (ac.leaseMonthly / 30) * daysRemaining;
  const earlyReturnPenalty = Math.round(remainingRent * (DRY_LEASE_EARLY_RETURN_PCT[termMonths] ?? 0.2));
  // Buyout equals fair market value minus small credit for remaining lease obligation
  const buyoutPrice = Math.max(Math.round(marketVal * 0.45), Math.round(marketVal - remainingRent * 0.15));

  return {
    ok: true,
    aircraftId: ac.id,
    termMonths,
    daysRemaining,
    buyoutPrice,
    earlyReturnPenalty,
    monthlyLease: ac.leaseMonthly,
  };
}

/** Return dry-leased aircraft expiring within `withinDays` (default 45 days). */
export function getUpcomingLeaseExpiries(
  state: Pick<GameState, 'fleet'>,
  withinDays = 45
): LeaseExpiryAlert[] {
  const alerts: LeaseExpiryAlert[] = [];
  const fleet = state.fleet || [];
  for (let i = 0; i < fleet.length; i++) {
    const ac = fleet[i];
    if (ac.ownership !== 'lease' || ac.leaseDaysLeft === undefined) continue;
    if (ac.leaseDaysLeft <= withinDays) {
      alerts.push({
        aircraftId: ac.id,
        reg: ac.reg,
        typeId: ac.typeId,
        daysLeft: Math.max(0, ac.leaseDaysLeft),
        monthlyLease: ac.leaseMonthly,
        termMonths: ac.leaseTermMonths ?? 24,
      });
    }
  }
  alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  return alerts;
}

/**
 * Evaluate booking-curve Revenue Management (`yield | balanced | load`) and
 * overbooking policy (`0% | 2% | 5%`).
 */
export function computeRmPolicyEffects(
  policy: RmPolicy = 'balanced',
  overbookingPct: OverbookingPct = 0,
  seatCap: number,
  rawDemand: number,
  avgFare: number
): {
  yieldMult: number;
  demandMult: number;
  effectiveBoarded: number;
  deniedBoardingCount: number;
  deniedBoardingCompUsd: number;
  netRevenueDeltaUsd: number;
} {
  const yieldMult = policy === 'yield' ? 1.07 : policy === 'load' ? 0.93 : 1.0;
  const demandMult = policy === 'yield' ? 0.92 : policy === 'load' ? 1.09 : 1.0;
  const effDemand = Math.max(0, Math.round(rawDemand * demandMult));

  // Typical 3.5% natural no-show rate
  const noShowRate = 0.035;
  const targetSellCap = Math.round(seatCap * (1 + overbookingPct / 100));
  const ticketsSold = Math.min(targetSellCap, effDemand);
  const actualShow = Math.round(ticketsSold * (1 - noShowRate));
  const effectiveBoarded = Math.min(seatCap, actualShow);
  const deniedBoardingCount = Math.max(0, actualShow - seatCap);
  const deniedBoardingCompUsd = Math.round(deniedBoardingCount * Math.max(180, avgFare * 1.45));

  const baselineBoarded = Math.min(seatCap, Math.round(rawDemand * (1 - noShowRate)));
  const baselineRev = baselineBoarded * avgFare;
  const policyRev = effectiveBoarded * avgFare * yieldMult - deniedBoardingCompUsd;

  return {
    yieldMult,
    demandMult,
    effectiveBoarded,
    deniedBoardingCount,
    deniedBoardingCompUsd,
    netRevenueDeltaUsd: Math.round(policyRev - baselineRev),
  };
}

/** Check eligibility and terms for Corporate Bond issuance (`AA` / `AAA` only). */
export function computeBondTerms(
  rating: CreditRating | string,
  principal: number,
  termDays = 365
): { ok: boolean; reason?: 'ratingTooLow' | 'invalidAmount'; bond?: Omit<CorporateBond, 'id'> } {
  if (rating !== 'AAA' && rating !== 'AA') {
    return { ok: false, reason: 'ratingTooLow' };
  }
  const cleanPrincipal = Math.round(principal);
  if (cleanPrincipal < 1_000_000) {
    return { ok: false, reason: 'invalidAmount' };
  }
  const couponApr = rating === 'AAA' ? 0.048 : 0.056;
  const dailyInterest = Math.round((cleanPrincipal * couponApr) / 365);
  return {
    ok: true,
    bond: {
      principal: cleanPrincipal,
      couponApr,
      dailyInterest,
      daysLeft: termDays,
      totalDays: termDays,
      issuedRating: rating,
    },
  };
}

/**
 * Compute full Monthly (30d) or Quarterly (90d) Income Statement (EBITDA / EBITDAR)
 * and exact Balanced Balance Sheet (`Assets === Liabilities + Equity`).
 */
export function computeFinancialStatements(
  state: GameState,
  aircraftMap: Record<string, AircraftTypeRef>,
  periodDays = 30
): FinancialStatements {
  const hist = (state.history || []).slice(-periodDays);
  const scale = hist.length > 0 ? periodDays / hist.length : 1;

  // Use lastPL proportions if available, scaled over period
  const lp = state.lastPL;
  const sumRev = hist.reduce((s, h) => s + (h.rev || 0), 0);
  const sumCost = hist.reduce((s, h) => s + (h.cost || 0), 0);

  const passengerRev = lp
    ? Math.round(lp.ticketRev * periodDays)
    : Math.round(sumRev * scale * 0.86);
  const cargoRev = lp
    ? Math.round((lp.cargoRev || 0) * periodDays)
    : Math.round(sumRev * scale * 0.07);
  const ancillaryRev = lp
    ? Math.round((lp.ancillaryRev || 0) * periodDays)
    : Math.round(sumRev * scale * 0.06);
  const ffpRev = lp
    ? Math.round((lp.ffpRev || 0) * periodDays)
    : Math.round(sumRev * scale * 0.01);
  const hedgeFx = lp ? Math.round(((lp.hedgeDelta || 0) + (lp.fxDelta || 0)) * periodDays) : 0;
  const totalRev = passengerRev + cargoRev + ancillaryRev + ffpRev + hedgeFx;

  const fuel = lp ? Math.round(lp.fuelCost * periodDays) : Math.round(sumCost * scale * 0.32);
  const airportAtc = lp
    ? Math.round((lp.airportCost + lp.atcCost) * periodDays)
    : Math.round(sumCost * scale * 0.2);
  const crewMaint = lp
    ? Math.round(lp.crewMaintCost * periodDays)
    : Math.round(sumCost * scale * 0.24);
  const deicingDelay = lp
    ? Math.round((lp.deicingCost + lp.delayCompCost) * periodDays)
    : Math.round(sumCost * scale * 0.04);
  const amenity = lp ? Math.round((lp.amenityCost || 0) * periodDays) : 0;
  const overhead = lp
    ? Math.round((lp.ffpCost + lp.directorCost) * periodDays)
    : Math.round(sumCost * scale * 0.03);
  const leaseRentals = lp
    ? Math.round(lp.leaseCost * periodDays)
    : Math.round(
        (state.fleet || []).reduce(
          (a, ac) =>
            a +
            (ac.ownership === 'lease'
              ? (ac.leaseMonthly / 30) * periodDays
              : ac.ownership === 'wet'
                ? (ac.wetWeekly / 7) * periodDays
                : 0),
          0
        )
      );

  const totalCashOpex = fuel + airportAtc + crewMaint + deicingDelay + amenity + overhead + leaseRentals;
  const ebitda = totalRev - totalCashOpex;
  const ebitdar = ebitda + leaseRentals;

  // Depreciation (~4.5% annual straight-line on owned fleet book value)
  let fleetBookValue = 0;
  let leaseObligationsPV = 0;
  const fleet = state.fleet || [];
  for (let i = 0; i < fleet.length; i++) {
    const ac = fleet[i];
    const tp = aircraftMap[ac.typeId];
    if (ac.ownership === 'owned') {
      fleetBookValue += computeAircraftBookValue(ac, tp);
    } else if (ac.ownership === 'lease') {
      const remMonths = Math.max(1, Math.round((ac.leaseDaysLeft ?? (ac.leaseTermMonths ?? 24) * 30) / 30));
      // PV of remaining lease stream discounted at ~0.5%/mo (~6% APR)
      const discFactor = (1 - Math.pow(1.005, -remMonths)) / 0.005;
      leaseObligationsPV += Math.round(ac.leaseMonthly * discFactor);
    }
  }

  const depreciation = Math.round(fleetBookValue * (0.045 * (periodDays / 365)));
  const ebit = ebitda - depreciation;

  const bondInterest = (state.bonds || []).reduce((s, b) => s + b.dailyInterest * periodDays, 0);
  const loanInterest = (state.loans || []).reduce(
    (s, l) => s + Math.round((l.remaining * (l.apr || 0.08)) * (periodDays / 365)),
    0
  );
  const interestExpense = Math.round(bondInterest + loanInterest);
  const netIncome = ebit - interestExpense;

  // Balance Sheet
  const cash = Math.round(state.airline.cash);
  const oemDeposits = (state.aircraftOrders || []).reduce((s, o) => s + Math.round(o.depositPaid || 0), 0);
  const hangarAssets = Object.values(state.mroHangars || {}).reduce((s, h) => s + Math.round(h.totalInvested || 0), 0);
  const terminalAssets = Object.values(state.terminalCoInvestments || {}).reduce(
    (s, t) => s + Math.round(t.totalInvested || 0),
    0
  );
  const hangarTerminalAssets = hangarAssets + terminalAssets;

  const totalAssets = cash + fleetBookValue + oemDeposits + hangarTerminalAssets;

  const loans = (state.loans || []).reduce((s, l) => s + Math.round(l.remaining || 0), 0);
  const corporateBonds = (state.bonds || []).reduce((s, b) => s + Math.round(b.principal || 0), 0);
  const totalLiabilities = loans + corporateBonds + leaseObligationsPV;

  // Exact Accounting Identity: Assets === Liabilities + Equity
  const totalEquity = totalAssets - totalLiabilities;

  const incomeStatement: IncomeStatement = {
    periodDays,
    label: periodDays >= 90 ? 'Quarterly' : periodDays >= 28 ? 'Monthly' : `${periodDays}d`,
    revenue: {
      passenger: passengerRev,
      cargo: cargoRev,
      ancillary: ancillaryRev,
      ffp: ffpRev,
      hedgeFx,
      total: totalRev,
    },
    opex: {
      fuel,
      airportAtc,
      crewMaint,
      deicingDelay,
      amenity,
      overhead,
      leaseRentals,
      totalCashOpex,
    },
    ebitdar,
    ebitda,
    depreciation,
    ebit,
    interestExpense,
    netIncome,
  };

  const balanceSheet: BalanceSheet = {
    assets: {
      cash,
      fleetBookValue,
      oemDeposits,
      hangarTerminalAssets,
      totalAssets,
    },
    liabilities: {
      loans,
      corporateBonds,
      leaseObligationsPV,
      totalLiabilities,
    },
    equity: {
      totalEquity,
    },
    balanced: totalAssets === totalLiabilities + totalEquity,
  };

  return { incomeStatement, balanceSheet };
}

/** Small utility re-export used for dry lease term summaries. */
export function getLeaseTermSummary(acType: AircraftTypeRef): {
  termMonths: DryLeaseTermMonths;
  monthlyLease: number;
  discountPct: number;
  earlyReturnPct: number;
}[] {
  const sc = sizeCategory(acType);
  void sc;
  return DRY_LEASE_TERMS.map((termMonths) => ({
    termMonths,
    monthlyLease: computeDryLeaseMonthly(acType.monthlyLease, termMonths),
    discountPct: Math.round(DRY_LEASE_DISCOUNTS[termMonths] * 100),
    earlyReturnPct: Math.round(DRY_LEASE_EARLY_RETURN_PCT[termMonths] * 100),
  }));
}
