import { Bell, Calendar, Filter, Search, Star, X } from 'lucide-react';
import {
  FootballLeague,
  SportType,
  TimeframeFilter,
} from '../types/sports';

interface FilterBarProps {
  activeSport: SportType | 'all';
  selectedLeague: FootballLeague | 'ALL';
  onSelectLeague: (league: FootballLeague | 'ALL') => void;
  timeframe: TimeframeFilter;
  onSelectTimeframe: (tf: TimeframeFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  onlyValueAlerts: boolean;
  onToggleOnlyValueAlerts: () => void;
  minEvThreshold: number;
}

const FOOTBALL_LEAGUES: Array<{ id: FootballLeague | 'ALL'; label: string }> = [
  { id: 'ALL', label: 'Alle Ligen' },
  { id: 'Bundesliga', label: 'Bundesliga' },
  { id: 'Premier League', label: 'Premier League' },
  { id: 'Champions League', label: 'Champions League' },
  { id: 'La Liga', label: 'La Liga' },
];

const TIMEFRAMES: Array<{ id: TimeframeFilter; label: string }> = [
  { id: 'all', label: 'Alle' },
  { id: 'today', label: 'Heute' },
  { id: 'tomorrow', label: 'Morgen' },
  { id: 'week', label: 'Diese Woche' },
];

export function FilterBar({
  activeSport,
  selectedLeague,
  onSelectLeague,
  timeframe,
  onSelectTimeframe,
  searchQuery,
  onSearchChange,
  onlyFavorites,
  onToggleOnlyFavorites,
  onlyValueAlerts,
  onToggleOnlyValueAlerts,
  minEvThreshold,
}: FilterBarProps) {
  const accentBtn =
    activeSport === 'nba'
      ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
      : 'bg-blue-500/20 text-blue-300 border-blue-500/40';

  return (
    <section className="rounded-2xl border border-slate-800/80 bg-[#111520]/90 p-4 shadow-lg">
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 xl:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Team, Liga oder Kürzel filtern..."
            className="w-full rounded-xl border border-slate-800 bg-[#0B0E16] py-2 pl-9 pr-8 text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-slate-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Suche zurücksetzen"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Timeframe + Quick Alert/Fav Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            Zeit:
          </span>
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf.id;
            return (
              <button
                key={tf.id}
                type="button"
                onClick={() => onSelectTimeframe(tf.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? accentBtn
                    : 'border-slate-800 bg-[#0B0E16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {tf.label}
              </button>
            );
          })}

          <div className="mx-1 hidden h-4 w-px bg-slate-800 sm:block" />

          <button
            type="button"
            onClick={onToggleOnlyValueAlerts}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              onlyValueAlerts
                ? 'border-[#00FF87]/50 bg-[#00FF87]/15 text-[#00FF87]'
                : 'border-slate-800 bg-[#0B0E16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>&gt;{minEvThreshold}% Value</span>
          </button>

          <button
            type="button"
            onClick={onToggleOnlyFavorites}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              onlyFavorites
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                : 'border-slate-800 bg-[#0B0E16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <Star
              className="h-3.5 w-3.5"
              fill={onlyFavorites ? 'currentColor' : 'none'}
            />
            <span>Favoriten</span>
          </button>
        </div>
      </div>

      {activeSport !== 'nba' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            Fußball-Liga:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {FOOTBALL_LEAGUES.map((league) => {
              const active = selectedLeague === league.id;
              return (
                <button
                  key={league.id}
                  type="button"
                  onClick={() => onSelectLeague(league.id)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-blue-500/40 bg-blue-500/20 text-blue-300'
                      : 'border-slate-800 bg-[#0B0E16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {league.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
