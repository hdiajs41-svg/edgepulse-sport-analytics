import {
  MatchPrediction,
  MonteCarloResult,
  SportMatch,
} from '../types/sports';

function samplePoisson(lambda: number): number {
  const L = Math.exp(-Math.max(0.05, lambda));
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k < 16);
  return k - 1;
}

function sampleStandardNormal(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Runs 10,000 stochastic match simulations right in the browser.
 */
export function runMonteCarloSimulation(
  match: SportMatch,
  prediction: MatchPrediction,
  iterations = 10000
): MonteCarloResult {
  if (match.sport === 'football' && prediction.sport === 'football') {
    let homeWins = 0;
    let draws = 0;
    let awayWins = 0;
    let totalHomeGoals = 0;
    let totalAwayGoals = 0;
    let overHits = 0;
    const overLine = match.marketOdds.totalLine ?? 2.5;

    const scoreMap = new Map<string, number>();
    const totalGoalsBuckets = [0, 0, 0, 0, 0, 0, 0]; // 0,1,2,3,4,5,6+

    for (let i = 0; i < iterations; i++) {
      // Shared game-tempo shock (gamma-like variance) for realistic tail outcomes
      const tempoShock = Math.max(0.72, Math.min(1.32, 1 + sampleStandardNormal() * 0.11));
      const h = samplePoisson(prediction.expectedHomeGoals * tempoShock);
      const a = samplePoisson(prediction.expectedAwayGoals * tempoShock);

      totalHomeGoals += h;
      totalAwayGoals += a;

      if (h > a) homeWins++;
      else if (h === a) draws++;
      else awayWins++;

      const sum = h + a;
      if (sum > overLine) overHits++;

      const bIdx = Math.min(6, sum);
      totalGoalsBuckets[bIdx]++;

      const key = `${h} : ${a}`;
      scoreMap.set(key, (scoreMap.get(key) ?? 0) + 1);
    }

    const topOutcomes = Array.from(scoreMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({
        label,
        pct: Number(((count / iterations) * 100).toFixed(1)),
      }));

    const distribution = totalGoalsBuckets.map((count, idx) => ({
      bucket: idx === 6 ? '6+ Tore' : `${idx} ${idx === 1 ? 'Tor' : 'Tore'}`,
      pct: Number(((count / iterations) * 100).toFixed(1)),
      isOverLine: idx > overLine,
    }));

    const homeIsFav = prediction.homeWinProb >= prediction.awayWinProb;
    const upsetCount = homeIsFav ? awayWins : homeWins;
    const underdogName = homeIsFav ? match.awayTeam.shortName : match.homeTeam.shortName;

    return {
      iterations,
      homeWinPct: Number(((homeWins / iterations) * 100).toFixed(1)),
      drawPct: Number(((draws / iterations) * 100).toFixed(1)),
      awayWinPct: Number(((awayWins / iterations) * 100).toFixed(1)),
      upsetRiskPct: Number(((upsetCount / iterations) * 100).toFixed(1)),
      underdogName,
      avgHomeScore: Number((totalHomeGoals / iterations).toFixed(2)),
      avgAwayScore: Number((totalAwayGoals / iterations).toFixed(2)),
      overLine,
      overHitPct: Number(((overHits / iterations) * 100).toFixed(1)),
      topOutcomes,
      distribution,
    };
  }

  // NBA 10,000x Simulation
  if (match.sport === 'nba' && prediction.sport === 'nba') {
    const meanTotal = prediction.predictedTotal;
    const meanMargin = -prediction.predictedSpread; // positive = home favored
    const overLine = match.marketOdds.totalLine ?? 226.5;

    let homeWins = 0;
    let awayWins = 0;
    let sumHome = 0;
    let sumAway = 0;
    let overHits = 0;

    const marginBuckets = new Map<string, number>();
    // Total points buckets around overLine
    const center = Math.round(overLine / 10) * 10;
    const bucketDefs = [
      { label: `< ${center - 15}`, min: -999, max: center - 15 },
      { label: `${center - 15}–${center - 6}`, min: center - 15, max: center - 5 },
      { label: `${center - 5}–${center + 4}`, min: center - 5, max: center + 5 },
      { label: `${center + 5}–${center + 14}`, min: center + 5, max: center + 15 },
      { label: `${center + 15}–${center + 24}`, min: center + 15, max: center + 25 },
      { label: `${center + 25}+`, min: center + 25, max: 999 },
    ];
    const bucketCounts = new Array(bucketDefs.length).fill(0);

    for (let i = 0; i < iterations; i++) {
      // Independent pace shock (std ~14.5 total pts) & margin shock (std ~11.8 pts)
      const simTotal = meanTotal + sampleStandardNormal() * 14.5;
      const simMargin = meanMargin + sampleStandardNormal() * 11.8;

      let h = Math.round((simTotal + simMargin) / 2);
      let a = Math.round((simTotal - simMargin) / 2);

      // Overtime resolution if tied
      if (h === a) {
        const otMargin = sampleStandardNormal() * 4.5 + meanMargin * 0.12;
        if (otMargin >= 0) {
          h += 10;
          a += 7;
        } else {
          h += 7;
          a += 10;
        }
      }

      sumHome += h;
      sumAway += a;
      if (h > a) homeWins++;
      else awayWins++;

      const tot = h + a;
      if (tot > overLine) overHits++;

      for (let b = 0; b < bucketDefs.length; b++) {
        if (tot >= bucketDefs[b].min && tot < bucketDefs[b].max) {
          bucketCounts[b]++;
          break;
        }
      }

      const diff = h - a;
      const winner = diff > 0 ? match.homeTeam.shortName : match.awayTeam.shortName;
      const abs = Math.abs(diff);
      const band =
        abs <= 5
          ? '+1 bis +5'
          : abs <= 10
          ? '+6 bis +10'
          : abs <= 15
          ? '+11 bis +15'
          : '+16+ (Blowout)';
      const mKey = `${winner} ${band}`;
      marginBuckets.set(mKey, (marginBuckets.get(mKey) ?? 0) + 1);
    }

    const topOutcomes = Array.from(marginBuckets.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({
        label,
        pct: Number(((count / iterations) * 100).toFixed(1)),
      }));

    const distribution = bucketDefs.map((def, idx) => ({
      bucket: `${def.label} Pkt`,
      pct: Number(((bucketCounts[idx] / iterations) * 100).toFixed(1)),
      isOverLine: def.min >= overLine - 2,
    }));

    const homeIsFav = prediction.homeWinProb >= prediction.awayWinProb;
    const upsetCount = homeIsFav ? awayWins : homeWins;
    const underdogName = homeIsFav ? match.awayTeam.shortName : match.homeTeam.shortName;

    return {
      iterations,
      homeWinPct: Number(((homeWins / iterations) * 100).toFixed(1)),
      drawPct: 0,
      awayWinPct: Number(((awayWins / iterations) * 100).toFixed(1)),
      upsetRiskPct: Number(((upsetCount / iterations) * 100).toFixed(1)),
      underdogName,
      avgHomeScore: Number((sumHome / iterations).toFixed(1)),
      avgAwayScore: Number((sumAway / iterations).toFixed(1)),
      overLine,
      overHitPct: Number(((overHits / iterations) * 100).toFixed(1)),
      topOutcomes,
      distribution,
    };
  }

  throw new Error('Incompatible match and prediction sport types');
}
