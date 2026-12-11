import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  CloudRain,
  Dices,
  Flame,
  History,
  Plus,
  RotateCcw,
  Scale,
  Share2,
  Shield,
  Sliders,
  Sparkles,
  TrendingDown,
  UserCheck,
  UserMinus,
  Wind,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BetSlipLeg,
  DEFAULT_WHAT_IF,
  EvaluatedPlayerProp,
  FormResult,
  MatchPrediction,
  MonteCarloResult,
  PlayerStatus,
  SportMatch,
  WhatIfParams,
} from '../types/sports';
import { formatGermanDateTime } from '../utils/dateTime';
import { formatOdds, formatPercent } from '../engine/oddsCalculator';
import { runMonteCarloSimulation } from '../engine/monteCarloEngine';
import { ProbabilityBar } from '../components/ProbabilityBar';
import { getMatchShareUrl } from '../utils/urlRouter';

interface MatchDetailPageProps {
  match: SportMatch;
  prediction: MatchPrediction;
  matchProps: EvaluatedPlayerProp[];
  whatIf: WhatIfParams;
  onChangeWhatIf: (next: WhatIfParams) => void;
  onResetWhatIf: () => void;
  onChangePlayerStatus: (playerId: string, status: PlayerStatus) => void;
  slipLegIds: string[];
  onToggleSlipLeg: (leg: BetSlipLeg) => void;
  onBack: () => void;
}

function FormBadges({ form }: { form: FormResult[] }) {
  return (
    <div className="flex items-center gap-1">
      {form.map((res, i) => {
        const label = res === 'W' ? 'S' : res === 'D' ? 'U' : 'N';
        const cls =
          res === 'W'
            ? 'border-emerald-500/40 bg-emerald-500/20 text-[#00FF87]'
            : res === 'D'
            ? 'border-slate-600 bg-slate-700/40 text-slate-300'
            : 'border-rose-500/40 bg-rose-500/15 text-rose-300';
        return (
          <span
            key={i}
            className={`font-mono-num flex h-6 w-6 items-center justify-center rounded-md border text-[11px] font-bold ${cls}`}
          >
            {label}
          </span>
        );
      })}
    </div>
  );
}

