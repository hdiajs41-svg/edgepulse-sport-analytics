import { AlertTriangle, Flame, Radio, TrendingDown } from 'lucide-react';
import { LIVE_TICKER_EVENTS } from '../data/tickerAndTrendsMock';
import { TickerEvent } from '../types/sports';

interface LiveTickerProps {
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
        <TrendingDown className="h-3 w-3" /> ODDS DROP
      </span>
    );
  }
  if (category === 'INJURY') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-300">
        <AlertTriangle className="h-3 w-3" /> INJURY
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-orange-300">
      <Radio className="h-3 w-3 animate-pulse" /> RADAR
    </span>
  );
}

export function LiveTicker({ onSelectMatch }: LiveTickerProps) {
  const doubled = [...LIVE_TICKER_EVENTS, ...LIVE_TICKER_EVENTS];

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
