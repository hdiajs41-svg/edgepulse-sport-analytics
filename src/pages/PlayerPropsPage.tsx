import { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  Plus,
  Search,
  Star,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BetSlipLeg,
  EvaluatedPlayerProp,
  PlayerStatus,
  PropCategory,
  SportType,
} from '../types/sports';
import { formatOdds } from '../engine/oddsCalculator';

interface PlayerPropsPageProps {
  activeSport: SportType | 'all';
  evaluatedProps: EvaluatedPlayerProp[];
  onChangePlayerStatus: (playerId: string, status: PlayerStatus) => void;
  slipLegIds: string[];
  onToggleSlipLeg: (leg: BetSlipLeg) => void;
  favorites: string[];
  onToggleFavorite: (entityId: string) => void;
  minEvThreshold: number;
  onOpenMatch: (matchId: string) => void;
}

const CATEGORIES: Array<PropCategory | 'ALL'> = [
  'ALL',
  'Punkte',
  'Rebounds',
  'Assists',
  '3er',
  'Schüsse aufs Tor',
  'Tore + Vorlagen',
];

export function PlayerPropsPage({
  activeSport,
  evaluatedProps,
  onChangePlayerStatus,
  slipLegIds,
  onToggleSlipLeg,
  favorites,
  onToggleFavorite,
  minEvThreshold,
  onOpenMatch,
}: PlayerPropsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<PropCategory | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [onlyUsageBumps, setOnlyUsageBumps] = useState(false);

  const visibleProps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluatedProps.filter((p) => {
      if (activeSport !== 'all' && p.sport !== activeSport) return false;
      if (selectedCategory !== 'ALL' && p.propCategory !== selectedCategory) {
        return false;
      }
      if (onlyUsageBumps && p.usageBumpPct <= 0 && p.effectiveStatus === 'fit') {
        return false;
      }
      if (q) {
        const hay = `${p.playerName} ${p.teamName} ${p.teamShort} ${p.opponentShort} ${p.propCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluatedProps, activeSport, selectedCategory, onlyUsageBumps, search]);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Users className="h-5 w-5 text-[#00FF87]" />
              Player Props, Formkurven (L10) &amp; Usage-Bump-Radar
            </h1>
            <p className="text-xs text-slate-400">
              Letzte 10 Spiele als Balkendiagramm mit gestrichelter Prop-Linie ·
              Stelle Stars auf „Out“, um freie Anteile live umzuverteilen.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Spieler suchen (Kane, Tatum, Luka)..."
                className="w-60 rounded-xl border border-slate-800 bg-[#0B0E16] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-slate-600"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyUsageBumps((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                onlyUsageBumps
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                  : 'border-slate-800 bg-[#0B0E16] text-slate-400 hover:text-white'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Usage-Bump / Injury Fokus
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'border-[#00FF87]/50 bg-[#00FF87]/15 text-[#00FF87]'
                  : 'border-slate-800 bg-[#0B0E16] text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat === 'ALL' ? 'Alle Märkte' : cat}
            </button>
          ))}
        </div>
      </section>

      {/* Player Prop Cards Grid */}
      <section className="grid gap-4 md:grid-cols-2">
        {visibleProps.map((p) => {
          const isFav = favorites.includes(`player:${p.id}`);
          const isFavorableDvp = p.dvpRank >= p.dvpMaxRank * 0.68;
          const isToughDvp = p.dvpRank <= p.dvpMaxRank * 0.25;
          const isAlert = p.effectiveStatus !== 'out' && p.bestEvPct >= minEvThreshold;

          const chartData = p.last10.map((val, idx) => ({
            game: `S${idx + 1}`,
            val,
            over: val > p.line,
          }));

          const overLeg: BetSlipLeg = {
            id: `leg-prop-${p.id}-over`,
            matchId: p.matchId,
            sport: p.sport,
            matchTitle: `${p.teamShort} vs. ${p.opponentShort}`,
            selectionLabel: `${p.playerName} Über ${p.line} ${p.propCategory}`,
            marketType: 'Player Prop',
            side: 'over',
            teamId: p.teamId,
            playerId: p.id,
            bookieOdds: p.bookieOverOdds,
            fairOdds: p.fairOverOdds,
            modelProb: p.overProb,
          };

          const underLeg: BetSlipLeg = {
            id: `leg-prop-${p.id}-under`,
            matchId: p.matchId,
            sport: p.sport,
            matchTitle: `${p.teamShort} vs. ${p.opponentShort}`,
            selectionLabel: `${p.playerName} Unter ${p.line} ${p.propCategory}`,
            marketType: 'Player Prop',
            side: 'under',
            teamId: p.teamId,
            playerId: p.id,
            bookieOdds: p.bookieUnderOdds,
            fairOdds: p.fairUnderOdds,
            modelProb: p.underProb,
          };

          const overInSlip = slipLegIds.includes(overLeg.id);
          const underInSlip = slipLegIds.includes(underLeg.id);

          return (
            <article
              key={p.id}
              className={`rounded-2xl border bg-[#111520] p-4 shadow-lg transition ${
                p.effectiveStatus === 'out'
                  ? 'border-rose-500/30 opacity-80'
                  : isAlert
                  ? 'border-[#00FF87]/50 ring-1 ring-[#00FF87]/15'
                  : 'border-slate-800'
              }`}
            >
              {/* Top Row: Player Info + Status Toggles */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        p.sport === 'football'
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      {p.teamShort} vs. {p.opponentShort} · {p.position}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenMatch(p.matchId)}
                      className="text-[11px] font-semibold text-slate-400 underline-offset-2 hover:text-white hover:underline"
                    >
                      Zum Spiel
                    </button>
                    {isAlert && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
                        <Bell className="h-2.5 w-2.5" /> +{p.bestEvPct}% EV
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-1.5">
                    <h2 className="text-base font-extrabold text-white">
                      {p.playerName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(`player:${p.id}`)}
                      className={
                        isFav
                          ? 'text-amber-400'
                          : 'text-slate-600 hover:text-slate-300'
                      }
                    >
                      <Star
                        className="h-3.5 w-3.5"
                        fill={isFav ? 'currentColor' : 'none'}
                      />
                    </button>
                    {p.usageBumpPct > 0 && (
                      <span className="font-mono-num rounded-md border border-[#00FF87]/40 bg-[#00FF87]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
                        +{p.usageBumpPct}% Usage-Bump
                      </span>
                    )}
                  </div>
                </div>

                {/* Fit / GTD / Out Switch */}
                <div className="flex rounded-xl border border-slate-800 bg-[#0B0E16] p-0.5">
                  {(['fit', 'questionable', 'out'] as PlayerStatus[]).map((st) => {
                    const active = p.effectiveStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onChangePlayerStatus(p.id, st)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                          active
                            ? st === 'fit'
                              ? 'bg-emerald-500/25 text-[#00FF87]'
                              : st === 'questionable'
                              ? 'bg-amber-500/25 text-amber-300'
                              : 'bg-rose-500/25 text-rose-300'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {st === 'fit' ? 'Fit' : st === 'questionable' ? 'GTD' : 'Out'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DvP & Injury Banner */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span
                  className={`rounded-md border px-2 py-0.5 font-semibold ${
                    isFavorableDvp
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : isToughDvp
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      : 'border-slate-800 bg-[#0B0E16] text-slate-300'
                  }`}
                >
                  {p.dvpLabel}
                </span>
                <span className="font-mono-num text-slate-400">
                  L10 Über-Quote:{' '}
                  <strong className="text-white">{p.hitRateL10}/10</strong> · Ø{' '}
                  {p.seasonAvg}
                </span>
              </div>

              {p.injuryNote && (
                <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200">
                  {p.injuryNote}
                </p>
              )}

              {/* Last 10 Games BarChart + Dashed Prop ReferenceLine */}
              <div className="mt-3 rounded-xl border border-slate-800 bg-[#0B0E16] p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    {p.propCategory} · Linie{' '}
                    <strong className="font-mono-num text-amber-300">
                      {p.line}
                    </strong>
                  </span>
                  <span className="font-mono-num text-xs text-slate-300">
                    Modell-Proj.:{' '}
                    <strong className="text-[#00FF87]">
                      {p.effectiveStatus === 'out' ? 'OUT' : p.adjustedProjection}
                    </strong>
                  </span>
                </div>

                <div className="h-32 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <XAxis
                        dataKey="game"
                        tick={{ fill: '#64748B', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        hide
                        domain={[0, Math.max(...p.last10, p.line) * 1.18]}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111520',
                          borderColor: '#334155',
                          borderRadius: '10px',
                          fontSize: '11px',
                        }}
                        formatter={(val) => [`${val} ${p.propCategory}`, 'Wert']}
                      />
                      <ReferenceLine
                        y={p.line}
                        stroke="#FBBF24"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                      <Bar dataKey="val" radius={[4, 4, 0, 0]}>
                        {chartData.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={entry.over ? '#00FF87' : '#334155'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Over / Under Betting Buttons */}
              {p.effectiveStatus !== 'out' && (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleSlipLeg(overLeg)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                      overInSlip
                        ? 'border-[#00FF87] bg-[#00FF87]/15'
                        : 'border-slate-800 bg-[#0B0E16] hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-white">
                        Über {p.line}
                      </p>
                      <p className="font-mono-num text-[10px] text-slate-400">
                        Fair {formatOdds(p.fairOverOdds)} ·{' '}
                        <span
                          className={
                            p.overEvPct > 0 ? 'text-[#00FF87]' : 'text-slate-400'
                          }
                        >
                          {p.overEvPct > 0 ? '+' : ''}
                          {p.overEvPct}%
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-mono-num text-sm font-extrabold text-white">
                        {formatOdds(p.bookieOverOdds)}
                      </span>
                      {overInSlip ? (
                        <Check className="h-3.5 w-3.5 text-[#00FF87]" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSlipLeg(underLeg)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                      underInSlip
                        ? 'border-[#00FF87] bg-[#00FF87]/15'
                        : 'border-slate-800 bg-[#0B0E16] hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-white">
                        Unter {p.line}
                      </p>
                      <p className="font-mono-num text-[10px] text-slate-400">
                        Fair {formatOdds(p.fairUnderOdds)} ·{' '}
                        <span
                          className={
                            p.underEvPct > 0 ? 'text-[#00FF87]' : 'text-slate-400'
                          }
                        >
                          {p.underEvPct > 0 ? '+' : ''}
                          {p.underEvPct}%
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-mono-num text-sm font-extrabold text-white">
                        {formatOdds(p.bookieUnderOdds)}
                      </span>
                      {underInSlip ? (
                        <Check className="h-3.5 w-3.5 text-[#00FF87]" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </div>
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