export function MatchDetailPage({
  match,
  prediction,
  matchProps,
  whatIf,
  onChangeWhatIf,
  onResetWhatIf,
  onChangePlayerStatus,
  slipLegIds,
  onToggleSlipLeg,
  onBack,
}: MatchDetailPageProps) {
  const [copied, setCopied] = useState(false);
  const [mcSeed, setMcSeed] = useState(1);

  const isFootball = match.sport === 'football' && prediction.sport === 'football';
  const iso = match.sport === 'football' ? match.kickoffIso : match.tipoffIso;
  const { relativeDay, dateLabel, timeLabel } = formatGermanDateTime(iso);

  const monteCarlo: MonteCarloResult = useMemo(() => {
    void mcSeed;
    return runMonteCarloSimulation(match, prediction, 10000);
  }, [match, prediction, mcSeed]);

  const handleCopyLink = async () => {
    const url = getMatchShareUrl(match.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Direkte Spiel-URL:', url);
    }
  };

  const matchTitle = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;
  const weaknesses =
    match.sport === 'football' ? match.tacticalWeaknesses : match.dvpWeaknesses;

  const mainLegs: BetSlipLeg[] =
    isFootball && prediction.sport === 'football'
      ? [
          {
            id: `leg-${match.id}-home`,
            matchId: match.id,
            sport: 'football',
            matchTitle,
            selectionLabel: `${match.homeTeam.name} Sieg (1)`,
            marketType: '1X2 / Moneyline',
            side: 'home',
            teamId: match.homeTeam.id,
            bookieOdds: match.marketOdds.home,
            fairOdds: prediction.fairOdds.home,
            modelProb: prediction.homeWinProb,
          },
          {
            id: `leg-${match.id}-draw`,
            matchId: match.id,
            sport: 'football',
            matchTitle,
            selectionLabel: `Unentschieden (X) · ${matchTitle}`,
            marketType: '1X2 / Moneyline',
            side: 'draw',
            bookieOdds: match.marketOdds.draw ?? 3.6,
            fairOdds: prediction.fairOdds.draw,
            modelProb: prediction.drawProb,
          },
          {
            id: `leg-${match.id}-away`,
            matchId: match.id,
            sport: 'football',
            matchTitle,
            selectionLabel: `${match.awayTeam.name} Sieg (2)`,
            marketType: '1X2 / Moneyline',
            side: 'away',
            teamId: match.awayTeam.id,
            bookieOdds: match.marketOdds.away,
            fairOdds: prediction.fairOdds.away,
            modelProb: prediction.awayWinProb,
          },
        ]
      : [
          {
            id: `leg-${match.id}-home`,
            matchId: match.id,
            sport: 'nba',
            matchTitle,
            selectionLabel: `${match.homeTeam.name} Sieg`,
            marketType: '1X2 / Moneyline',
            side: 'home',
            teamId: match.homeTeam.id,
            bookieOdds: match.marketOdds.home,
            fairOdds: prediction.fairOdds.home,
            modelProb: prediction.homeWinProb,
          },
          {
            id: `leg-${match.id}-over`,
            matchId: match.id,
            sport: 'nba',
            matchTitle,
            selectionLabel: `Über ${match.marketOdds.totalLine} Punkte`,
            marketType: 'Über / Unter',
            side: 'over',
            bookieOdds: match.marketOdds.overOdds,
            fairOdds: 1.85,
            modelProb: 0.54,
          },
          {
            id: `leg-${match.id}-away`,
            matchId: match.id,
            sport: 'nba',
            matchTitle,
            selectionLabel: `${match.awayTeam.name} Sieg`,
            marketType: '1X2 / Moneyline',
            side: 'away',
            teamId: match.awayTeam.id,
            bookieOdds: match.marketOdds.away,
            fairOdds: prediction.fairOdds.away,
            modelProb: prediction.awayWinProb,
          },
        ];

  const isWhatIfActive =
    whatIf.paceMultiplier !== DEFAULT_WHAT_IF.paceMultiplier ||
    whatIf.homeAdvantageMultiplier !== DEFAULT_WHAT_IF.homeAdvantageMultiplier ||
    whatIf.weather !== DEFAULT_WHAT_IF.weather ||
    whatIf.formWeight !== DEFAULT_WHAT_IF.formWeight;

  return (
    <div className="space-y-6">
      {/* Top Navigation & Share Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#111520] px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-slate-700 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Zurück zur Übersicht</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-mono-num hidden rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-[11px] text-slate-400 sm:inline">
            /match/{match.id}
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111520] px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#00FF87]/50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#00FF87]" /> Spiel-URL kopiert!
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-[#00FF87]" /> Direktlink kopieren
              </>
            )}
          </button>
        </div>
      </div>

      {/* Hero Scoreboard */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${
                isFootball
                  ? 'border-blue-500/30 bg-blue-500/15 text-blue-300'
                  : 'border-orange-500/30 bg-orange-500/15 text-orange-300'
              }`}
            >
              {match.league}
            </span>
            <span className="text-xs text-slate-400">
              {match.sport === 'football' ? match.matchday : match.stage} ·{' '}
              {relativeDay} ({dateLabel}) · {timeLabel}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {match.contextBadges.map((b, idx) => (
              <span
                key={idx}
                title={b.description}
                className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300"
              >
                {b.label}
              </span>
            ))}
          </div>
        </div>

        <div className="my-5 grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          {/* Home Team */}
          <div className="flex items-center gap-4">
            <div
              style={{
                backgroundColor: `${match.homeTeam.badgeColor}26`,
                borderColor: `${match.homeTeam.badgeColor}66`,
              }}
              className="font-mono-num flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border text-lg font-extrabold text-white"
            >
              {match.homeTeam.shortName}
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-extrabold text-white sm:text-xl">
                {match.homeTeam.name}
              </h1>
              <p className="text-xs text-slate-400">
                {match.sport === 'football'
                  ? `Heimstärke ${match.homeTeam.homeStrength}/100 · Elo ${match.homeTeam.elo}`
                  : `Bilanz ${match.homeTeam.record} · ORtg ${match.homeTeam.offensiveRating} / DRtg ${match.homeTeam.defensiveRating}`}
              </p>
              <FormBadges form={match.homeTeam.form} />
            </div>
          </div>

          {/* Center Score & Spread */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-800 bg-[#0B0E16] px-6 py-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {isWhatIfActive ? 'Simulierte Live-Prognose' : 'Modell-Endstand'}
            </span>
            <div className="font-mono-num mt-1 text-3xl font-extrabold text-white">
              {prediction.predictedScore.home} : {prediction.predictedScore.away}
            </div>
            {isFootball && prediction.sport === 'football' ? (
              <p className="font-mono-num mt-1 text-xs text-blue-300">
                xG {prediction.expectedHomeGoals.toFixed(2)} –{' '}
                {prediction.expectedAwayGoals.toFixed(2)} · Über 2,5:{' '}
                {formatPercent(prediction.factors.over25Prob)}
              </p>
            ) : (
              prediction.sport === 'nba' && (
                <p className="font-mono-num mt-1 text-xs text-orange-300">
                  Spread {prediction.predictedSpread > 0 ? '+' : ''}
                  {prediction.predictedSpread.toFixed(1)} · Total{' '}
                  {prediction.predictedTotal.toFixed(1)} Pkt
                </p>
              )
            )}
          </div>

          {/* Away Team */}
          <div className="flex items-center justify-start gap-4 md:flex-row-reverse md:text-right">
            <div
              style={{
                backgroundColor: `${match.awayTeam.badgeColor}26`,
                borderColor: `${match.awayTeam.badgeColor}66`,
              }}
              className="font-mono-num flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border text-lg font-extrabold text-white"
            >
              {match.awayTeam.shortName}
            </div>
            <div className="flex flex-col items-start space-y-1.5 md:items-end">
              <h2 className="text-lg font-extrabold text-white sm:text-xl">
                {match.awayTeam.name}
              </h2>
              <p className="text-xs text-slate-400">
                {match.sport === 'football'
                  ? `Auswärtsstärke ${match.awayTeam.awayStrength}/100 · Elo ${match.awayTeam.elo}`
                  : `Bilanz ${match.awayTeam.record} · ORtg ${match.awayTeam.offensiveRating} / DRtg ${match.awayTeam.defensiveRating}`}
              </p>
              <FormBadges form={match.awayTeam.form} />
            </div>
          </div>
        </div>

        <ProbabilityBar
          sport={match.sport}
          homeLabel={match.homeTeam.name}
          awayLabel={match.awayTeam.name}
          homeProb={prediction.homeWinProb}
          drawProb={prediction.sport === 'football' ? prediction.drawProb : undefined}
          awayProb={prediction.awayWinProb}
        />

        {/* Quick Market Odds + Add to Bet-Slip */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {mainLegs.map((leg) => {
            const evPct = (leg.modelProb * leg.bookieOdds - 1) * 100;
            const active = slipLegIds.includes(leg.id);
            return (
              <button
                key={leg.id}
                type="button"
                onClick={() => onToggleSlipLeg(leg)}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'border-[#00FF87] bg-[#00FF87]/15'
                    : 'border-slate-800 bg-[#0B0E16] hover:border-slate-700'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-white">{leg.selectionLabel}</p>
                  <p className="font-mono-num text-[11px] text-slate-400">
                    Fair {formatOdds(leg.fairOdds)} ·{' '}
                    <span className={evPct > 0 ? 'text-[#00FF87]' : 'text-slate-400'}>
                      {evPct > 0 ? '+' : ''}
                      {evPct.toFixed(1)}% EV
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-base font-extrabold text-white">
                    {formatOdds(leg.bookieOdds)}
                  </span>
                  {active ? (
                    <Check className="h-4 w-4 text-[#00FF87]" />
                  ) : (
                    <Plus className="h-4 w-4 text-slate-400" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2-Column Deep Grid: Injury/Usage Radar + What-If Simulator */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Verletzungs- & Usage-Bump-Radar */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <Activity className="h-4 w-4 text-rose-400" />
              Verletzungs- &amp; Usage-Bump-Radar
            </h3>
            <span className="text-[11px] text-slate-400">
              Star auf „Out“ setzen → Live-Umverteilung
            </span>
          </div>

          {matchProps.length === 0 ? (
            <p className="text-xs text-slate-400">
              Für diese Partie liegen aktuell keine Schlüsselspieler-Ausfälle vor.
            </p>
          ) : (
            <div className="space-y-2.5">
              {matchProps.map((player) => {
                const propLeg: BetSlipLeg = {
                  id: `leg-prop-${player.id}-over`,
                  matchId: match.id,
                  sport: match.sport,
                  matchTitle,
                  selectionLabel: `${player.playerName} Über ${player.line} ${player.propCategory}`,
                  marketType: 'Player Prop',
                  side: 'over',
                  teamId: player.teamId,
                  playerId: player.id,
                  bookieOdds: player.bookieOverOdds,
                  fairOdds: player.fairOverOdds,
                  modelProb: player.overProb,
                };
                const inSlip = slipLegIds.includes(propLeg.id);

                return (
                  <div
                    key={player.id}
                    className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                            {player.teamShort} · {player.position}
                          </span>
                          <span className="text-xs font-bold text-white">
                            {player.playerName}
                          </span>
                          {player.usageBumpPct > 0 && (
                            <span className="font-mono-num rounded bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
                              +{player.usageBumpPct}% Usage-Bump
                            </span>
                          )}
                        </div>
                        <p className="font-mono-num mt-1 text-[11px] text-slate-400">
                          {player.effectiveStatus === 'out' ? (
                            <span className="text-rose-400">
                              Spieler abgemeldet (OUT) – Anteile auf Teamkollegen verteilt
                            </span>
                          ) : (
                            <>
                              Linie {player.line} {player.propCategory} → Proj.{' '}
                              <strong className="text-white">
                                {player.adjustedProjection}
                              </strong>{' '}
                              (Basis {player.baseProjection}) ·{' '}
                              <span
                                className={
                                  player.overEvPct > 0
                                    ? 'font-bold text-[#00FF87]'
                                    : 'text-slate-400'
                                }
                              >
                                {player.overEvPct > 0 ? '+' : ''}
                                {player.overEvPct}% EV
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      {/* Status Switcher + Quick Prop Add */}
                      <div className="flex items-center gap-1.5">
                        {(['fit', 'questionable', 'out'] as PlayerStatus[]).map(
                          (st) => {
                            const active = player.effectiveStatus === st;
                            const label =
                              st === 'fit'
                                ? 'Fit'
                                : st === 'questionable'
                                ? 'GTD'
                                : 'Out';
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => onChangePlayerStatus(player.id, st)}
                                className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                                  active
                                    ? st === 'fit'
                                      ? 'border-emerald-500/50 bg-emerald-500/20 text-[#00FF87]'
                                      : st === 'questionable'
                                      ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                                      : 'border-rose-500/50 bg-rose-500/20 text-rose-300'
                                    : 'border-slate-800 bg-[#111520] text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                {st === 'fit' && (
                                  <UserCheck className="mr-0.5 inline h-2.5 w-2.5" />
                                )}
                                {st === 'out' && (
                                  <UserMinus className="mr-0.5 inline h-2.5 w-2.5" />
                                )}
                                {label}
                              </button>
                            );
                          }
                        )}

                        {player.effectiveStatus !== 'out' && (
                          <button
                            type="button"
                            onClick={() => onToggleSlipLeg(propLeg)}
                            title="Über-Prop in den Wettschein"
                            className={`ml-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                              inSlip
                                ? 'border-[#00FF87] bg-[#00FF87]/20 text-[#00FF87]'
                                : 'border-slate-700 bg-[#111520] text-slate-200 hover:border-[#00FF87]/50'
                            }`}
                          >
                            Ü {formatOdds(player.bookieOverOdds)}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* "Was-wäre-wenn" Live-Simulator */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <Sliders className="h-4 w-4 text-[#00FF87]" />
              „Was-wäre-wenn“-Simulator (Live)
            </h3>
            {isWhatIfActive && (
              <button
                type="button"
                onClick={onResetWhatIf}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0E16] px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0B0E16] p-4">
            {/* Pace */}
            <div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">
                  Spieltempo (Pace-Faktor)
                </span>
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

            {/* Home Advantage */}
            <div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">
                  Heimvorteil-Gewichtung
                </span>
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

            {/* Form Weight */}
            <div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-300">
                  Form-Gewichtung (Letzte 5 Spiele)
                </span>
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

            {/* Football Weather */}
            {isFootball && (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-300">
                  Wetter-Einfluss (Fußball-xG &amp; Flanken)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'normal' as const, label: 'Trocken / Ideal', icon: Sparkles },
                    { id: 'rain' as const, label: 'Regen (-9% xG)', icon: CloudRain },
                    { id: 'wind' as const, label: 'Sturm (-14% xG)', icon: Wind },
                  ].map((w) => {
                    const Icon = w.icon;
                    const active = whatIf.weather === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          onChangeWhatIf({ ...whatIf, weather: w.id })
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold transition ${
                          active
                            ? 'border-blue-500 bg-blue-500/20 text-white'
                            : 'border-slate-800 bg-[#111520] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{w.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Monte Carlo Simulation (10,000x) + Line Movement Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 10,000x Monte Carlo */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Dices className="h-4 w-4 text-[#00FF87]" />
                Monte-Carlo-Simulation (10.000 Durchläufe)
              </h3>
              <p className="text-xs text-slate-400">
                Stochastische Tor-/Punkte-Verteilung &amp; Upset-Risiko
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMcSeed((s) => s + 1)}
              className="flex items-center gap-1.5 rounded-xl bg-[#00FF87] px-3 py-1.5 text-xs font-extrabold text-[#090B10] shadow shadow-[#00FF87]/20 transition hover:bg-emerald-300"
            >
              <Dices className="h-3.5 w-3.5" />
              10.000x neu simulieren
            </button>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-slate-800 bg-[#0B0E16] p-2.5">
              <p className="text-[10px] text-slate-400">Ø Sim-Ergebnis</p>
              <p className="font-mono-num mt-0.5 text-sm font-extrabold text-white">
                {monteCarlo.avgHomeScore} : {monteCarlo.avgAwayScore}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B0E16] p-2.5">
              <p className="text-[10px] text-slate-400">
                Über {monteCarlo.overLine} Trefferquote
              </p>
              <p className="font-mono-num mt-0.5 text-sm font-extrabold text-[#00FF87]">
                {monteCarlo.overHitPct}%
              </p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
              <p className="text-[10px] text-amber-200">
                Upset-Risiko ({monteCarlo.underdogName})
              </p>
              <p className="font-mono-num mt-0.5 text-sm font-extrabold text-amber-300">
                {monteCarlo.upsetRiskPct}%
              </p>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monteCarlo.distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="bucket"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  unit="%"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0E16',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value}%`, 'Häufigkeit']}
                />
                <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                  {monteCarlo.distribution.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.isOverLine ? '#00FF87' : '#3B82F6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top 5 Most Frequent Outcomes */}
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Top 5 häufigste Ausgänge aus 10.000 Simulationen
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {monteCarlo.topOutcomes.map((o, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-800 bg-[#0B0E16] p-2 text-center"
                >
                  <p className="font-mono-num text-xs font-extrabold text-white">
                    {o.label}
                  </p>
                  <p className="font-mono-num text-[11px] text-[#00FF87]">
                    {o.pct}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Line Movement (Markt vs. Modell Fair Odds) */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <TrendingDown className="h-4 w-4 text-blue-400" />
                Quoten-Verlauf (Line Movement &amp; Sharp Money)
              </h3>
              <p className="text-xs text-slate-400">
                Heimsieg Buchmacher-Marktquote vs. Faire Modell-Linie
              </p>
            </div>
            {match.sharpSignal && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#00FF87]/40 bg-[#00FF87]/15 px-2.5 py-1 text-[11px] font-bold text-[#00FF87]">
                <Flame className="h-3.5 w-3.5" />
                Sharp Drop -{match.sharpSignal.dropPct}%
              </span>
            )}
          </div>

          {match.sharpSignal && (
            <div className="mb-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-200">
              <strong>Sharp-Indikator:</strong> {match.sharpSignal.label}
            </div>
          )}

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={match.lineMovement}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0E16',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="marketHomeOdds"
                  name="Markt-Quote (Heim)"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="fairHomeOdds"
                  name="Modell Fair-Quote"
                  stroke="#00FF87"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Referee Info Card */}
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B0E16] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold text-white">
                  Schiedsrichter: {match.referee.name}
                </span>
              </div>
              <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                Linie: {match.referee.strictness}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-300">
              <div>
                <span className="text-slate-500">
                  {match.referee.cardsOrFoulsLabel}:
                </span>{' '}
                <strong className="font-mono-num text-white">
                  {match.referee.avgCardsOrFouls}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Rate:</span>{' '}
                <strong className="font-mono-num text-white">
                  {match.referee.penaltyOrFtaRate}
                </strong>
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              {match.referee.homeBiasNote}
            </p>
          </div>
        </section>
      </div>

      {/* Matchup Weaknesses (DvP / Tactics) + H2H */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <Shield className="h-4 w-4 text-orange-400" />
            {isFootball
              ? 'Taktische Matchup-Schwächen (Standards, Konter, Pressing)'
              : 'NBA Matchup-Mismatches & Defense vs. Position (DvP)'}
          </h3>
          <div className="space-y-3">
            {weaknesses.map((w, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {w.category}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      w.advantage === 'home'
                        ? 'bg-[#00FF87]/15 text-[#00FF87]'
                        : w.advantage === 'away'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {w.advantage === 'home'
                      ? `Vorteil ${match.homeTeam.shortName}`
                      : w.advantage === 'away'
                      ? `Vorteil ${match.awayTeam.shortName}`
                      : 'Ausgeglichen'}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
                  <span>
                    {match.homeTeam.shortName}:{' '}
                    <strong className="font-mono-num text-white">
                      {w.homeMetric}
                    </strong>
                  </span>
                  <span>
                    {match.awayTeam.shortName}:{' '}
                    <strong className="font-mono-num text-white">
                      {w.awayMetric}
                    </strong>
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  {w.edgeSummary}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Last 5 H2H Meetings */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <History className="h-4 w-4 text-blue-400" />
            Head-to-Head (Letzte Duelle)
          </h3>
          <div className="space-y-2">
            {match.h2h.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] px-3.5 py-2.5 text-xs"
              >
                <span className="font-mono-num text-slate-400">{item.date}</span>
                <div className="flex items-center gap-2 font-bold text-white">
                  <span>{item.homeTeam}</span>
                  <span className="font-mono-num rounded-md border border-slate-700 bg-[#111520] px-2 py-0.5">
                    {item.homeScore} : {item.awayScore}
                  </span>
                  <span>{item.awayTeam}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {item.note || 'Pflichtspiel'}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-800 bg-[#0B0E16] p-3 text-[11px] text-slate-400">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>
              Historische H2H-Ergebnisse dienen als taktischer Kontext – Kader-
              und Trainerwechsel werden über die aktuellen Elo-/Rating-Werte
              stärker gewichtet.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
