import {
  BetSlipLeg,
  PaperTradeTicket,
  SportMatch,
} from '../types/sports';

type LegOutcome = 'won' | 'lost' | 'push' | 'pending';

function extractNumberFromText(text: string): number | null {
  const match = text.match(/([+-]?\d+(?:[.,]\d+)?)/);
  if (!match) return null;
  const num = parseFloat(match[1].replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

function evaluateLegAgainstMatch(
  leg: BetSlipLeg,
  match: SportMatch | undefined
): LegOutcome {
  if (!match || match.liveStatus !== 'post') return 'pending';
  if (match.liveHomeScore === undefined || match.liveAwayScore === undefined) {
    return 'pending';
  }

  const h = match.liveHomeScore;
  const a = match.liveAwayScore;
  const total = h + a;

  if (leg.marketType === '1X2 / Moneyline') {
    if (leg.side === 'home') return h > a ? 'won' : 'lost';
    if (leg.side === 'away') return a > h ? 'won' : 'lost';
    if (leg.side === 'draw') return h === a ? 'won' : 'lost';
  }

  if (leg.marketType === 'Über / Unter') {
    const line = extractNumberFromText(leg.selectionLabel) ?? match.marketOdds.totalLine;
    if (total === line) return 'push';
    if (leg.side === 'over') return total > line ? 'won' : 'lost';
    if (leg.side === 'under') return total < line ? 'won' : 'lost';
  }

  if (leg.marketType === 'Spread / Handicap') {
    const spread = extractNumberFromText(leg.selectionLabel) ?? match.marketOdds.spreadLine ?? 0;
    const adjustedDiff = leg.side === 'home' ? h - a + spread : a - h + spread;
    if (adjustedDiff === 0) return 'push';
    return adjustedDiff > 0 ? 'won' : 'lost';
  }

  return 'pending';
}

export function autoSettlePaperTickets(
  tickets: PaperTradeTicket[],
  matches: SportMatch[]
): { updatedTickets: PaperTradeTicket[]; settledCount: number } {
  const matchById = new Map<string, SportMatch>();
  for (const m of matches) {
    matchById.set(m.id, m);
  }

  let settledCount = 0;

  const updatedTickets = tickets.map((ticket) => {
    if (ticket.status !== 'open' || ticket.legs.length === 0) {
      return ticket;
    }

    const outcomes = ticket.legs.map((leg) =>
      evaluateLegAgainstMatch(leg, matchById.get(leg.matchId))
    );

    let nextStatus: PaperTradeTicket['status'] = 'open';
    if (outcomes.includes('lost')) {
      nextStatus = 'lost';
    } else if (outcomes.every((o) => o === 'won' || o === 'push')) {
      nextStatus = outcomes.every((o) => o === 'push') ? 'push' : 'won';
    }

    if (nextStatus === 'open') return ticket;

    settledCount += 1;

    return {
      ...ticket,
      status: nextStatus,
      settledAt: new Date().toISOString(),
    };
  });

  return { updatedTickets, settledCount };
}
