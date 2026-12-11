import { useMemo, useState } from 'react';
import {
  Flame,
  History,
  Home,
  Snowflake,
  TrendingUp,
} from 'lucide-react';
import {
  EvaluatedPlayerProp,
  SportMatch,
  SportType,
} from '../types/sports';
import { FOOTBALL_TEAM_PROFILES } from '../data/footballMock';
import { NBA_TEAM_PROFILES } from '../data/nbaMock';

interface TrendsPageProps {
  activeSport: SportType | 'all';
  allMatches: SportMatch[];
  evaluatedProps: EvaluatedPlayerProp[];
  onOpenMatch: (matchId: string) => void;
}

export function TrendsPage({
  activeSport,
  allMatches,
  evaluatedProps,
  onOpenMatch,
}: TrendsPageProps) {
  const filteredMatches = useMemo(
    () =>
      allMatches.filter(
        (m) => activeSport === 'all' || m.sport === activeSport
      ),
    [allMatches, activeSport]
  );

  const [selectedH2hMatchId, setSelectedH2hMatchId] = useState<string>(
    filteredMatches[0]?.id ?? 'fb-1'
  );

  const h2hMatch =
    filteredMatches.find((m) => m.id === selectedH2hMatchId) ??
    filteredMatches[0];

  // Over Machines
  const overMachines = useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      shortName: string;
      sport: SportType;
      overPct: number;
      streak: string;
    }> = [];

    if (activeSport !== 'nba') {
      for (const t of Object.values(FOOTBALL_TEAM_PROFILES)) {
        list.push({
          id: t.id,
          name: t.name,
          shortName: t.shortName,
          sport: 'football',
          overPct: t.over25RatePct ?? 65,
          streak: t.streakLabel ?? 'Konstante Offensive',
        });
      }
    }
    if (activeSport !== 'football') {
      for (const t of Object.values(NBA_TEAM_PROFILES)) {
        list.push({
          id: t.id,
          name: t.name,
          shortName: t.shortName,
          sport: 'nba',
          overPct: t.overRatePct ?? 55,
          streak: t.streakLabel ?? 'Hohes Pace',
        });
      }
    }
    return list.sort((a, b) => b.overPct - a.overPct).slice(0, 6);
  }, [activeSport]);

  // Home vs Away Split Leaders
  const splitLeaders = useMemo(() => {
    const list: Array<{
      name: string;
      shortName: string;
      sport: SportType;
      homeMetric: number;
      awayMetric: number;
      diff: number;
    }> = [];

    if (activeSport !== 'nba') {
      for (const t of Object.values(FOOTBALL_TEAM_PROFILES)) {
        list.push({
          name: t.name,
          shortName: t.shortName,
          sport: 'football',
          homeMetric: t.homeStrength,
          awayMetric: t.awayStrength,
          diff: t.homeStrength - t.awayStrength,
        });
      }
    }
    if (activeSport !== 'football') {
      for (const t of Object.values(NBA_TEAM_PROFILES)) {
        const h = Math.round(t.homeWinPct * 100);
        const a = Math.round(t.awayWinPct * 100);
        list.push({
          name: t.name,
          shortName: t.shortName,
          sport: 'nba',
          homeMetric: h,
          awayMetric: a,
          diff: h - a,
        });
      }
    }
    return list.sort((a, b) => b.diff - a.diff).slice(0, 6);
  }, [activeSport]);

  // Hot & Cold Players (Last 5 Avg vs Season Avg)
  const { hotPlayers, coldPlayers } = useMemo(() => {
    const scored = evaluatedProps
      .filter((p) => activeSport === 'all' || p.sport === activeSport)
      .map((p) => {
        const last5 = p.last10.slice(-5);
        const l5Avg = last5.reduce((a, b) => a + b, 0) / Math.max(1, last5.length);
        const pctDelta = ((l5Avg - p.seasonAvg) / Math.max(0.5, p.seasonAvg)) * 100;
        return {
          ...p,
          l5Avg: Number(l5Avg.toFixed(1)),
          pctDelta: Number(pctDelta.toFixed(1)),
        };
      });

    const sorted = [...scored].sort((a, b) => b.pctDelta - a.pctDelta);
    return {
      hotPlayers: sorted.slice(0, 4),
      coldPlayers: [...scored].sort((a, b) => a.pctDelta - b.pctDelta).slice(0, 4),
    };
  }, [evaluatedProps, activeSport]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
          <Flame className="h-5 w-5 text-orange-400" />
          Trends, Team-Serien, Splits &amp; Hot/Cold-Spieler
        </h1>
        <p className="text-xs text-slate-400">
          Statistische Ausreißer bei Über-Quoten, extremen Heim-/Auswärts-Splits,
          Spieler-Formkurven und direkten H2H-Duellen
        </p>
      </section>

      {/* Row 1: Over-Machines + Home/Away Splits */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <TrendingUp className="h-4 w-4 text-[#00FF87]" />
            „Über-Maschinen“ &amp; aktive Team-Serien
          </h2>
          <div className="space-y-2.5">
            {overMachines.map((t) => (
              <div
                key={`${t.sport}-${t.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        t.sport === 'football'
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      {t.shortName}
                    </span>
                    <span className="text-xs font-bold text-white">{t.name}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{t.streak}</p>
                </div>

                <div className="text-right">
                  <span className="font-mono-num rounded-lg border border-[#00FF87]/40 bg-[#00FF87]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF87]">
                    {t.overPct}% Über
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <Home className="h-4 w-4 text-blue-400" />
            Größte Heim- vs. Auswärts-Splits
          </h2>
          <div className="space-y-2.5">
            {splitLeaders.map((t, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    {t.name}{' '}
                    <span className="text-slate-400">({t.shortName})</span>
                  </span>
                  <span className="font-mono-num rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    +{t.diff} Heim-Delta
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-[#111520] px-2.5 py-1 text-slate-300">
                    Heim-Index:{' '}
                    <strong className="font-mono-num text-[#00FF87]">
                      {t.homeMetric}%
                    </strong>
                  </div>
                  <div className="rounded-lg bg-[#111520] px-2.5 py-1 text-slate-300">
                    Auswärts-Index:{' '}
                    <strong className="font-mono-num text-rose-300">
                      {t.awayMetric}%
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: Hot vs Cold Players */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <Flame className="h-4 w-4 text-orange-400" />
            Hot Players (Letzte 5 Spiele über Saisonschnitt)
          </h2>
          <div className="space-y-2.5">
            {hotPlayers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] p-3"
              >
                <div>
                  <p className="text-xs font-bold text-white">
                    {p.playerName}{' '}
                    <span className="text-slate-400">
                      ({p.teamShort} · {p.propCategory})
                    </span>
                  </p>
                  <p className="font-mono-num text-[11px] text-slate-400">
                    Saison-Ø {p.seasonAvg} → L5-Ø{' '}
                    <strong className="text-white">{p.l5Avg}</strong> · L10 Linie:{' '}
                    {p.hitRateL10}/10
                  </p>
                </div>
                <span className="font-mono-num rounded-lg bg-orange-500/20 px-2.5 py-1 text-xs font-extrabold text-orange-300">
                  {p.pctDelta >= 0 ? '+' : ''}
                  {p.pctDelta}%
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <Snowflake className="h-4 w-4 text-sky-400" />
            Cold / Regression Players (L5 vs. Saison)
          </h2>
          <div className="space-y-2.5">
            {coldPlayers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] p-3"
              >
                <div>
                  <p className="text-xs font-bold text-white">
                    {p.playerName}{' '}
                    <span className="text-slate-400">
                      ({p.teamShort} · {p.propCategory})
                    </span>
                  </p>
                  <p className="font-mono-num text-[11px] text-slate-400">
                    Saison-Ø {p.seasonAvg} → L5-Ø{' '}
                    <strong className="text-white">{p.l5Avg}</strong>
                  </p>
                </div>
                <span className="font-mono-num rounded-lg bg-sky-500/20 px-2.5 py-1 text-xs font-extrabold text-sky-300">
                  {p.pctDelta > 0 ? '+' : ''}
                  {p.pctDelta}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 3: Interactive H2H Explorer */}
      {h2hMatch && (
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <History className="h-4 w-4 text-[#00FF87]" />
              H2H-Vergleich der letzten Duelle
            </h2>

            <div className="flex items-center gap-2">
              <select
                value={h2hMatch.id}
                onChange={(e) => setSelectedH2hMatchId(e.target.value)}
                className="rounded-xl border border-slate-700 bg-[#0B0E16] px-3 py-1.5 text-xs font-bold text-white outline-none"
              >
                {filteredMatches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.homeTeam.name} vs. {m.awayTeam.name} ({m.league})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onOpenMatch(h2hMatch.id)}
                className="rounded-xl border border-slate-700 bg-[#0B0E16] px-3 py-1.5 text-xs font-bold text-[#00FF87] hover:border-[#00FF87]"
              >
                Vollanalyse →
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {h2hMatch.h2h.map((duel, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3 text-center"
              >
                <p className="font-mono-num text-[11px] text-slate-400">
                  {duel.date}
                </p>
                <p className="font-mono-num mt-1 text-base font-extrabold text-white">
                  {duel.homeTeam} {duel.homeScore} : {duel.awayScore}{' '}
                  {duel.awayTeam}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {duel.note ||
                    `Gesamt: ${duel.homeScore + duel.awayScore} ${
                      h2hMatch.sport === 'football' ? 'Tore' : 'Punkte'
                    }`}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
