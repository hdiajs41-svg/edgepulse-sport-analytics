import {
  DEFAULT_WHAT_IF,
  NbaMatch,
  NbaPrediction,
  WhatIfParams,
} from '../types/sports';
import { MatchInjuryImpact } from './footballPrediction';
import { probabilityToFairOdds } from './oddsCalculator';

const NBA_LEAGUE_AVG_RATING = 114.5;
const NBA_LEAGUE_AVG_PACE = 99.2;
const NBA_MARGIN_STD_DEV = 11.8;

export function calculateNbaFormScore(form: ('W' | 'L')[]): number {
  const weights = [0.65, 0.8, 1.0, 1.2, 1.35];
  let earned = 0;
  let total = 0;

  form.slice(-5).forEach((res, idx) => {
    const w = weights[idx] ?? 1;
    earned += (res === 'W' ? 1 : 0) * w;
    total += w;
  });

  if (total === 0) return 50;
  return Math.round((earned / total) * 100);
}

export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - prob : prob;
}

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function predictNbaMatch(
  match: NbaMatch,
  whatIf: WhatIfParams = DEFAULT_WHAT_IF,
  injury: MatchInjuryImpact = { homeMissingImpact: 0, awayMissingImpact: 0 }
): NbaPrediction {
  const { homeTeam, awayTeam } = match;

  const homeFormScore = calculateNbaFormScore(homeTeam.form);
  const awayFormScore = calculateNbaFormScore(awayTeam.form);

  // Replacement-adjusted point delta when stars sit out (teammates absorb ~32% of missing output)
  const injuryHomeDeltaPts = Number((-injury.homeMissingImpact * 0.68).toFixed(1));
  const injuryAwayDeltaPts = Number((-injury.awayMissingImpact * 0.68).toFixed(1));

  const homeNetRating = Number(
    (homeTeam.offensiveRating - homeTeam.defensiveRating + injuryHomeDeltaPts).toFixed(1)
  );
  const awayNetRating = Number(
    (awayTeam.offensiveRating - awayTeam.defensiveRating + injuryAwayDeltaPts).toFixed(1)
  );

  const rawPace = (homeTeam.pace + awayTeam.pace) / 2;
  const basePace = rawPace * 0.8 + NBA_LEAGUE_AVG_PACE * 0.2;
  const expectedPace = Number((basePace * whatIf.paceMultiplier).toFixed(1));

  const homeMatchupORtg =
    homeTeam.offensiveRating + (awayTeam.defensiveRating - NBA_LEAGUE_AVG_RATING) * 0.85;
  const awayMatchupORtg =
    awayTeam.offensiveRating + (homeTeam.defensiveRating - NBA_LEAGUE_AVG_RATING) * 0.85;

  const splitDelta = (homeTeam.homeWinPct - awayTeam.awayWinPct) * 2.2;
  const homeCourtBoost = Number(
    ((2.5 + splitDelta * 0.5) * whatIf.homeAdvantageMultiplier).toFixed(1)
  );

  const formPointsEdge =
    ((homeFormScore - awayFormScore) / 100) * 2.8 * whatIf.formWeight;

  const homeRestPenalty = homeTeam.restDays === 0 ? -1.7 : homeTeam.restDays >= 2 ? 0.4 : 0;
  const awayRestPenalty = awayTeam.restDays === 0 ? -1.9 : awayTeam.restDays >= 2 ? 0.4 : 0;
  const restAdjustment = Number((homeRestPenalty - awayRestPenalty).toFixed(1));

  const rawHomePts =
    (homeMatchupORtg * expectedPace) / 100 +
    homeCourtBoost * 0.55 +
    formPointsEdge * 0.5 +
    homeRestPenalty +
    injuryHomeDeltaPts;

  const rawAwayPts =
    (awayMatchupORtg * expectedPace) / 100 -
    homeCourtBoost * 0.45 -
    formPointsEdge * 0.5 +
    awayRestPenalty +
    injuryAwayDeltaPts;

  const expectedMargin = rawHomePts - rawAwayPts;

  let predictedSpread = roundToHalf(-expectedMargin);
  if (Object.is(predictedSpread, -0)) predictedSpread = 0;

  const homeWinProb = Math.min(
    0.95,
    Math.max(0.05, normalCdf(expectedMargin / NBA_MARGIN_STD_DEV))
  );
  const awayWinProb = 1 - homeWinProb;

  let homeScore = Math.round(rawHomePts);
  let awayScore = Math.round(rawAwayPts);
  if (homeScore === awayScore) {
    if (expectedMargin >= 0) homeScore += 1;
    else awayScore += 1;
  }

  const maxProb = Math.max(homeWinProb, awayWinProb);
  const confidence: NbaPrediction['confidence'] =
    maxProb >= 0.68 ? 'Hoch' : maxProb >= 0.57 ? 'Mittel' : 'Ausgeglichen';

  return {
    sport: 'nba',
    homeWinProb,
    awayWinProb,
    predictedSpread,
    predictedTotal: Number((rawHomePts + rawAwayPts).toFixed(1)),
    predictedScore: {
      home: homeScore,
      away: awayScore,
    },
    fairOdds: {
      home: probabilityToFairOdds(homeWinProb),
      away: probabilityToFairOdds(awayWinProb),
    },
    factors: {
      homeNetRating,
      awayNetRating,
      expectedPace,
      homeCourtBoost,
      homeFormScore,
      awayFormScore,
      restAdjustment,
      injuryHomeDeltaPts,
      injuryAwayDeltaPts,
    },
    confidence,
  };
}
