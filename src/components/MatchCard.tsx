import { Check, ChevronRight, Clock, Plus, Star } from 'lucide-react';
import {
  BetSlipLeg,
  MatchPrediction,
  OutcomeKey,
  SportMatch,
} from '../types/sports';
import { formatGermanDateTime } from '../utils/dateTime';
import { ProbabilityBar } from './ProbabilityBar';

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
  onOpenDetail,
  slipLegIds,
  onToggleSlipLeg,
  favorites,
  onToggleFavorite,
  minEvAlertThreshold,
}: MatchCardProps) {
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

  const matchTitle = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;

  // Determine the single strongest Value-Tip (+EV) for this match
  const candidates: Array<{
    leg: BetSlipLeg;
    label: string;
    evPct: number;
  }> = [
    {
      label: `${match.homeTeam.shortName} @ ${match.marketOdds.home.toFixed(2)}`,
      evPct: (prediction.homeWinProb * match.marketOdds.home - 1) * 100,
      leg: {
        id: `leg-${match.id}-home`,
        matchId: match.id,
        sport: match.sport,
        matchTitle,
        selectionLabel: `${match.homeTeam.name} Sieg`,
        marketType: '1X2 / Moneyline',
        side: 'home',
        bookieOdds: match.marketOdds.home,
        fairOdds: prediction.fairOdds.home,
        modelProb: prediction.homeWinProb,
        teamId: match.homeTeam.id,
      },
    },
    {
      label: `${match.awayTeam.shortName} @ ${match.marketOdds.away.toFixed(2)}`,
      evPct: (prediction.awayWinProb * match.marketOdds.away - 1) * 100,
      leg: {
        id: `leg-${match.id}-away`,
        matchId: match.id,
        sport: match.sport,
        matchTitle,
        selectionLabel: `${match.awayTeam.name} Sieg`,
        marketType: '1X2 / Moneyline',
        side: 'away',
        bookieOdds: match.marketOdds.away,
        fairOdds: prediction.fairOdds.away,
        modelProb: prediction.awayWinProb,
        teamId: match.awayTeam.id,
      },
    },
  ];

  if (isFootball && prediction.sport === 'football' && match.marketOdds.draw) {
    candidates.push({
      label: `Remis @ ${match.marketOdds.draw.toFixed(2)}`,
      evPct: (prediction.drawProb * match.marketOdds.draw - 1) * 100,
      leg: {
        id: `leg-${match.id}-draw`,
        matchId: match.id,
        sport: 'football',
        matchTitle,
        selectionLabel: 'Unentschieden (X)',
        marketType: '1X2 / Moneyline',
        side: 'draw',
        bookieOdds: match.marketOdds.draw,
        fairOdds: prediction.fairOdds.draw,
        modelProb: prediction.drawProb,
      },
    });
  }

  candidates.sort((a, b) => b.evPct - a.evPct);
  const bestPick = candidates[0];
  const isValue = bestPick.evPct >= minEvAlertThreshold;
  const inSlip = slipLegIds.includes(bestPick.leg.id);

  const isFav =
    favorites.includes(`team:${match.homeTeam.id}`) ||
    favorites.includes(`team:${match.awayTeam.id}`);

  const predictedScoreText = `${prediction.predictedScore.home} : ${prediction.predictedScore.away}`;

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
      className="group flex cursor-pointer flex-col justify-between gap-5 rounded-2xl border border-slate-800/80 bg-[#111520] p-5 transition duration-200 hover:border-slate-700 hover:bg-[#141926]"
    >
      {/* 1. Meta Row: League + Time / Live Score */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">
            {match.league}
          </span>
          {match.liveStatus === 'in' && (
            <span className="font-mono-num inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
              LIVE {match.liveHomeScore ?? 0}:{match.liveAwayScore ?? 0}
            </span>
          )}
          {match.liveStatus === 'post' && (
            <span className="font-mono-num rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
              FT {match.liveHomeScore ?? 0}:{match.liveAwayScore ?? 0}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          <span>
            {relativeDay}, <span className="font-mono-num text-slate-200">{timeLabel}</span>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(`team:${match.homeTeam.id}`);
            }}
            title="Als Favorit merken"
            className="ml-1 text-slate-500 transition hover:text-slate-200"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                isFav ? 'fill-[#00FF87] text-[#00FF87]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* 2. Teams & Predicted Score */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: match.homeTeam.badgeColor }}
            />
            <span className="truncate text-sm font-bold text-white">
              {match.homeTeam.name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: match.awayTeam.badgeColor }}
            />
            <span className="truncate text-sm font-bold text-slate-200">
              {match.awayTeam.name}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Prognose
          </div>
          <div className="font-mono-num text-lg font-extrabold text-white">
            {predictedScoreText}
          </div>
        </div>
      </div>

      {/* 3. Probability Bar */}
      <ProbabilityBar
        sport={match.sport}
        homeLabel={match.homeTeam.shortName}
        awayLabel={match.awayTeam.shortName}
        homeProb={probabilities.home}
        drawProb={probabilities.draw}
        awayProb={probabilities.away}
      />

      {/* 4. Top Value Tip (+EV) + Detail Link */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-800/70 pt-3.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSlipLeg(bestPick.leg);
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            inSlip
              ? 'bg-[#00FF87] text-slate-950'
              : isValue
              ? 'bg-[#00FF87]/12 text-[#00FF87] hover:bg-[#00FF87]/20'
              : 'bg-slate-800/80 text-slate-200 hover:bg-slate-800'
          }`}
        >
          {inSlip ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          <span>{bestPick.label}</span>
          <span className="font-mono-num text-[11px] opacity-90">
            {bestPick.evPct >= 0 ? `+${bestPick.evPct.toFixed(1)}% EV` : `${bestPick.evPct.toFixed(1)}%`}
          </span>
        </button>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition group-hover:text-white">
          Details
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </article>
  );
}
