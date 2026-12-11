import {
  BetSlipLeg,
  CorrelationPair,
  EvaluatedPlayerProp,
  MatchPrediction,
  SportMatch,
} from '../types/sports';
import { probabilityToFairOdds } from './oddsCalculator';

/**
 * Analyzes pairwise correlations between legs in the Bet-Builder / Slip
 * and computes correlation-adjusted combined probability and fair parlay odds.
 */
export function analyzeSlipCorrelations(legs: BetSlipLeg[]): {
  pairs: CorrelationPair[];
  correlationMultiplier: number;
  naiveProb: number;
  adjustedProb: number;
  combinedBookieOdds: number;
  adjustedFairOdds: number;
  expectedValuePct: number;
  hasConflict: boolean;
} {
  if (legs.length === 0) {
    return {
      pairs: [],
      correlationMultiplier: 1,
      naiveProb: 0,
      adjustedProb: 0,
      combinedBookieOdds: 1,
      adjustedFairOdds: 1,
      expectedValuePct: 0,
      hasConflict: false,
    };
  }

  const combinedBookieOdds = Number(
    legs.reduce((acc, l) => acc * l.bookieOdds, 1).toFixed(2)
  );
  const naiveProb = legs.reduce((acc, l) => acc * l.modelProb, 1);

  const pairs: CorrelationPair[] = [];
  let totalCorrBoost = 0;
  let hasConflict = false;

  for (let i = 0; i < legs.length; i++) {
    for (let j = i + 1; j < legs.length; j++) {
      const a = legs[i];
      const b = legs[j];

      if (a.matchId !== b.matchId) {
        continue; // Different games are statistically independent
      }

      let coeff = 0;
      let explanation = 'Gleiches Spiel – leichte Kontext-Abhängigkeit.';

      // 1. Direct conflict on same market
      if (
        a.marketType === b.marketType &&
        a.marketType !== 'Player Prop' &&
        a.side !== b.side
      ) {
        coeff = -0.92;
        explanation =
          'Direkter Widerspruch: Gegenläufige Ausgänge auf demselben Markt im gleichen Spiel!';
      } else if (
        a.playerId &&
        b.playerId &&
        a.playerId === b.playerId &&
        a.side !== b.side
      ) {
        coeff = -0.92;
        explanation = 'Widerspruch: Über und Unter auf denselben Spieler!';
      }
      // 2. Team Win / Spread + Player Prop
      else if (
        (a.marketType === '1X2 / Moneyline' || a.marketType === 'Spread / Handicap') &&
        b.marketType === 'Player Prop'
      ) {
        const sameTeam = a.teamId && b.teamId && a.teamId === b.teamId;
        if (sameTeam && b.side === 'over') {
          coeff = 0.38;
          explanation =
            'Positive Synergie: Überdurchschnittliche Offensivleistung des Stars erhöht die Siegwahrscheinlichkeit seines Teams.';
        } else if (sameTeam && b.side === 'under') {
          coeff = -0.26;
          explanation =
            'Gegenläufig: Bleibt der Star unter seiner Linie, sinkt meist auch das Offensiv-Potenzial des Teams.';
        } else if (!sameTeam && b.side === 'over') {
          coeff = -0.18;
          explanation =
            'Leichte Reibung: Ein starkes Spiel des gegnerischen Stars erschwert den Sieg/Spread.';
        } else {
          coeff = 0.22;
          explanation =
            'Positive Synergie: Schwache Offensivausbeute des Gegners stützt den Favoritensieg.';
        }
      } else if (
        b.marketType !== 'Player Prop' &&
        (b.marketType === '1X2 / Moneyline' || b.marketType === 'Spread / Handicap') &&
        a.marketType === 'Player Prop'
      ) {
        const sameTeam = a.teamId && b.teamId && a.teamId === b.teamId;
        if (sameTeam && a.side === 'over') {
          coeff = 0.38;
          explanation =
            'Positive Synergie: Trifft/punktet der Star über Schnitt, gewinnt sein Team signifikant häufiger.';
        } else if (sameTeam && a.side === 'under') {
          coeff = -0.26;
          explanation =
            'Gegenläufig: Schwache Ausbeute des Schlüsselspielers bremst den Team-Erfolg.';
        } else {
          coeff = a.side === 'over' ? -0.18 : 0.22;
          explanation =
            a.side === 'over'
              ? 'Leichter Konflikt zwischen Gegner-Prop und Team-Sieg.'
              : 'Gute Defensiv-Korrelation (Gegner Unter + Team Sieg).';
        }
      }
      // 3. Match Total (Over/Under) + Player Prop
      else if (
        (a.marketType === 'Über / Unter' && b.marketType === 'Player Prop') ||
        (b.marketType === 'Über / Unter' && a.marketType === 'Player Prop')
      ) {
        const totalLeg = a.marketType === 'Über / Unter' ? a : b;
        const propLeg = a.marketType === 'Player Prop' ? a : b;
        if (totalLeg.side === propLeg.side) {
          coeff = 0.44;
          explanation =
            totalLeg.side === 'over'
              ? 'Starke Tempo-Synergie: Ein torreiches/punktereiches Spiel hebt automatisch Spieler-Overs.'
              : 'Defensiv-Synergie: Ein langsames Spiel stützt sowohl Gesamt-Unter als auch Spieler-Unter.';
        } else {
          coeff = -0.34;
          explanation =
            'Gegenläufig: Spiel-Gesamtlinie und Spieler-Prop wetten auf entgegengesetztes Spieltempo.';
        }
      }
      // 4. Two Player Props in the same game
      else if (a.marketType === 'Player Prop' && b.marketType === 'Player Prop') {
        const sameTeam = a.teamId && b.teamId && a.teamId === b.teamId;
        if (sameTeam && a.side === 'over' && b.side === 'over') {
          coeff = -0.19;
          explanation =
            'Usage-Kannibalisierung: Zwei Teamkollegen konkurrieren um begrenzte Abschlüsse/Würfe.';
        } else if (!sameTeam && a.side === 'over' && b.side === 'over') {
          coeff = 0.26;
          explanation =
            'Shootout-Synergie: Enges High-Pace-Spiel hält beide Stars mit voller Spielzeit auf dem Feld.';
        } else {
          coeff = 0.08;
          explanation = 'Leichte Spielverlauf-Kopplung im selben Match.';
        }
      }
      // 5. Favorite Win + Match Over/Under
      else if (
        (a.marketType === '1X2 / Moneyline' && b.marketType === 'Über / Unter') ||
        (b.marketType === '1X2 / Moneyline' && a.marketType === 'Über / Unter')
      ) {
        const winLeg = a.marketType === '1X2 / Moneyline' ? a : b;
        const totLeg = a.marketType === 'Über / Unter' ? a : b;
        if (winLeg.side === 'draw' && totLeg.side === 'over') {
          coeff = -0.22;
          explanation =
            'Leichter Konflikt: Viele Fußball-Unentschieden enden 0:0 oder 1:1 (Unter 2,5).';
        } else if (winLeg.modelProb >= 0.58 && totLeg.side === 'over') {
          coeff = 0.21;
          explanation =
            'Offensiv-Synergie: Dominante Favoritensiege gehen häufig mit hohen Tor-/Punktezahlen einher.';
        } else {
          coeff = -0.12;
          explanation = 'Leicht gegenläufige Tor-/Siegverteilung.';
        }
      }

      const type: CorrelationPair['type'] =
        coeff >= 0.15 ? 'synergy' : coeff <= -0.15 ? 'conflict' : 'neutral';

      if (type === 'conflict') hasConflict = true;
      totalCorrBoost += coeff * 0.28;

      pairs.push({
        legAId: a.id,
        legBId: b.id,
        legALabel: a.selectionLabel,
        legBLabel: b.selectionLabel,
        coefficient: Number(coeff.toFixed(2)),
        type,
        explanation,
      });
    }
  }

  const correlationMultiplier = Math.max(0.15, Math.min(1.45, 1 + totalCorrBoost));
  const adjustedProb = Math.min(0.95, Math.max(0.005, naiveProb * correlationMultiplier));
  const adjustedFairOdds = probabilityToFairOdds(adjustedProb);
  const expectedValuePct = Number(
    ((adjustedProb * combinedBookieOdds - 1) * 100).toFixed(1)
  );

  return {
    pairs,
    correlationMultiplier: Number(correlationMultiplier.toFixed(2)),
    naiveProb,
    adjustedProb,
    combinedBookieOdds,
    adjustedFairOdds,
    expectedValuePct,
    hasConflict,
  };
}

