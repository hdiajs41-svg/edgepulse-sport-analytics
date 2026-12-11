import { useMemo, useState } from 'react';
import {
  CloudRain,
  Dices,
  RotateCcw,
  Sliders,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DEFAULT_WHAT_IF,
  EvaluatedPlayerProp,
  MatchPrediction,
  PlayerStatus,
  SportMatch,
  WhatIfParams,
} from '../types/sports';
import { predictFootballMatch } from '../engine/footballPrediction';
import { predictNbaMatch } from '../engine/nbaPrediction';
import { runMonteCarloSimulation } from '../engine/monteCarloEngine';
import { formatOdds } from '../engine/oddsCalculator';

interface SimulatorPageProps {
  allMatches: SportMatch[];
  livePredictions: Map<string, MatchPrediction>;
  evaluatedProps: EvaluatedPlayerProp[];
  whatIf: WhatIfParams;
  onChangeWhatIf: (next: WhatIfParams) => void;
  onResetWhatIf: () => void;
  onChangePlayerStatus: (playerId: string, status: PlayerStatus) => void;
  onResetPlayerStatuses: () => void;
}

export function SimulatorPage({
  allMatches,
  livePredictions,
  evaluatedProps,
  whatIf,
  onChangeWhatIf,
  onResetWhatIf,
  onChangePlayerStatus,
  onResetPlayerStatuses,
}: SimulatorPageProps) {
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    allMatches[0]?.id ?? 'fb-1'
  );
  const [mcSeed, setMcSeed] = useState(1);

  const selectedMatch =
    allMatches.find((m) => m.id === selectedMatchId) ?? allMatches[0];

  const baselinePrediction = useMemo(() => {
    if (!selectedMatch) return null;
    return selectedMatch.sport === 'football'
      ? predictFootballMatch(selectedMatch, DEFAULT_WHAT_IF, {
          homeMissingImpact: 0,
          awayMissingImpact: 0,
        })
      : predictNbaMatch(selectedMatch, DEFAULT_WHAT_IF, {
          homeMissingImpact: 0,
          awayMissingImpact: 0,
        });
  }, [selectedMatch]);

  const simulatedPrediction = selectedMatch
    ? livePredictions.get(selectedMatch.id) ?? baselinePrediction
    : null;

  const matchPlayers = useMemo(
    () => evaluatedProps.filter((p) => p.matchId === selectedMatch?.id),
    [evaluatedProps, selectedMatch]
  );

  const monteCarlo = useMemo(() => {
    void mcSeed;
    if (!selectedMatch || !simulatedPrediction) return null;
    return runMonteCarloSimulation(selectedMatch, simulatedPrediction, 10000);
  }, [selectedMatch, simulatedPrediction, mcSeed]);

  if (!selectedMatch || !baselinePrediction || !simulatedPrediction) {
    return null;
  }

  const isFootball = selectedMatch.sport === 'football';

  return (
    <div className="space-y-6">
      {/* Top Match Picker */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Sliders className="h-5 w-5 text-[#00FF87]" />
              Interaktives Simulations-Labor („Was-wäre-wenn“ + 10.000x Monte Carlo)
            </h1>
            <p className="text-xs text-slate-400">
              Verändere Spieltempo, Heimvorteil, Wetter, Form-Gewichtung und
              Star-Ausfälle – alle fairen Quoten und Player Props reagieren in
              Echtzeit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMatch.id}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-[#0B0E16] px-3.5 py-2 text-xs font-bold text-white outline-none focus:border-[#00FF87]"
            >
              {allMatches.map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.league}] {m.homeTeam.name} vs. {m.awayTeam.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                onResetWhatIf();
                onResetPlayerStatuses();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B0E16] px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Alles zurücksetzen
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#111520] p-5 lg:col-span-5">
          <h2 className="text-sm font-extrabold text-white">
            1. Modell-Parameter anpassen
          </h2>

          <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0B0E16] p-4">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Spieltempo / Pace</span>
                <span className="font-mono-num font-bold text-[#00FF87]">
                  {Math.round(whatIf.paceMultiplier * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.85"
                max="1.15"
                step="0.01"
                value={whatIf.paceMultiplier}
                onChange={(e) =>
                  onChangeWhatIf({
                    ...whatIf,
                    paceMultiplier: parseFloat(e.target.value),
                  })
                }
                className="mt-1.5 w-full accent-[#00FF87]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Heimvorteil</span>
                <span className="font-mono-num font-bold text-blue-300">
                  {Math.round(whatIf.homeAdvantageMultiplier * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={whatIf.homeAdvantageMultiplier}
                onChange={(e) =>
                  onChangeWhatIf({
                    ...whatIf,
                    homeAdvantageMultiplier: parseFloat(e.target.value),
                  })
                }
                className="mt-1.5 w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Form-Gewichtung (L5)</span>
                <span className="font-mono-num font-bold text-orange-300">
                  {Math.round(whatIf.formWeight * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={whatIf.formWeight}
                onChange={(e) =>
                  onChangeWhatIf({
                    ...whatIf,
                    formWeight: parseFloat(e.target.value),
                  })
                }
                className="mt-1.5 w-full accent-orange-500"
              />
            </div>

            {isFootball && (
              <div>
                <p className="mb-1.5 text-xs text-slate-300">Wetterbedingungen</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'normal' as const, label: 'Ideal', icon: Sparkles },
                    { id: 'rain' as const, label: 'Regen', icon: CloudRain },
                    { id: 'wind' as const, label: 'Wind', icon: Wind },
                  ].map((w) => {
                    const Icon = w.icon;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          onChangeWhatIf({ ...whatIf, weather: w.id })
                        }
                        className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-bold ${
                          whatIf.weather === w.id
                            ? 'border-blue-500 bg-blue-500/20 text-white'
                            : 'border-slate-800 bg-[#111520] text-slate-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <h2 className="pt-2 text-sm font-extrabold text-white">
            2. Kader-Status &amp; Star-Ausfälle simulieren
          </h2>
          {matchPlayers.length === 0 ? (
            <p className="text-xs text-slate-500">
              Wähle ein Spiel mit hinterlegten Schlüsselspielern (z. B. Bayern vs.
              Leipzig, Celtics vs. Knicks oder OKC vs. Dallas).
            </p>
          ) : (
            <div className="space-y-2">
              {matchPlayers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] px-3 py-2"
                >
                  <div>
                    <p className="text-xs font-bold text-white">
                      {p.playerName}{' '}
                      <span className="text-slate-400">({p.teamShort})</span>
                    </p>
                    <p className="font-mono-num text-[11px] text-slate-400">
                      Proj. {p.effectiveStatus === 'out' ? 'OUT' : p.adjustedProjection}{' '}
                      {p.propCategory}
                      {p.usageBumpPct > 0 && (
                        <span className="ml-1 text-[#00FF87]">
                          (+{p.usageBumpPct}% Bump)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex gap-1">
                    {(['fit', 'questionable', 'out'] as PlayerStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onChangePlayerStatus(p.id, st)}
                          className={`rounded-md px-2 py-1 text-[10px] font-bold ${
                            p.effectiveStatus === st
                              ? st === 'fit'
                                ? 'bg-emerald-500/25 text-[#00FF87]'
                                : st === 'questionable'
                                ? 'bg-amber-500/25 text-amber-300'
                                : 'bg-rose-500/25 text-rose-300'
                              : 'bg-[#111520] text-slate-500'
                          }`}
                        >
                          {st === 'fit' ? 'Fit' : st === 'questionable' ? 'GTD' : 'Out'}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live Comparison + Monte Carlo Output */}
        <section className="space-y-6 rounded-2xl border border-slate-800 bg-[#111520] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white">
              Baseline vs. Live-Simulation ({selectedMatch.homeTeam.shortName} vs.{' '}
              {selectedMatch.awayTeam.shortName})
            </h2>
            <button
              type="button"
              onClick={() => setMcSeed((s) => s + 1)}
              className="flex items-center gap-1.5 rounded-xl bg-[#00FF87] px-3.5 py-1.5 text-xs font-extrabold text-[#090B10] transition hover:bg-emerald-300"
            >
              <Dices className="h-3.5 w-3.5" />
              10.000x Monte Carlo starten
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {/* Baseline Box */}
            <div className="rounded-xl border border-slate-800 bg-[#0B0E16] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Standard-Modell (Baseline)
              </p>
              <p className="font-mono-num mt-1 text-2xl font-extrabold text-slate-200">
                {baselinePrediction.predictedScore.home} :{' '}
                {baselinePrediction.predictedScore.away}
              </p>
              <div className="font-mono-num mt-2 space-y-1 text-xs text-slate-400">
                <p>
                  Heim {Math.round(baselinePrediction.homeWinProb * 100)}% (Fair{' '}
                  {formatOdds(baselinePrediction.fairOdds.home)})
                </p>
                {baselinePrediction.sport === 'football' && (
                  <p>
                    Remis {Math.round(baselinePrediction.drawProb * 100)}% (Fair{' '}
                    {formatOdds(baselinePrediction.fairOdds.draw)})
                  </p>
                )}
                <p>
                  Ausw. {Math.round(baselinePrediction.awayWinProb * 100)}% (Fair{' '}
                  {formatOdds(baselinePrediction.fairOdds.away)})
                </p>
              </div>
            </div>

            {/* Simulated Box */}
            <div className="rounded-xl border border-[#00FF87]/40 bg-[#00FF87]/5 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#00FF87]">
                Aktuelle „Was-wäre-wenn“-Prognose
              </p>
              <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
                {simulatedPrediction.predictedScore.home} :{' '}
                {simulatedPrediction.predictedScore.away}
              </p>
              <div className="font-mono-num mt-2 space-y-1 text-xs text-slate-200">
                <p>
                  Heim {Math.round(simulatedPrediction.homeWinProb * 100)}% (Fair{' '}
                  <strong className="text-[#00FF87]">
                    {formatOdds(simulatedPrediction.fairOdds.home)}
                  </strong>
                  )
                </p>
                {simulatedPrediction.sport === 'football' && (
                  <p>
                    Remis {Math.round(simulatedPrediction.drawProb * 100)}% (Fair{' '}
                    <strong className="text-[#00FF87]">
                      {formatOdds(simulatedPrediction.fairOdds.draw)}
                    </strong>
                    )
                  </p>
                )}
                <p>
                  Ausw. {Math.round(simulatedPrediction.awayWinProb * 100)}% (Fair{' '}
                  <strong className="text-[#00FF87]">
                    {formatOdds(simulatedPrediction.fairOdds.away)}
                  </strong>
                  )
                </p>
              </div>
            </div>
          </div>

          {monteCarlo && (
            <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0B0E16] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white">
                  10.000x Verteilung · Über {monteCarlo.overLine}:{' '}
                  <strong className="font-mono-num text-[#00FF87]">
                    {monteCarlo.overHitPct}%
                  </strong>
                </span>
                <span className="font-mono-num text-amber-300">
                  Upset-Risiko ({monteCarlo.underdogName}):{' '}
                  <strong>{monteCarlo.upsetRiskPct}%</strong>
                </span>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monteCarlo.distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis
                      dataKey="bucket"
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                    />
                    <YAxis
                      unit="%"
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111520',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`${val}%`, 'Anteil']}
                    />
                    <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                      {monteCarlo.distribution.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.isOverLine ? '#00FF87' : '#F97316'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {monteCarlo.topOutcomes.map((o, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-slate-800 bg-[#111520] p-2 text-center"
                  >
                    <p className="font-mono-num text-xs font-bold text-white">
                      {o.label}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#00FF87]">
                      {o.pct}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
