import {
  DEFAULT_WHAT_IF,
  EvaluatedPlayerProp,
  PlayerPropItem,
  PlayerStatus,
  SportMatch,
  WhatIfParams,
} from '../types/sports';
import { MatchInjuryImpact } from './footballPrediction';
import { normalCdf } from './nbaPrediction';
import { probabilityToFairOdds } from './oddsCalculator';

function poissonSurvivalOverLine(line: number, lambda: number): number {
  // P(X > line) where line is e.g. 0.5 or 1.5 -> k > floor(line)
  const threshold = Math.floor(line);
  let cdf = 0;
  let factorial = 1;
  for (let k = 0; k <= threshold; k++) {
    if (k > 1) factorial *= k;
    cdf += (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial;
  }
  return Math.min(0.94, Math.max(0.06, 1 - cdf));
}

export function getEffectivePlayerStatus(
  player: PlayerPropItem,
  overrides: Record<string, PlayerStatus>
): PlayerStatus {
  return overrides[player.id] ?? player.defaultStatus;
}

/**
 * Computes missing star impact for both teams of a match relative to baseline.
 * Note: Players whose defaultStatus is ALREADY 'out' in baseline data still count as missing
 * when toggled or kept 'out', while setting a 'fit' star to 'out' adds new impact!
 */
export function computeMatchInjuryImpact(
  match: SportMatch,
  allProps: PlayerPropItem[],
  overrides: Record<string, PlayerStatus>
): MatchInjuryImpact {
  const matchPlayers = allProps.filter((p) => p.matchId === match.id);
  let homeMissingImpact = 0;
  let awayMissingImpact = 0;

  for (const p of matchPlayers) {
    const status = getEffectivePlayerStatus(p, overrides);
    // Calculate delta relative to defaultStatus so default mock calibration stays centered,
    // while toggling any player Fit <-> Questionable <-> Out visibly shifts team strength!
    const statusWeight = (s: PlayerStatus) =>
      s === 'out' ? 1.0 : s === 'questionable' ? 0.3 : 0;

    const deltaWeight = statusWeight(status) - statusWeight(p.defaultStatus);
    const impact = deltaWeight * p.impactRating;

    if (p.teamId === match.homeTeam.id) {
      homeMissingImpact += impact;
    } else if (p.teamId === match.awayTeam.id) {
      awayMissingImpact += impact;
    }
  }

  return { homeMissingImpact, awayMissingImpact };
}

/**
 * Evaluates all Player Props with live Usage-Bump redistribution when teammates are OUT/Questionable
 * plus What-If Pace/Weather adjustments.
 */
export function evaluatePlayerProps(
  props: PlayerPropItem[],
  overrides: Record<string, PlayerStatus>,
  whatIf: WhatIfParams = DEFAULT_WHAT_IF
): EvaluatedPlayerProp[] {
  // Group players by (matchId + teamId) for teammate usage redistribution
  const teamGroups = new Map<string, PlayerPropItem[]>();
  for (const p of props) {
    const key = `${p.matchId}::${p.teamId}`;
    const list = teamGroups.get(key) ?? [];
    list.push(p);
    teamGroups.set(key, list);
  }

  return props.map((player) => {
    const effectiveStatus = getEffectivePlayerStatus(player, overrides);
    const key = `${player.matchId}::${player.teamId}`;
    const teammates = (teamGroups.get(key) ?? []).filter((t) => t.id !== player.id);

    // Sum freed usage from teammates who are OUT or Questionable
    let freedUsage = 0;
    let activeTeamUsagePool =
      effectiveStatus === 'out'
        ? 0
        : effectiveStatus === 'questionable'
        ? player.usageShare * 0.85
        : player.usageShare;

    for (const tm of teammates) {
      const tmStatus = getEffectivePlayerStatus(tm, overrides);
      if (tmStatus === 'out') {
        freedUsage += tm.usageShare * 0.68; // 68% of vacated shots/touches redistribute to remaining core
      } else if (tmStatus === 'questionable') {
        freedUsage += tm.usageShare * 0.16;
      }

      if (tmStatus === 'fit') {
        activeTeamUsagePool += tm.usageShare;
      } else if (tmStatus === 'questionable') {
        activeTeamUsagePool += tm.usageShare * 0.85;
      }
    }

    // Include ~0.38 baseline usage for non-listed role players on the roster
    const totalRemainingPool = Math.max(0.25, activeTeamUsagePool + 0.35);

    let usageBumpPct = 0;
    if (effectiveStatus !== 'out' && freedUsage > 0) {
      const playerWeight = player.usageShare / totalRemainingPool;
      const absorbedUsage = freedUsage * playerWeight;
      usageBumpPct = Number(((absorbedUsage / player.usageShare) * 100).toFixed(1));
    }

    // Questionable player has slight minutes-limit penalty (-6%)
    const ownHealthFactor =
      effectiveStatus === 'out'
        ? 0
        : effectiveStatus === 'questionable'
        ? 0.94
        : 1.0;

    const weatherMultiplier =
      player.sport === 'football'
        ? whatIf.weather === 'wind'
          ? 0.9
          : whatIf.weather === 'rain'
          ? 0.94
          : 1.0
        : 1.0;

    const adjustedProjection =
      effectiveStatus === 'out'
        ? 0
        : Number(
            (
              player.baseProjection *
              (1 + usageBumpPct / 100) *
              ownHealthFactor *
              whatIf.paceMultiplier *
              weatherMultiplier
            ).toFixed(2)
          );

    let overProb = 0.5;
    if (effectiveStatus === 'out') {
      overProb = 0.01;
    } else if (player.sport === 'football' || player.line <= 4.5) {
      // Discrete count distribution (Poisson) for goals/shots/3PM
      overProb = poissonSurvivalOverLine(player.line, Math.max(0.15, adjustedProjection));
    } else {
      // Continuous normal approx for NBA Points / Rebounds / Assists
      const stdDev = Math.max(2.4, adjustedProjection * 0.23);
      overProb = Math.min(
        0.93,
        Math.max(0.07, normalCdf((adjustedProjection - player.line) / stdDev))
      );
    }

    const underProb = 1 - overProb;
    const fairOverOdds = probabilityToFairOdds(overProb);
    const fairUnderOdds = probabilityToFairOdds(underProb);

    const overEvPct =
      effectiveStatus === 'out'
        ? -100
        : Number(((overProb * player.bookieOverOdds - 1) * 100).toFixed(1));
    const underEvPct =
      effectiveStatus === 'out'
        ? -100
        : Number(((underProb * player.bookieUnderOdds - 1) * 100).toFixed(1));

    const recommendedSide: 'over' | 'under' =
      overEvPct >= underEvPct ? 'over' : 'under';
    const bestEvPct = Math.max(overEvPct, underEvPct);

    const hitRateL10 = player.last10.filter((v) => v > player.line).length;

    return {
      ...player,
      effectiveStatus,
      adjustedProjection,
      usageBumpPct,
      overProb,
      underProb,
      fairOverOdds,
      fairUnderOdds,
      overEvPct,
      underEvPct,
      recommendedSide,
      bestEvPct,
      hitRateL10,
    };
  });
}
