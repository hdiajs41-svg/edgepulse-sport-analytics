import { ValueBetResult } from '../types/sports';

/**
 * Converts a probability (0..1) into fair decimal odds (1 / p).
 */
export function probabilityToFairOdds(probability: number): number {
  const safeProb = Math.min(0.99, Math.max(0.01, probability));
  return Number((1 / safeProb).toFixed(2));
}

/**
 * Evaluates a bookmaker decimal odd against the model's probability.
 * Expected Value (EV%) = ((modelProb * bookmakerOdds) - 1) * 100
 */
export function calculateValueBet(
  modelProbability: number,
  bookmakerOdds: number
): ValueBetResult | null {
  if (!Number.isFinite(bookmakerOdds) || bookmakerOdds <= 1.0) {
    return null;
  }

  const safeProb = Math.min(0.99, Math.max(0.01, modelProbability));
  const fairOdds = probabilityToFairOdds(safeProb);
  const impliedProbability = 1 / bookmakerOdds;
  const expectedValuePct = (safeProb * bookmakerOdds - 1) * 100;
  const edgePct = (safeProb - impliedProbability) * 100;

  // Half-Kelly fraction (purely informational)
  const b = bookmakerOdds - 1;
  const rawKelly = (b * safeProb - (1 - safeProb)) / b;
  const kellyFractionPct = Math.min(10, Math.max(0, rawKelly * 0.5 * 100));

  return {
    bookmakerOdds: Number(bookmakerOdds.toFixed(2)),
    fairOdds,
    modelProbability: safeProb,
    impliedProbability,
    expectedValuePct: Number(expectedValuePct.toFixed(1)),
    edgePct: Number(edgePct.toFixed(1)),
    isValueBet: expectedValuePct > 0,
    kellyFractionPct: Number(kellyFractionPct.toFixed(1)),
  };
}

export function formatOdds(odds: number): string {
  return odds.toFixed(2).replace('.', ',');
}

export function formatPercent(prob: number): string {
  return `${Math.round(prob * 100)}%`;
}
