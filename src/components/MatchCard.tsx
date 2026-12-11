import { useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Plus,
  Share2,
  Star,
} from 'lucide-react';
import {
  BetSlipLeg,
  MatchPrediction,
  OutcomeKey,
  SportMatch,
} from '../types/sports';
import { formatGermanDateTime } from '../utils/dateTime';
import { calculateValueBet, formatOdds } from '../engine/oddsCalculator';
import { ProbabilityBar } from './ProbabilityBar';
import { ValueBetInput } from './ValueBetInput';
import { getMatchShareUrl } from '../utils/urlRouter';

export interface CardValueInputState {
  outcome: OutcomeKey;
  oddsText: string;
}

interface MatchCardProps {
  match: SportMatch;
  prediction: MatchPrediction;
  valueState: CardValueInputState;
  onChangeValueState: (next: CardValueInputState) => void;
  onOpenDetail: () => void;
  slipLegIds: string[];
  onToggleSlipLeg: (leg: BetSlipLeg) => void;
  favorites: string[];
  onToggleFavorite: (entityId: string) => void;
  minEvAlertThreshold: number;
}

export function MatchCard({
  match,
  prediction,
  valueState,
  onChangeValueState,
  onOpenDetail,
  slipLegIds,
  onToggleSlipLeg,
  favorites,
  onToggleFavorite,
  minEvAlertThreshold,
}: MatchCardProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const isFootball = match.sport === 'football' && prediction.sport === 'football';
  const iso = match.sport === 'football' ? match.kickoffIso : match.tipoffIso;
  const { relativeDay, timeLabel } = formatGermanDateTime(iso);

  const probabilities = isFootball
    ? {
        home: prediction.homeWinProb,
        draw: prediction.drawProb,
        away: prediction.awayWinProb,
      }
    : {
        home: prediction.homeWinProb,
        away: prediction.awayWinProb,
      };

  // Evaluate market reference EVs
  const homeMarketEv = (prediction.homeWinProb * match.marketOdds.home - 1) * 100;
  const awayMarketEv = (prediction.awayWinProb * match.marketOdds.away - 1) * 100;
  const drawMarketEv =
    isFootball && match.marketOdds.draw
      ? (prediction.drawProb * match.marketOdds.draw - 1) * 100
      : -99;

  const bestMarketEv = Math.max(homeMarketEv, awayMarketEv, drawMarketEv);

  // Also check custom user-typed bookmaker odds
  const parsedBookie = parseFloat(valueState.oddsText.replace(',', '.'));
  const selectedProb =
    valueState.outcome === 'home'
      ? probabilities.home
      : valueState.outcome === 'away'
      ? probabilities.away
      : probabilities.draw ?? 0;

  const customValueCheck =
    valueState.oddsText.trim() !== '' && !Number.isNaN(parsedBookie)
      ? calculateValueBet(selectedProb, parsedBookie)
      : null;

  const triggersAlert =
    bestMarketEv >= minEvAlertThreshold ||
    (customValueCheck !== null &&
      customValueCheck.expectedValuePct >= minEvAlertThreshold);

  const homeFav = favorites.includes(`team:${match.homeTeam.id}`);
  const awayFav = favorites.includes(`team:${match.awayTeam.id}`);

  const spreadLabel =
    !isFootball && prediction.sport === 'nba'
      ? prediction.predictedSpread <= 0
        ? `${match.homeTeam.shortName} ${prediction.predictedSpread.toFixed(1)}`
        : `${match.awayTeam.shortName} -${prediction.predictedSpread.toFixed(1)}`
      : null;

  const matchTitle = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;

  const handleCopyUrl = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getMatchShareUrl(match.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      window.prompt('Match-URL kopieren:', url);
    }
  };

  const quickButtons: Array<{
    leg: BetSlipLeg;
    shortLabel: string;
    evPct: number;
  }> = isFootball && prediction.sport === 'football'
    ? [
        {
          shortLabel: '1',
          evPct: homeMarketEv,
          leg: {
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
        },
        {
          shortLabel: 'X',
          evPct: drawMarketEv,
          leg: {
            id: `leg-${match.id}-draw`,
            matchId: match.id,
            sport: 'football',
            matchTitle,
            selectionLabel: `Remis (X) · ${matchTitle}`,
            marketType: '1X2 / Moneyline',
            side: 'draw',
            bookieOdds: match.marketOdds.draw ?? 3.5,
            fairOdds: prediction.fairOdds.draw,
            modelProb: prediction.drawProb,
          },
        },
        {
          shortLabel: '2',
          evPct: awayMarketEv,
          leg: {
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
        },
      ]
    : [
        {
          shortLabel: match.homeTeam.shortName,
          evPct: homeMarketEv,
          leg: {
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
        },
        {
          shortLabel: `Über ${match.marketOdds.totalLine}`,
          evPct: 3.2,
          leg: {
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
        },
        {
          shortLabel: match.awayTeam.shortName,
          evPct: awayMarketEv,
          leg: {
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
        },
      ];

  return (
    <article
      onClick={onOpenDetail}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail();
        }
      }}
      className={`group relative flex cursor-pointer flex-col justify-between gap-3.5 rounded-2xl border bg-[#111520] p-4 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl ${
        triggersAlert
          ? 'border-[#00FF87]/50 ring-1 ring-[#00FF87]/20'
          : isFootball
          ? 'border-slate-800/90 hover:border-blue-500/50'
          : 'border-slate-800/90 hover:border-orange-500/50'
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
              isFootball
                ? 'border-blue-500/30 bg-blue-500/15 text-blue-300'
                : 'border-orange-500/30 bg-orange-500/15 text-orange-300'
            }`}
          >
            {match.league}
          </span>
          {match.liveStatus === 'in' && (
            <span className="font-mono-num inline-flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
              LIVE {match.liveHomeScore ?? 0}:{match.liveAwayScore ?? 0}
            </span>
          )}
          {match.liveStatus === 'post' && (
            <span className="font-mono-num inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
              FT {match.liveHomeScore ?? 0}:{match.liveAwayScore ?? 0}
            </span>
          )}
          {triggersAlert && (
            <span className="font-mono-num inline-flex items-center gap-1 rounded-md border border-[#00FF87]/40 bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
              <Bell className="h-2.5 w-2.5" />+{ Math.max(bestMarketEv, customValueCheck?.expectedValuePct ?? 0).toFixed(1)}% EV
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 text-xs text-slate-300">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span>{relativeDay}</span>
          <span className="font-mono-num text-slate-200">{timeLabel}</span>
          <button
            type="button"
            onClick={handleCopyUrl}
            title="Direkte Spiel-URL kopieren"
            className="ml-1 rounded-md border border-slate-800 bg-[#0B0E16] p-1 text-slate-400 transition hover:border-slate-700 hover:text-white"
          >
            {copiedLink ? (
              <Check className="h-3 w-3 text-[#00FF87]" />
            ) : (
              <Share2 className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {/* Context & Sharp Badges */}
      {(match.contextBadges.length > 0 || match.sharpSignal) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {match.contextBadges.slice(0, 2).map((b, i) => (
            <span
              key={i}
              title={b.description}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                b.tone === 'danger'
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  : b.tone === 'warning'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  : b.tone === 'accent'
                  ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300'
              }`}
            >
              {b.label}
            </span>
          ))}
          {match.sharpSignal && (
            <span
              title={match.sharpSignal.label}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-[#00FF87]"
            >
              <Flame className="h-2.5 w-2.5" />
              Sharp -{match.sharpSignal.dropPct}%
            </span>
          )}
        </div>
      )}

      {/* Teams & Predicted Score */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 py-0.5">
        {/* Home */}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              style={{
                backgroundColor: `${match.homeTeam.badgeColor}26`,
                borderColor: `${match.homeTeam.badgeColor}66`,
              }}
              className="font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold text-white"
            >
              {match.homeTeam.shortName}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="truncate text-sm font-bold text-white">
                  {match.homeTeam.name}
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(`team:${match.homeTeam.id}`);
                  }}
                  className={`shrink-0 ${
                    homeFav ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'
                  }`}
                >
                  <Star className="h-3 w-3" fill={homeFav ? 'currentColor' : 'none'} />
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                {match.sport === 'football'
                  ? `Elo ${match.homeTeam.elo}`
                  : match.homeTeam.record}
              </p>
            </div>
          </div>
        </div>

        {/* Score */}
        <div className="flex flex-col items-center">
          <div
            className={`font-mono-num rounded-xl border px-3 py-1 text-base font-extrabold text-white ${
              isFootball
                ? 'border-blue-500/30 bg-blue-500/10'
                : 'border-orange-500/30 bg-orange-500/10'
            }`}
          >
            {prediction.predictedScore.home} : {prediction.predictedScore.away}
          </div>
          {isFootball && prediction.sport === 'football' ? (
            <span className="font-mono-num mt-0.5 text-[10px] text-slate-400">
              xG {prediction.expectedHomeGoals.toFixed(1)}–{prediction.expectedAwayGoals.toFixed(1)}
            </span>
          ) : (
            !isFootball &&
            prediction.sport === 'nba' && (
              <span className="font-mono-num mt-0.5 text-[10px] font-semibold text-orange-300">
                {spreadLabel} · O/U {prediction.predictedTotal}
              </span>
            )
          )}
        </div>

        {/* Away */}
        <div className="min-w-0 text-right">
          <div className="flex flex-row-reverse items-center gap-2">
            <span
              style={{
                backgroundColor: `${match.awayTeam.badgeColor}26`,
                borderColor: `${match.awayTeam.badgeColor}66`,
              }}
              className="font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold text-white"
            >
              {match.awayTeam.shortName}
            </span>
            <div className="min-w-0">
              <div className="flex flex-row-reverse items-center gap-1">
                <p className="truncate text-sm font-bold text-white">
                  {match.awayTeam.name}
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(`team:${match.awayTeam.id}`);
                  }}
                  className={`shrink-0 ${
                    awayFav ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'
                  }`}
                >
                  <Star className="h-3 w-3" fill={awayFav ? 'currentColor' : 'none'} />
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                {match.sport === 'football'
                  ? `Elo ${match.awayTeam.elo}`
                  : match.awayTeam.record}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Probability Bar */}
      <ProbabilityBar
        sport={match.sport}
        homeLabel={match.homeTeam.shortName}
        awayLabel={match.awayTeam.shortName}
        homeProb={prediction.homeWinProb}
        drawProb={prediction.sport === 'football' ? prediction.drawProb : undefined}
        awayProb={prediction.awayWinProb}
      />

      {/* 1-Click Add to Bet-Slip Odds Row (Market vs Fair) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="grid grid-cols-3 gap-2"
      >
        {quickButtons.map(({ leg, shortLabel, evPct }) => {
          const inSlip = slipLegIds.includes(leg.id);
          const isVal = evPct >= minEvAlertThreshold;
          return (
            <button
              key={leg.id}
              type="button"
              onClick={() => onToggleSlipLeg(leg)}
              title="In den Wettschein übernehmen"
              className={`flex flex-col items-center rounded-xl border px-2 py-1.5 transition ${
                inSlip
                  ? 'border-[#00FF87] bg-[#00FF87]/15 text-white'
                  : isVal
                  ? 'border-[#00FF87]/40 bg-[#0B0E16] hover:border-[#00FF87]'
                  : 'border-slate-800 bg-[#0B0E16] hover:border-slate-600'
              }`}
            >
              <div className="flex w-full items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold">{shortLabel}</span>
                <span className="flex items-center gap-0.5 text-[#00FF87]">
                  {inSlip ? (
                    <Check className="h-2.5 w-2.5" />
                  ) : (
                    <Plus className="h-2.5 w-2.5 text-slate-500" />
                  )}
                </span>
              </div>
              <span className="font-mono-num text-sm font-extrabold text-white">
                {formatOdds(leg.bookieOdds)}
              </span>
              <span className="font-mono-num text-[10px] text-slate-400">
                Fair {formatOdds(leg.fairOdds)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom Bookmaker Odds Input */}
      <ValueBetInput
        sport={match.sport}
        selectedOutcome={valueState.outcome}
        onSelectOutcome={(outcome) =>
          onChangeValueState({ ...valueState, outcome })
        }
        bookieOddsInput={valueState.oddsText}
        onBookieOddsChange={(oddsText) =>
          onChangeValueState({ ...valueState, oddsText })
        }
        probabilities={probabilities}
      />

      {/* Footer CTA to Full Match Detail URL */}
      <div className="flex items-center justify-between border-t border-slate-800/70 pt-2 text-xs">
        <span className="truncate text-[11px] text-slate-500">
          Schiri: {match.referee.name.split(' (')[0]}
        </span>
        <span
          className={`flex shrink-0 items-center gap-1 font-bold transition group-hover:translate-x-0.5 ${
            isFootball ? 'text-blue-400' : 'text-orange-400'
          }`}
        >
          <span>Pro-Analyse &amp; 10k-Sim</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
}
