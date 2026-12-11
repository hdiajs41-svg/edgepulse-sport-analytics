import {
  ArrowUpRight,
  Bell,
  Check,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  BetSlipLeg,
  EvaluatedPlayerProp,
  MatchPrediction,
  SportMatch,
  SportType,
} from '../types/sports';
import { AutoComboPreset } from '../engine/correlationAndParlayEngine';
import { formatOdds, probabilityToFairOdds } from '../engine/oddsCalculator';

interface TopPicksPageProps {
  activeSport: SportType | 'all';
  items: Array<{ match: SportMatch; prediction: MatchPrediction }>;
  evaluatedProps: EvaluatedPlayerProp[];
  autoCombos: AutoComboPreset[];
  slipLegIds: string[];
  onToggleSlipLeg: (leg: BetSlipLeg) => void;
  onLoadPreset: (legs: BetSlipLeg[]) => void;
  onOpenMatch: (matchId: string) => void;
  minEvThreshold: number;
}

export function TopPicksPage({
  activeSport,
  items,
  evaluatedProps,
  autoCombos,
  slipLegIds,
  onToggleSlipLeg,
  onLoadPreset,
  onOpenMatch,
  minEvThreshold,
}: TopPicksPageProps) {
  const rankedPicks: Array<{
    leg: BetSlipLeg;
    evPct: number;
    confidence: string;
    reason: string;
  }> = [];

  for (const { match, prediction } of items) {
    if (activeSport !== 'all' && match.sport !== activeSport) continue;
    const title = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;

    const homeEv = Number(
      ((prediction.homeWinProb * match.marketOdds.home - 1) * 100).toFixed(1)
    );
    if (homeEv > 0) {
      rankedPicks.push({
        evPct: homeEv,
        confidence: prediction.confidence,
        reason:
          match.sharpSignal?.label ||
          `Heimstärke & Rating-Vorteil (${Math.round(prediction.homeWinProb * 100)}% Modell vs. ${Math.round((1 / match.marketOdds.home) * 100)}% Markt)`,
        leg: {
          id: `leg-${match.id}-home`,
          matchId: match.id,
          sport: match.sport,
          matchTitle: title,
          selectionLabel: `${match.homeTeam.name} Sieg`,
          marketType: '1X2 / Moneyline',
          side: 'home',
          teamId: match.homeTeam.id,
          bookieOdds: match.marketOdds.home,
          fairOdds: prediction.fairOdds.home,
          modelProb: prediction.homeWinProb,
        },
      });
    }

    const awayEv = Number(
      ((prediction.awayWinProb * match.marketOdds.away - 1) * 100).toFixed(1)
    );
    if (awayEv > 0) {
      rankedPicks.push({
        evPct: awayEv,
        confidence: prediction.confidence,
        reason: `Auswärts-Underdog-Value (${Math.round(prediction.awayWinProb * 100)}% Modellwahrscheinlichkeit)`,
        leg: {
          id: `leg-${match.id}-away`,
          matchId: match.id,
          sport: match.sport,
          matchTitle: title,
          selectionLabel: `${match.awayTeam.name} Sieg`,
          marketType: '1X2 / Moneyline',
          side: 'away',
          teamId: match.awayTeam.id,
          bookieOdds: match.marketOdds.away,
          fairOdds: prediction.fairOdds.away,
          modelProb: prediction.awayWinProb,
        },
      });
    }

    if (match.sport === 'football' && prediction.sport === 'football') {
      const overProb = prediction.factors.over25Prob;
      const overEv = Number(
        ((overProb * match.marketOdds.overOdds - 1) * 100).toFixed(1)
      );
      if (overEv > 1) {
        rankedPicks.push({
          evPct: overEv,
          confidence: overProb >= 0.62 ? 'Hoch' : 'Mittel',
          reason: `Poisson-xG Summe ${(
            prediction.expectedHomeGoals + prediction.expectedAwayGoals
          ).toFixed(2)} Tore`,
          leg: {
            id: `leg-${match.id}-over`,
            matchId: match.id,
            sport: 'football',
            matchTitle: title,
            selectionLabel: `Über ${match.marketOdds.totalLine} Tore`,
            marketType: 'Über / Unter',
            side: 'over',
            bookieOdds: match.marketOdds.overOdds,
            fairOdds: probabilityToFairOdds(overProb),
            modelProb: overProb,
          },
        });
      }
    }
  }

  for (const p of evaluatedProps) {
    if (activeSport !== 'all' && p.sport !== activeSport) continue;
    if (p.effectiveStatus === 'out' || p.bestEvPct <= 0) continue;

    const isOver = p.recommendedSide === 'over';
    rankedPicks.push({
      evPct: p.bestEvPct,
      confidence: p.bestEvPct >= 8 ? 'Hoch' : 'Mittel',
      reason: `${p.dvpLabel}${
        p.usageBumpPct > 0 ? ` · +${p.usageBumpPct}% Usage-Bump` : ''
      } · L10: ${p.hitRateL10}/10`,
      leg: {
        id: `leg-prop-${p.id}-${p.recommendedSide}`,
        matchId: p.matchId,
        sport: p.sport,
        matchTitle: `${p.teamShort} vs. ${p.opponentShort}`,
        selectionLabel: `${p.playerName} ${isOver ? 'Über' : 'Unter'} ${p.line} ${p.propCategory}`,
        marketType: 'Player Prop',
        side: p.recommendedSide,
        teamId: p.teamId,
        playerId: p.id,
        bookieOdds: isOver ? p.bookieOverOdds : p.bookieUnderOdds,
        fairOdds: isOver ? p.fairOverOdds : p.fairUnderOdds,
        modelProb: isOver ? p.overProb : p.underProb,
      },
    });
  }

  rankedPicks.sort((a, b) => b.evPct - a.evPct);

  return (
    <div className="space-y-6">
      {/* Auto-Kombi Generator Showcase */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Wand2 className="h-5 w-5 text-[#00FF87]" />
              1-Klick Auto-Kombi &amp; Top Value Edges
            </h1>
            <p className="text-xs text-slate-400">
              Mathematisch kuratierte Kombis unter Berücksichtigung der
              Korrelations-Matrix
            </p>
          </div>
          <span className="flex items-center gap-1.5 rounded-xl border border-[#00FF87]/30 bg-[#00FF87]/10 px-3 py-1 text-xs font-bold text-[#00FF87]">
            <Bell className="h-3.5 w-3.5" />
            Alert-Schwelle: &gt;+{minEvThreshold}% EV
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {autoCombos.map((combo) => {
            const totalOdds = combo.legs.reduce((a, l) => a * l.bookieOdds, 1);
            return (
              <div
                key={combo.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0B0E16] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-[#00FF87]/30 bg-[#00FF87]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
                      {combo.badge}
                    </span>
                    <span className="font-mono-num text-sm font-extrabold text-white">
                      Gesamt {formatOdds(totalOdds)}
                    </span>
                  </div>
                  <h2 className="mt-2 text-sm font-extrabold text-white">
                    {combo.title}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {combo.subtitle}
                  </p>

                  <ul className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3">
                    {combo.legs.map((l) => (
                      <li
                        key={l.id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="truncate text-slate-200">
                          • {l.selectionLabel}
                        </span>
                        <span className="font-mono-num ml-2 shrink-0 font-bold text-[#00FF87]">
                          {formatOdds(l.bookieOdds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadPreset(combo.legs)}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#00FF87] py-2 text-xs font-extrabold text-[#090B10] transition hover:bg-emerald-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Kombi in Wettschein laden
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ranked +EV Picks Table */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-slate-300">
          Alle erkannten +EV Picks ({rankedPicks.length})
        </h2>

        <div className="space-y-2.5">
          {rankedPicks.map(({ leg, evPct, confidence, reason }) => {
            const inSlip = slipLegIds.includes(leg.id);
            const isAlert = evPct >= minEvThreshold;

            return (
              <div
                key={leg.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition sm:flex-row sm:items-center ${
                  isAlert
                    ? 'border-[#00FF87]/45 bg-[#0B0E16]'
                    : 'border-slate-800 bg-[#0B0E16]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        leg.sport === 'football'
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      {leg.sport === 'football' ? 'Fußball' : 'NBA'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {leg.matchTitle} · {leg.marketType}
                    </span>
                    {isAlert && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00FF87]">
                        <Bell className="h-2.5 w-2.5" /> ALERT
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenMatch(leg.matchId)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-400 hover:text-white"
                    >
                      Match öffnen <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="text-sm font-extrabold text-white">
                    {leg.selectionLabel}
                  </p>
                  <p className="text-xs text-slate-400">{reason}</p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="text-right">
                    <span className="font-mono-num inline-block rounded-lg border border-[#00FF87]/40 bg-[#00FF87]/15 px-2.5 py-0.5 text-xs font-extrabold text-[#00FF87]">
                      +{evPct.toFixed(1)}% EV
                    </span>
                    <p className="font-mono-num mt-1 text-[11px] text-slate-400">
                      Fair {formatOdds(leg.fairOdds)} ({Math.round(leg.modelProb * 100)}%) ·{' '}
                      {confidence}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSlipLeg(leg)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                      inSlip
                        ? 'border-[#00FF87] bg-[#00FF87] text-[#090B10]'
                        : 'border-slate-700 bg-[#111520] text-white hover:border-[#00FF87]'
                    }`}
                  >
                    <span className="font-mono-num">{formatOdds(leg.bookieOdds)}</span>
                    {inSlip ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 text-[#00FF87]" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