export interface AutoComboPreset {
  id: 'safe' | 'value' | 'sgp';
  title: string;
  subtitle: string;
  badge: string;
  legs: BetSlipLeg[];
}

/**
 * Generates 3 smart 1-Click Combos: Sicher (Anchor), Value (+EV), and Same-Game-Parlay (Correlated).
 */
export function generateAutoCombos(
  matches: Array<{ match: SportMatch; prediction: MatchPrediction }>,
  evaluatedProps: EvaluatedPlayerProp[]
): AutoComboPreset[] {
  const candidateMatchLegs: Array<BetSlipLeg & { evPct: number }> = [];

  for (const { match, prediction } of matches) {
    const title = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;

    // Home Moneyline / 1
    const homeEv = (prediction.homeWinProb * match.marketOdds.home - 1) * 100;
    candidateMatchLegs.push({
      id: `leg-${match.id}-home`,
      matchId: match.id,
      sport: match.sport,
      matchTitle: title,
      selectionLabel: `${match.homeTeam.name} Sieg`,
      marketType: '1X2 / Moneyline',
      side: 'home',
      teamId: match.homeTeam.id,
      bookieOdds: match.marketOdds.home,
      fairOdds: prediction.fairOdds.home,
      modelProb: prediction.homeWinProb,
      evPct: homeEv,
    });

    // Away Moneyline / 2
    const awayEv = (prediction.awayWinProb * match.marketOdds.away - 1) * 100;
    candidateMatchLegs.push({
      id: `leg-${match.id}-away`,
      matchId: match.id,
      sport: match.sport,
      matchTitle: title,
      selectionLabel: `${match.awayTeam.name} Sieg`,
      marketType: '1X2 / Moneyline',
      side: 'away',
      teamId: match.awayTeam.id,
      bookieOdds: match.marketOdds.away,
      fairOdds: prediction.fairOdds.away,
      modelProb: prediction.awayWinProb,
      evPct: awayEv,
    });

    // Football Over 2.5
    if (match.sport === 'football' && prediction.sport === 'football') {
      const overProb = prediction.factors.over25Prob;
      const overEv = (overProb * match.marketOdds.overOdds - 1) * 100;
      candidateMatchLegs.push({
        id: `leg-${match.id}-over`,
        matchId: match.id,
        sport: 'football',
        matchTitle: title,
        selectionLabel: `Über ${match.marketOdds.totalLine} Tore`,
        marketType: 'Über / Unter',
        side: 'over',
        bookieOdds: match.marketOdds.overOdds,
        fairOdds: probabilityToFairOdds(overProb),
        modelProb: overProb,
        evPct: overEv,
      });
    }
  }

  const candidatePropLegs: Array<BetSlipLeg & { evPct: number }> = evaluatedProps
    .filter((p) => p.effectiveStatus !== 'out')
    .map((p) => {
      const isOver = p.recommendedSide === 'over';
      const prob = isOver ? p.overProb : p.underProb;
      const bookie = isOver ? p.bookieOverOdds : p.bookieUnderOdds;
      const fair = isOver ? p.fairOverOdds : p.fairUnderOdds;
      return {
        id: `leg-prop-${p.id}-${p.recommendedSide}`,
        matchId: p.matchId,
        sport: p.sport,
        matchTitle: `${p.teamShort} vs. ${p.opponentShort}`,
        selectionLabel: `${p.playerName} ${isOver ? 'Über' : 'Unter'} ${p.line} ${p.propCategory}`,
        marketType: 'Player Prop',
        side: p.recommendedSide,
        teamId: p.teamId,
        playerId: p.id,
        bookieOdds: bookie,
        fairOdds: fair,
        modelProb: prob,
        evPct: p.bestEvPct,
      };
    });

  // 1. Sicher (Top 3 distinct-match highest probability picks)
  const safePool = [...candidateMatchLegs, ...candidatePropLegs]
    .filter((l) => l.evPct > -2)
    .sort((a, b) => b.modelProb - a.modelProb);
  const safeLegs: BetSlipLeg[] = [];
  const usedSafeMatches = new Set<string>();
  for (const item of safePool) {
    if (!usedSafeMatches.has(item.matchId)) {
      safeLegs.push(item);
      usedSafeMatches.add(item.matchId);
    }
    if (safeLegs.length === 3) break;
  }

  // 2. Value (Top 3 distinct-match highest +EV% picks)
  const valuePool = [...candidateMatchLegs, ...candidatePropLegs].sort(
    (a, b) => b.evPct - a.evPct
  );
  const valueLegs: BetSlipLeg[] = [];
  const usedValueMatches = new Set<string>();
  for (const item of valuePool) {
    if (!usedValueMatches.has(item.matchId)) {
      valueLegs.push(item);
      usedValueMatches.add(item.matchId);
    }
    if (valueLegs.length === 3) break;
  }

  // 3. Same-Game-Parlay (Positively correlated 3-leg SGP on a featured match)
  let sgpLegs: BetSlipLeg[] = [];
  for (const { match, prediction } of matches) {
    const matchOverProps = evaluatedProps.filter(
      (p) =>
        p.matchId === match.id &&
        p.teamId === match.homeTeam.id &&
        p.effectiveStatus !== 'out' &&
        p.overProb >= 0.54
    );
    if (prediction.homeWinProb >= 0.56 && matchOverProps.length > 0) {
      const star = matchOverProps.sort((a, b) => b.overEvPct - a.overEvPct)[0];
      const title = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;
      const overProb =
        prediction.sport === 'football'
          ? prediction.factors.over25Prob
          : 0.54;

      sgpLegs = [
        {
          id: `leg-${match.id}-home`,
          matchId: match.id,
          sport: match.sport,
          matchTitle: title,
          selectionLabel: `${match.homeTeam.name} Sieg`,
          marketType: '1X2 / Moneyline',
          side: 'home',
          teamId: match.homeTeam.id,
          bookieOdds: match.marketOdds.home,
          fairOdds: prediction.fairOdds.home,
          modelProb: prediction.homeWinProb,
        },
        {
          id: `leg-prop-${star.id}-over`,
          matchId: match.id,
          sport: match.sport,
          matchTitle: title,
          selectionLabel: `${star.playerName} Über ${star.line} ${star.propCategory}`,
          marketType: 'Player Prop',
          side: 'over',
          teamId: star.teamId,
          playerId: star.id,
          bookieOdds: star.bookieOverOdds,
          fairOdds: star.fairOverOdds,
          modelProb: star.overProb,
        },
        {
          id: `leg-${match.id}-over`,
          matchId: match.id,
          sport: match.sport,
          matchTitle: title,
          selectionLabel: `Über ${match.marketOdds.totalLine} ${
            match.sport === 'football' ? 'Tore' : 'Punkte'
          }`,
          marketType: 'Über / Unter',
          side: 'over',
          bookieOdds: match.marketOdds.overOdds,
          fairOdds: probabilityToFairOdds(overProb),
          modelProb: overProb,
        },
      ];
      break;
    }
  }

  return [
    {
      id: 'safe',
      title: 'Sicher (Favoriten-Anker)',
      subtitle: '3 unabhängige Top-Favoriten mit höchster Modell-Wahrscheinlichkeit',
      badge: 'Hohe Trefferquote',
      legs: safeLegs,
    },
    {
      id: 'value',
      title: 'Max-Value (+EV Kombi)',
      subtitle: 'Die 3 stärksten mathematischen Quoten-Edges des Spieltags',
      badge: 'Max +EV Edge',
      legs: valueLegs,
    },
    {
      id: 'sgp',
      title: 'Same-Game-Parlay (Synergie)',
      subtitle: 'Positiv korrelierte 3er-Kombi (Favoritensieg + Star-Over + Spiel-Over)',
      badge: '+Korrelations-Boost',
      legs: sgpLegs.length > 0 ? sgpLegs : safeLegs.slice(0, 2),
    },
  ];
}
