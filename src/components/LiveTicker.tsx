import { AlertTriangle, Flame, Radio, TrendingDown } from 'lucide-react';
import { LIVE_TICKER_EVENTS } from '../data/tickerAndTrendsMock';
import { MatchPrediction, SportMatch, TickerEvent } from '../types/sports';
import { formatGermanDateTime } from '../utils/dateTime';

interface LiveTickerProps {
  items: Array<{ match: SportMatch; prediction: MatchPrediction }>;
  onSelectMatch: (matchId: string) => void;
}

function CategoryBadge({ category }: { category: TickerEvent['category'] }) {
  if (category === 'SHARP') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
        <Flame className="h-3 w-3" /> SHARP
      </span>
    );
  }
  if (category === 'ODDS DROP') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-300">
        <TrendingDown className="h-3 w-3" /> VALUE
      </span>
    );
  }
  if (category === 'INJURY') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-300">
        <AlertTriangle className="h-3 w-3" /> LIVE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-orange-300">
      <Radio className="h-3 w-3 animate-pulse" /> SPIELPLAN
    </span>
  );
}

function buildDynamicTickerEvents(
  items: Array<{ match: SportMatch; prediction: MatchPrediction }>
): TickerEvent[] {
  if (items.length === 0) return LIVE_TICKER_EVENTS;

  const events: TickerEvent[] = [];

  for (const { match: m, prediction: pred } of items.slice(0, 12)) {
    const iso = m.sport === 'football' ? m.kickoffIso : m.tipoffIso;
    const { relativeDay, timeLabel } = formatGermanDateTime(iso);

    if (m.liveStatus === 'in') {
      events.push({
        id: `tk-live-${m.id}`,
        category: 'INJURY',
        sport: m.sport,
        matchId: m.id,
        text: `${m.league}: ${m.homeTeam.name} vs. ${m.awayTeam.name} (${m.liveStatusText ?? 'LIVE'})`,
        highlight: `${m.liveHomeScore ?? 0}:${m.liveAwayScore ?? 0}`,
      });
      continue;
    }

    if (m.liveStatus === 'post') {
      events.push({
        id: `tk-post-${m.id}`,
        category: 'LIVE',
        sport: m.sport,
        matchId: m.id,
        text: `${m.league} Endstand: ${m.homeTeam.shortName} vs. ${m.awayTeam.shortName}`,
        highlight: `${m.liveHomeScore ?? 0}:${m.liveAwayScore ?? 0}`,
      });
      continue;
    }

    if (pred) {
      const homeEv = (pred.homeWinProb * m.marketOdds.home - 1) * 100;
      const awayEv = (pred.awayWinProb * m.marketOdds.away - 1) * 100;
      const bestEv = Math.max(homeEv, awayEv);
      const favName = homeEv >= awayEv ? m.homeTeam.shortName : m.awayTeam.shortName;
      const favOdds = homeEv >= awayEv ? m.marketOdds.home : m.marketOdds.away;

      if (bestEv >= 4) {
        events.push({
          id: `tk-ev-${m.id}`,
          category: bestEv >= 8 ? 'SHARP' : 'ODDS DROP',
          sport: m.sport,
          matchId: m.id,
          text: `${m.league} (${relativeDay} ${timeLabel}): ${m.homeTeam.shortName} vs. ${m.awayTeam.shortName} · ${favName} @ ${favOdds.toFixed(2)}`,
          highlight: `+${bestEv.toFixed(1)}% EV`,
        });
        continue;
      }
    }

    events.push({
      id: `tk-up-${m.id}`,
      category: 'LIVE',
      sport: m.sport,
      matchId: m.id,
      text: `${m.league}: ${m.homeTeam.name} vs. ${m.awayTeam.name}`,
      highlight: `${relativeDay} ${timeLabel}`,
    });
  }

  return events.length > 0 ? events : LIVE_TICKER_EVENTS;
}

export function LiveTicker({ items, onSelectMatch }: LiveTickerProps) {
  const tickerItems = buildDynamicTickerEvents(items);
  const doubled = [...tickerItems, ...tickerItems];

  return (
    <div className="relative z-40 overflow-hidden border-b border-slate-800/90 bg-[#06080C] py-1.5">
      <div className="animate-ticker items-center gap-8 px-4">
        {doubled.map((ev, idx) => (
          <button
            key={`${ev.id}-${idx}`}
            type="button"
            onClick={() => ev.matchId && onSelectMatch(ev.matchId)}
            className="flex shrink-0 items-center gap-2 text-xs text-slate-300 transition hover:text-white"
          >
            <CategoryBadge category={ev.category} />
            <span>{ev.text}</span>
            <span className="font-mono-num font-bold text-[#00FF87]">
              {ev.highlight}
            </span>
            <span className="ml-4 text-slate-700">•</span>
          </button>
        ))}
      </div>
    </div>
  );
}
