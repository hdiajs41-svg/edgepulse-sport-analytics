import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Search,
  Sliders,
  Star,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  AppPage,
  EvaluatedPlayerProp,
  SportMatch,
} from '../types/sports';

interface CommandSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  matches: SportMatch[];
  propsList: EvaluatedPlayerProp[];
  favorites: string[];
  onToggleFavorite: (entityId: string) => void;
  onNavigateMatch: (matchId: string) => void;
  onNavigatePage: (page: AppPage) => void;
}

export function CommandSearchModal({
  isOpen,
  onClose,
  matches,
  propsList,
  favorites,
  onToggleFavorite,
  onNavigateMatch,
  onNavigatePage,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const q = query.trim().toLowerCase();

  const filteredMatches = useMemo(() => {
    if (!q) return matches.slice(0, 5);
    return matches
      .filter((m) =>
        `${m.homeTeam.name} ${m.homeTeam.shortName} ${m.awayTeam.name} ${m.awayTeam.shortName} ${m.league}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [matches, q]);

  const filteredPlayers = useMemo(() => {
    if (!q) return propsList.slice(0, 5);
    return propsList
      .filter((p) =>
        `${p.playerName} ${p.teamName} ${p.teamShort} ${p.propCategory}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [propsList, q]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-sm sm:pt-24"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700/80 bg-[#111520] shadow-2xl"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3.5">
          <Search className="h-5 w-5 text-[#00FF87]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Schnellsuche nach Teams, Spielen, Spielern oder Tools..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <kbd className="hidden rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 sm:inline">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[68vh] space-y-4 overflow-y-auto p-4">
          {/* Quick Page Jumps */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Schnellzugriff · Seiten &amp; Tools
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { page: 'top-picks' as AppPage, label: 'Top Value Picks', icon: Trophy },
                { page: 'simulator' as AppPage, label: 'Was-wäre-wenn', icon: Sliders },
                { page: 'calculators' as AppPage, label: 'Profi-Rechner', icon: Calculator },
                { page: 'paper-trading' as AppPage, label: 'Paper-Trading', icon: Zap },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => {
                      onNavigatePage(item.page);
                      onClose();
                    }}
                    className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#00FF87]" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matches */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Spiele &amp; Matchups ({filteredMatches.length})
            </p>
            {filteredMatches.length === 0 ? (
              <p className="text-xs text-slate-500">Keine passenden Spiele gefunden.</p>
            ) : (
              <div className="space-y-1.5">
                {filteredMatches.map((m) => {
                  const homeFav = favorites.includes(`team:${m.homeTeam.id}`);
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#0B0E16] px-3 py-2 transition hover:border-slate-700"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateMatch(m.id);
                          onClose();
                        }}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            m.sport === 'football'
                              ? 'bg-blue-500/20 text-blue-300'
                              : 'bg-orange-500/20 text-orange-300'
                          }`}
                        >
                          {m.league}
                        </span>
                        <span className="text-xs font-bold text-white">
                          {m.homeTeam.name} vs. {m.awayTeam.name}
                        </span>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(`team:${m.homeTeam.id}`)}
                          title={`${m.homeTeam.shortName} als Favorit merken`}
                          className={`rounded p-1 transition ${
                            homeFav
                              ? 'text-amber-400'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Star
                            className="h-3.5 w-3.5"
                            fill={homeFav ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateMatch(m.id);
                            onClose();
                          }}
                          className="text-slate-400 hover:text-white"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Players */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Spieler &amp; Props ({filteredPlayers.length})
            </p>
            {filteredPlayers.length === 0 ? (
              <p className="text-xs text-slate-500">Keine passenden Spieler gefunden.</p>
            ) : (
              <div className="space-y-1.5">
                {filteredPlayers.map((p) => {
                  const isFav = favorites.includes(`player:${p.id}`);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#0B0E16] px-3 py-2 transition hover:border-slate-700"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigatePage('props');
                          onClose();
                        }}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        <div>
                          <p className="text-xs font-bold text-white">
                            {p.playerName}{' '}
                            <span className="font-normal text-slate-400">
                              ({p.teamShort} · {p.position})
                            </span>
                          </p>
                          <p className="font-mono-num text-[11px] text-slate-400">
                            Linie {p.line} {p.propCategory} · Proj. {p.adjustedProjection}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {p.bestEvPct > 0 && (
                          <span className="font-mono-num rounded bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00FF87]">
                            +{p.bestEvPct.toFixed(1)}% EV
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(`player:${p.id}`)}
                          title="Spieler als Favorit speichern"
                          className={`rounded p-1 transition ${
                            isFav
                              ? 'text-amber-400'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Star
                            className="h-3.5 w-3.5"
                            fill={isFav ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
