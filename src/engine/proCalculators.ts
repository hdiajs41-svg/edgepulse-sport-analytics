/**
 * Pro Betting Math Calculators:
 * 1. Kelly Criterion (Full / Half / Quarter)
 * 2. Hedge / Live Parlay Insurance Calculator
 * 3. Bookmaker Margin (Vig / Overround) & No-Vig Fair Odds
 * 4. Arbitrage / Surebet Detector
 * 5. Odds Format Converter (Decimal <-> US <-> Fractional <-> Implied %)
 */

export function calculateKellyCriterion(params: {
  bankroll: number;
  bookieOdds: number;
  winProbPct: number;
}) {
  const { bankroll, bookieOdds, winProbPct } = params;
  const p = Math.min(0.99, Math.max(0.01, winProbPct / 100));
  const q = 1 - p;
  const b = Math.max(0.01, bookieOdds - 1);

  const fullFraction = (b * p - q) / b;
  const evPct = (p * bookieOdds - 1) * 100;
  const clampedFull = Math.max(0, fullFraction);

  return {
    evPct: Number(evPct.toFixed(2)),
    hasPositiveEdge: fullFraction > 0,
    fullKellyPct: Number((clampedFull * 100).toFixed(2)),
    halfKellyPct: Number((clampedFull * 50).toFixed(2)),
    quarterKellyPct: Number((clampedFull * 25).toFixed(2)),
    fullKellyUnits: Number((bankroll * clampedFull).toFixed(2)),
    halfKellyUnits: Number((bankroll * clampedFull * 0.5).toFixed(2)),
    quarterKellyUnits: Number((bankroll * clampedFull * 0.25).toFixed(2)),
  };
}

export function calculateHedgeBet(params: {
  originalStake: number;
  originalOdds: number;
  hedgeOdds: number;
}) {
  const { originalStake, originalOdds, hedgeOdds } = params;
  const potentialPayout = originalStake * originalOdds;

  // Equal profit hedge stake = (originalStake * originalOdds) / hedgeOdds
  const equalProfitHedgeStake = hedgeOdds > 1 ? potentialPayout / hedgeOdds : 0;
  const totalOutlay = originalStake + equalProfitHedgeStake;
  const guaranteedNetProfit = potentialPayout - totalOutlay;

  // Breakeven hedge stake (merely recover originalStake if original bet loses)
  const breakevenHedgeStake =
    hedgeOdds > 1 ? originalStake / (hedgeOdds - 1) : 0;
  const profitIfOriginalWinsBreakeven =
    potentialPayout - originalStake - breakevenHedgeStake;

  return {
    potentialPayout: Number(potentialPayout.toFixed(2)),
    equalProfitHedgeStake: Number(equalProfitHedgeStake.toFixed(2)),
    guaranteedNetProfit: Number(guaranteedNetProfit.toFixed(2)),
    roiPct:
      totalOutlay > 0
        ? Number(((guaranteedNetProfit / totalOutlay) * 100).toFixed(2))
        : 0,
    breakevenHedgeStake: Number(breakevenHedgeStake.toFixed(2)),
    profitIfOriginalWinsBreakeven: Number(
      profitIfOriginalWinsBreakeven.toFixed(2)
    ),
  };
}

export function calculateVigAndNoVigOdds(oddsList: number[]) {
  const valid = oddsList.filter((o) => Number.isFinite(o) && o > 1);
  if (valid.length < 2) {
    return null;
  }

  const impliedProbs = valid.map((o) => 1 / o);
  const sumImplied = impliedProbs.reduce((a, b) => a + b, 0);
  const marginPct = (sumImplied - 1) * 100;
  const payoutPct = (1 / sumImplied) * 100;

  const fairProbs = impliedProbs.map((p) => p / sumImplied);
  const fairOdds = fairProbs.map((p) => Number((1 / p).toFixed(2)));

  return {
    marginPct: Number(marginPct.toFixed(2)),
    payoutPct: Number(payoutPct.toFixed(2)),
    fairProbsPct: fairProbs.map((p) => Number((p * 100).toFixed(2))),
    fairOdds,
  };
}

export function calculateArbitrage(params: {
  totalBudget: number;
  oddsList: number[];
}) {
  const valid = params.oddsList.filter((o) => Number.isFinite(o) && o > 1);
  if (valid.length < 2) return null;

  const invSum = valid.reduce((acc, o) => acc + 1 / o, 0);
  const isSurebet = invSum < 1;
  const stakes = valid.map((o) => (params.totalBudget * (1 / o)) / invSum);
  const guaranteedReturn = params.totalBudget / invSum;
  const netProfit = guaranteedReturn - params.totalBudget;
  const roiPct = (netProfit / params.totalBudget) * 100;

  return {
    isSurebet,
    impliedSumPct: Number((invSum * 100).toFixed(2)),
    stakes: stakes.map((s) => Number(s.toFixed(2))),
    guaranteedReturn: Number(guaranteedReturn.toFixed(2)),
    netProfit: Number(netProfit.toFixed(2)),
    roiPct: Number(roiPct.toFixed(2)),
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function convertFromDecimalOdds(decimalOdds: number) {
  if (!Number.isFinite(decimalOdds) || decimalOdds <= 1.001) return null;

  const impliedPct = (1 / decimalOdds) * 100;
  const american =
    decimalOdds >= 2.0
      ? `+${Math.round((decimalOdds - 1) * 100)}`
      : `${Math.round(-100 / (decimalOdds - 1))}`;

  const net = decimalOdds - 1;
  const denomBase = 100;
  const numBase = Math.round(net * denomBase);
  const divisor = gcd(numBase, denomBase);
  const fractional = `${numBase / divisor}/${denomBase / divisor}`;

  return {
    decimal: Number(decimalOdds.toFixed(2)),
    impliedPct: Number(impliedPct.toFixed(2)),
    american,
    fractional,
  };
}

export function americanToDecimal(americanInput: number): number | null {
  if (!Number.isFinite(americanInput) || Math.abs(americanInput) < 100) return null;
  if (americanInput > 0) {
    return Number((1 + americanInput / 100).toFixed(3));
  }
  return Number((1 + 100 / Math.abs(americanInput)).toFixed(3));
}
