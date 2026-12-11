import {
  DEFAULT_WHAT_IF,
  FootballMatch,
  FootballPrediction,
  FormResult,
  ScorelineProbability,
  WhatIfParams,
} from '../types/sports';
import { probabilityToFairOdds } from './oddsCalculator';

const LEAGUE_AVG_GOALS = 1.42;
const MAX_GOALS_MATRIX = 7;

export interface MatchInjuryImpact {
  homeMissingImpact: number;
  awayMissingImpact: number;
}

export function calculateFootballFormScore(form: FormResult[]): number {
  const weights = [0.65, 0.8, 1.0, 1.2, 1.35];
  let weightedPoints = 0;
  let maxPoints = 0;

  form.slice(-5).forEach((result, idx) => {
    const w = weights[idx] ?? 1;
    const pts = result === 'W' ? 3 : result === 'D' ? 1 : 0;
    weightedPoints += pts * w;
    maxPoints += 3 * w;
  });

  if (maxPoints === 0) return 50;
  return Math.round((weightedPoints / maxPoints) * 100);
}

function factorial(n: number): number {
  if (n <= 1) return 1;
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

function poissonPmf(k: number, lambda: number): number {
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

function dixonColesTau(
  homeGoals: number,
  awayGoals: number,
  lambdaHome: number,
  lambdaAway: number,
  rho = -0.08
): number {
  if (homeGoals === 0 && awayGoals === 0) {
    return 1 - lambdaHome * lambdaAway * rho;
  }
  if (homeGoals === 0 && awayGoals === 1) {
    return 1 + lambdaHome * rho;
  }
  if (homeGoals === 1 && awayGoals === 0) {
    return 1 + lambdaAway * rho;
  }
  if (homeGoals === 1 && awayGoals === 1) {
    return 1 - rho;
  }
  return 1;
}

export function predictFootballMatch(
  match: FootballMatch,
  whatIf: WhatIfParams = DEFAULT_WHAT_IF,
  injury: MatchInjuryImpact = { homeMissingImpact: 0, awayMissingImpact: 0 }
): FootballPrediction {
  const { homeTeam, awayTeam } = match;

  const homeFormScore = calculateFootballFormScore(homeTeam.form);
  const awayFormScore = calculateFootballFormScore(awayTeam.form);

  const baseHomeLambda =
    (homeTeam.goalsScoredPerGame * awayTeam.goalsConcededPerGame) / LEAGUE_AVG_GOALS;
  const baseAwayLambda =
    (awayTeam.goalsScoredPerGame * homeTeam.goalsConcededPerGame) / LEAGUE_AVG_GOALS;

  const effectiveHomeElo = homeTeam.elo - injury.homeMissingImpact;
  const effectiveAwayElo = awayTeam.elo - injury.awayMissingImpact;

  const homeEloAdv = 55 * whatIf.homeAdvantageMultiplier;
  const eloDiff = effectiveHomeElo + homeEloAdv - effectiveAwayElo;
  const eloFactor = Math.max(-0.34, Math.min(0.34, eloDiff / 900));

  const venueBoost =
    ((homeTeam.homeStrength - awayTeam.awayStrength) / 260) *
    whatIf.homeAdvantageMultiplier;
  const formBoost =
    ((homeFormScore - awayFormScore) / 420) * whatIf.formWeight;
  const gdBoost = (homeTeam.goalDifference - awayTeam.goalDifference) / 220;

  const homeAdvantageGoals = Number(
    ((0.24 + Math.max(0, venueBoost) * 0.5) * whatIf.homeAdvantageMultiplier).toFixed(2)
  );

  // Weather impact on expected goal creation
  const weatherGoalMultiplier =
    whatIf.weather === 'wind' ? 0.86 : whatIf.weather === 'rain' ? 0.91 : 1.0;

  // Direct offensive xG drop from missing stars
  const injuryHomeDeltaGoals = Number((-(injury.homeMissingImpact / 220)).toFixed(2));
  const injuryAwayDeltaGoals = Number((-(injury.awayMissingImpact / 220)).toFixed(2));

  const homeAdvMultiplier = 1 + 0.09 * whatIf.homeAdvantageMultiplier;
  const awayDisadvMultiplier = 1 - 0.07 * Math.min(1.5, whatIf.homeAdvantageMultiplier);

  const rawLambdaHome =
    baseHomeLambda *
      (homeAdvMultiplier +
        eloFactor * 0.55 +
        venueBoost * 0.45 +
        formBoost * 0.4 +
        gdBoost * 0.2) *
      whatIf.paceMultiplier *
      weatherGoalMultiplier +
    injuryHomeDeltaGoals * 0.55;

  const rawLambdaAway =
    baseAwayLambda *
      (awayDisadvMultiplier -
        eloFactor * 0.5 -
        venueBoost * 0.35 -
        formBoost * 0.35 -
        gdBoost * 0.15) *
      whatIf.paceMultiplier *
      weatherGoalMultiplier +
    injuryAwayDeltaGoals * 0.55;

  const lambdaHome = Math.max(0.3, Math.min(4.2, rawLambdaHome));
  const lambdaAway = Math.max(0.25, Math.min(3.9, rawLambdaAway));

  const rho = whatIf.weather === 'normal' ? -0.08 : -0.12;
  const scorelines: ScorelineProbability[] = [];
  let poissonHomeWin = 0;
  let poissonDraw = 0;
  let poissonAwayWin = 0;
  let over25Prob = 0;
  let bttsProb = 0;
  let totalMass = 0;

  for (let h = 0; h <= MAX_GOALS_MATRIX; h++) {
    const pH = poissonPmf(h, lambdaHome);
    for (let a = 0; a <= MAX_GOALS_MATRIX; a++) {
      const pA = poissonPmf(a, lambdaAway);
      const tau = dixonColesTau(h, a, lambdaHome, lambdaAway, rho);
      const prob = Math.max(0, pH * pA * tau);
      totalMass += prob;
      scorelines.push({ home: h, away: a, probability: prob });
    }
  }

  const normalizedScorelines = scorelines.map((s) => ({
    ...s,
    probability: s.probability / totalMass,
  }));

  for (const s of normalizedScorelines) {
    if (s.home > s.away) poissonHomeWin += s.probability;
    else if (s.home === s.away) poissonDraw += s.probability;
    else poissonAwayWin += s.probability;

    if (s.home + s.away > 2.5) over25Prob += s.probability;
    if (s.home >= 1 && s.away >= 1) bttsProb += s.probability;
  }

  const eloExpectedHome = 1 / (1 + Math.pow(10, -eloDiff / 400));
  const eloDraw = Math.max(0.16, 0.28 - Math.abs(eloExpectedHome - 0.5) * 0.35);
  const eloHome = eloExpectedHome * (1 - eloDraw);
  const eloAway = (1 - eloExpectedHome) * (1 - eloDraw);

  let homeWinProb = poissonHomeWin * 0.82 + eloHome * 0.18;
  let drawProb = poissonDraw * 0.82 + eloDraw * 0.18;
  let awayWinProb = poissonAwayWin * 0.82 + eloAway * 0.18;

  const sum = homeWinProb + drawProb + awayWinProb;
  homeWinProb /= sum;
  drawProb /= sum;
  awayWinProb /= sum;

  normalizedScorelines.sort((a, b) => b.probability - a.probability);
  const topScorelines = normalizedScorelines.slice(0, 5);
  const bestScore = topScorelines[0] ?? { home: 1, away: 1, probability: 0.12 };

  const maxProb = Math.max(homeWinProb, drawProb, awayWinProb);
  const confidence: FootballPrediction['confidence'] =
    maxProb >= 0.56 ? 'Hoch' : maxProb >= 0.44 ? 'Mittel' : 'Ausgeglichen';

  return {
    sport: 'football',
    homeWinProb,
    drawProb,
    awayWinProb,
    expectedHomeGoals: Number(lambdaHome.toFixed(2)),
    expectedAwayGoals: Number(lambdaAway.toFixed(2)),
    predictedScore: {
      home: bestScore.home,
      away: bestScore.away,
    },
    fairOdds: {
      home: probabilityToFairOdds(homeWinProb),
      draw: probabilityToFairOdds(drawProb),
      away: probabilityToFairOdds(awayWinProb),
    },
    topScorelines,
    factors: {
      eloDiff: Math.round(effectiveHomeElo - effectiveAwayElo),
      homeAdvantageGoals,
      homeFormScore,
      awayFormScore,
      over25Prob,
      bttsProb,
      injuryHomeDeltaGoals,
      injuryAwayDeltaGoals,
    },
    confidence,
  };
}
