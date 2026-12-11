import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CloudRain,
  Dices,
  History,
  Plus,
  RotateCcw,
  Scale,
  Share2,
  Shield,
  Sliders,
  TrendingDown,
  UserCheck,
  UserMinus,
  Users,
  Wind,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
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
import { calculateValueBet, formatOdds, formatPercent } from '../engine/oddsCalculator';
import { runMonteCarloSimulation } from '../engine/monteCarloEngine';
import { evaluatePlayerProps } from '../engine/usageAndPropsEngine';
import { ProbabilityBar } from '../components/ProbabilityBar';
import { getMatchShareUrl } from '../utils/urlRouter';
import {
  EspnMatchSummaryData,
  fetchEspnMatchSummary,
} from '../services/espnSummaryApi';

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

type DetailTab = 'overview' | 'props' | 'matchup' | 'simulator';

function SourceBadge({ source }: { source: 'live' | 'model' }) {
  return source === 'live' ? (
    <span className="inline-flex items-center gap-1 rounded-md bg-[#00FF87]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#00FF87]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#00FF87]" />
      LIVE
    </span>
  ) : (
    <span className="inline-flex items-center rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
      MODELL
    </span>
  );
}

function FormBadges({ form }: { form: FormResult[] }) {
  return (
    <div className="flex items-center gap-1">
      {form.map((res, i) => {
        const label = res === 'W' ? 'S' : res === 'D' ? 'U' : 'N';
        const cls =
          res === 'W'
            ? 'bg-[#00FF87]/15 text-[#00FF87]'
            : res === 'D'
            ? 'bg-slate-800 text-slate-300'
            : 'bg-rose-500/15 text-rose-400';
        return (
          <span
            key={i}
            className={`font-mono-num flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold ${cls}`}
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
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [mcResult, setMcResult] = useState<MonteCarloResult | null>(null);
  const [customOdds, setCustomOdds] = useState('');
  const [customSide, setCustomSide] = useState<'home' | 'draw' | 'away'>('home');
  const [espnSummary, setEspnSummary] = useState<EspnMatchSummaryData | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingSummary(true);
    setEspnSummary(null);
    void fetchEspnMatchSummary(match).then((res) => {
      if (!active) return;
      setEspnSummary(res);
      setLoadingSummary(false);
    });
    return () => {
      active = false;
    };
  }, [match]);

  const isFootball = match.sport === 'football' && prediction.sport === 'football';
  const iso = match.sport === 'football' ? match.kickoffIso : match.tipoffIso;
  const { dateLabel, timeLabel } = formatGermanDateTime(iso);
  const fullLabel = `${dateLabel}, ${timeLabel}`;
  const matchTitle = `${match.homeTeam.shortName} vs. ${match.awayTeam.shortName}`;

  // Merge live ESPN props if available, otherwise fall back to model props
  const effectiveProps = useMemo(() => {
    if (espnSummary && espnSummary.liveProps.length > 0) {
      return evaluatePlayerProps(espnSummary.liveProps, {}, whatIf);
    }
    return matchProps;
  }, [espnSummary, matchProps, whatIf]);

  const effectiveH2h =
    espnSummary && espnSummary.h2h.length > 0 ? espnSummary.h2h : match.h2h;

  const h2hSource: 'live' | 'model' =
    espnSummary?.h2hSource === 'live' ? 'live' : 'model';
  const propsSource: 'live' | 'model' =
    espnSummary?.propsSource === 'live' ? 'live' : 'model';
  const injuriesSource: 'live' | 'model' =
    espnSummary?.injuriesSource === 'live' ? 'live' : 'model';
  const rostersSource: 'live' | 'model' =
    espnSummary?.rostersSource === 'live' ? 'live' : 'model';

  const handleCopyUrl = async () => {
    const url = getMatchShareUrl(match.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      window.prompt('Match-URL kopieren:', url);
    }
  };

  const handleRunMonteCarlo = () => {
    const res = runMonteCarloSimulation(match, prediction, 10000);
    setMcResult(res);
  };

  const parsedCustom = parseFloat(customOdds.replace(',', '.'));
  const customProb =
    customSide === 'home'
      ? prediction.homeWinProb
      : customSide === 'away'
      ? prediction.awayWinProb
      : isFootball && prediction.sport === 'football'
      ? prediction.drawProb
      : 0;
  const customEv =
    customOdds.trim() !== '' && Number.isFinite(parsedCustom)
      ? calculateValueBet(customProb, parsedCustom)
      : null;

  const marketLegs: BetSlipLeg[] = useMemo(() => {
    const legs: BetSlipLeg[] = [
      {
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
    ];
    if (isFootball && prediction.sport === 'football' && match.marketOdds.draw) {
      legs.push({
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
      });
    }
    legs.push({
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
    });
    return legs;
  }, [match, prediction, isFootball, matchTitle]);

  const weaknesses =
    match.sport === 'football' ? match.tacticalWeaknesses : match.dvpWeaknesses;

  const tabs: Array<{ id: DetailTab; label: string }> = [
    { id: 'overview', label: 'Übersicht & Quoten' },
    { id: 'props', label: `Player Props (${effectiveProps.length})` },
    { id: 'matchup', label: 'Verletzungen & Matchup' },
    { id: 'simulator', label: 'Simulator' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg bg-[#111520] px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Zurück zu Spielen
        </button>

        <div className="flex items-center gap-2">
          {loadingSummary && (
            <span className="text-xs text-slate-400">Lade Live-Details…</span>
          )}
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111520] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            {copiedUrl ? (
              <Check className="h-3.5 w-3.5 text-[#00FF87]" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {copiedUrl ? 'Link kopiert' : 'Teilen'}
          </button>
        </div>
      </div>

      {/* Clean Scoreboard Header */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-200">{match.league}</span>
            <span>·</span>
            <span>{fullLabel}</span>
            <span>·</span>
            <span>{match.sport === 'football' ? match.venue : match.arena}</span>
          </div>
          {match.liveStatus === 'in' && (
            <span className="font-mono-num inline-flex items-center gap-1.5 rounded-md bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
              LIVE {match.liveHomeScore ?? 0} : {match.liveAwayScore ?? 0}
            </span>
          )}
          {match.liveStatus === 'post' && (
            <span className="font-mono-num rounded-md bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200">
              Endstand {match.liveHomeScore ?? 0} : {match.liveAwayScore ?? 0}
            </span>
          )}
        </div>

        <div className="grid items-center gap-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: match.homeTeam.badgeColor }}
              />
              <h1 className="text-xl font-extrabold text-white">
                {match.homeTeam.name}
              </h1>
            </div>
            <div className="mt-2.5">
              <FormBadges form={match.homeTeam.form} />
            </div>
          </div>

          <div className="text-center">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Modell-Prognose
            </div>
            <div className="font-mono-num mt-1 text-3xl font-extrabold text-white">
              {prediction.predictedScore.home} : {prediction.predictedScore.away}
            </div>
            {!isFootball && prediction.sport === 'nba' && (
              <div className="mt-1 text-xs text-slate-400">
                Spread: {prediction.predictedSpread.toFixed(1)} · Total:{' '}
                {prediction.predictedTotal.toFixed(1)}
              </div>
            )}
          </div>

          <div className="md:text-right">
            <div className="flex items-center gap-2.5 md:justify-end">
              <h2 className="text-xl font-extrabold text-white">
                {match.awayTeam.name}
              </h2>
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: match.awayTeam.badgeColor }}
              />
            </div>
            <div className="mt-2.5 flex md:justify-end">
              <FormBadges form={match.awayTeam.form} />
            </div>
          </div>
        </div>

        <div className="mt-6">
          <ProbabilityBar
            sport={match.sport}
            homeLabel={match.homeTeam.shortName}
            awayLabel={match.awayTeam.shortName}
            homeProb={prediction.homeWinProb}
            drawProb={
              isFootball && prediction.sport === 'football'
                ? prediction.drawProb
                : undefined
            }
            awayProb={prediction.awayWinProb}
          />
        </div>
      </section>

      {/* 4 Clean Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-800/80 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ÜBERSICHT & QUOTEN */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Fair vs Market Odds */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
            <h3 className="mb-4 text-sm font-bold text-white">
              Faire Quoten vs. Markt (+EV)
            </h3>
            <div className="space-y-3">
              {marketLegs.map((leg) => {
                const ev = (leg.modelProb * leg.bookieOdds - 1) * 100;
                const inSlip = slipLegIds.includes(leg.id);
                return (
                  <div
                    key={leg.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0E16] px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {leg.selectionLabel}
                      </div>
                      <div className="text-xs text-slate-400">
                        Modell: {formatPercent(leg.modelProb)} · Fair:{' '}
                        <span className="font-mono-num text-slate-200">
                          {formatOdds(leg.fairOdds)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSlipLeg(leg)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                        inSlip
                          ? 'bg-[#00FF87] text-slate-950'
                          : ev >= 3
                          ? 'bg-[#00FF87]/15 text-[#00FF87] hover:bg-[#00FF87]/25'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {inSlip ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      <span className="font-mono-num">{leg.bookieOdds.toFixed(2)}</span>
                      <span className="font-mono-num text-[11px]">
                        ({ev >= 0 ? `+${ev.toFixed(1)}%` : `${ev.toFixed(1)}%`})
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Custom Bookmaker Odds Check */}
            <div className="mt-5 border-t border-slate-800/80 pt-4">
              <div className="mb-2 text-xs font-semibold text-slate-300">
                Eigene Buchmacher-Quote prüfen
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={customSide}
                  onChange={(e) =>
                    setCustomSide(e.target.value as 'home' | 'draw' | 'away')
                  }
                  className="rounded-lg border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs text-white"
                >
                  <option value="home">{match.homeTeam.shortName} Sieg</option>
                  {isFootball && <option value="draw">Unentschieden</option>}
                  <option value="away">{match.awayTeam.shortName} Sieg</option>
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  value={customOdds}
                  onChange={(e) => setCustomOdds(e.target.value)}
                  placeholder="Quote z. B. 2.15"
                  className="w-36 rounded-lg border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
                {customEv && (
                  <span
                    className={`font-mono-num rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                      customEv.isValueBet
                        ? 'bg-[#00FF87]/15 text-[#00FF87]'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {customEv.isValueBet ? 'VALUE ' : 'Kein Value '}
                    {customEv.expectedValuePct >= 0
                      ? `+${customEv.expectedValuePct.toFixed(1)}% EV`
                      : `${customEv.expectedValuePct.toFixed(1)}% EV`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Line Movement Chart */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-[#00FF87]" />
                <h3 className="text-sm font-bold text-white">
                  Quoten-Verlauf (Markt vs. Fair)
                </h3>
              </div>
              <SourceBadge source="model" />
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={match.lineMovement}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E16',
                      border: '1px solid #1e293b',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="marketHomeOdds"
                    name="Markt Heim"
                    stroke="#00FF87"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="fairHomeOdds"
                    name="Modell Fair"
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLAYER PROPS */}
      {activeTab === 'props' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Spieler-Prognosen &amp; 10-Spiele-Form
            </h3>
            <SourceBadge source={propsSource} />
          </div>

          {effectiveProps.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-8 text-center text-sm text-slate-400">
              Für dieses Spiel liegen aktuell noch keine Spieler-Props vor.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {effectiveProps.map((prop) => {
                const chartData = prop.last10.map((v, idx) => ({
                  g: `G${idx + 1}`,
                  val: v,
                }));
                const overLeg: BetSlipLeg = {
                  id: `leg-prop-${prop.id}-over`,
                  matchId: match.id,
                  sport: match.sport,
                  matchTitle,
                  selectionLabel: `${prop.playerName} Über ${prop.line} ${prop.propCategory}`,
                  marketType: 'Player Prop',
                  side: 'over',
                  bookieOdds: prop.bookieOverOdds,
                  fairOdds: prop.fairOverOdds,
                  modelProb: prop.overProb,
                  playerId: prop.id,
                };
                const inSlip = slipLegIds.includes(overLeg.id);

                return (
                  <div
                    key={prop.id}
                    className="rounded-2xl border border-slate-800/80 bg-[#111520] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">
                          {prop.playerName}
                        </div>
                        <div className="text-xs text-slate-400">
                          {prop.teamName} · {prop.position} · {prop.propCategory}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSlipLeg(overLeg)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          inSlip
                            ? 'bg-[#00FF87] text-slate-950'
                            : 'bg-[#00FF87]/15 text-[#00FF87] hover:bg-[#00FF87]/25'
                        }`}
                      >
                        {inSlip ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        Über {prop.line} ({prop.overEvPct >= 0 ? `+${prop.overEvPct.toFixed(1)}%` : `${prop.overEvPct.toFixed(1)}%`})
                      </button>
                    </div>

                    <div className="mt-4 h-36">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <XAxis dataKey="g" stroke="#64748b" fontSize={10} />
                          <YAxis stroke="#64748b" fontSize={10} width={28} />
                          <ReferenceLine
                            y={prop.line}
                            stroke="#94a3b8"
                            strokeDasharray="3 3"
                          />
                          <Bar dataKey="val" radius={[4, 4, 0, 0]}>
                            {chartData.map((entry, idx) => (
                              <Cell
                                key={idx}
                                fill={entry.val >= prop.line ? '#00FF87' : '#334155'}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VERLETZUNGEN & MATCHUP */}
      {activeTab === 'matchup' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Live Injuries & Usage Bump */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                <h3 className="text-sm font-bold text-white">
                  Verletzungen &amp; Usage-Bump
                </h3>
              </div>
              <SourceBadge source={injuriesSource} />
            </div>

            {espnSummary && espnSummary.injuries.length > 0 ? (
              <div className="space-y-2.5">
                {espnSummary.injuries.slice(0, 10).map((inj) => (
                  <div
                    key={inj.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0E16] px-4 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">
                        {inj.name}{' '}
                        <span className="font-normal text-slate-400">
                          ({inj.teamName} · {inj.position})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">{inj.detail}</div>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                        inj.status === 'out'
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {inj.status === 'out' ? 'OUT' : 'FRAGLICH'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {matchProps.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0E16] px-4 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{p.playerName}</div>
                      <div className="text-[11px] text-slate-400">
                        {p.teamName} · Usage {(p.usageShare * 100).toFixed(0)}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChangePlayerStatus(
                          p.id,
                          p.effectiveStatus === 'out' ? 'fit' : 'out'
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        p.effectiveStatus === 'out'
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-[#00FF87]/15 text-[#00FF87]'
                      }`}
                    >
                      {p.effectiveStatus === 'out' ? (
                        <>
                          <UserMinus className="h-3 w-3" /> OUT
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3 w-3" /> FIT
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Rosters / Lineups OR H2H */}
          <div className="space-y-6">
            {espnSummary && espnSummary.rosters.length > 0 && (
              <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-slate-300" />
                    <h3 className="text-sm font-bold text-white">Kader / Aufstellung</h3>
                  </div>
                  <SourceBadge source={rostersSource} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {espnSummary.rosters.slice(0, 12).map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg bg-[#0B0E16] px-3 py-2 text-slate-200"
                    >
                      <span className="font-mono-num mr-1.5 text-slate-500">
                        #{r.jersey ?? '-'}
                      </span>
                      <span className="font-semibold">{r.name}</span>
                      <span className="ml-1 text-[10px] text-slate-400">
                        ({r.position})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* H2H */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-300" />
                  <h3 className="text-sm font-bold text-white">Head-to-Head (H2H)</h3>
                </div>
                <SourceBadge source={h2hSource} />
              </div>
              <div className="space-y-2">
                {effectiveH2h.slice(0, 5).map((h, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl bg-[#0B0E16] px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-slate-500">{h.date}</span>
                    <span className="font-medium text-slate-200">
                      {h.homeTeam} vs. {h.awayTeam}
                    </span>
                    <span className="font-mono-num font-bold text-white">
                      {h.homeScore}:{h.awayScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Referee & Matchup Weaknesses */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-slate-300" />
                  <h3 className="text-sm font-bold text-white">
                    Matchup &amp; Schiedsrichter
                  </h3>
                </div>
                <SourceBadge source="model" />
              </div>
              <div className="mb-3 rounded-xl bg-[#0B0E16] p-3 text-xs text-slate-300">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Scale className="h-3.5 w-3.5 text-slate-400" />
                  {match.referee.name} ({match.referee.strictness})
                </div>
                <p className="mt-1 text-slate-400">
                  {match.referee.cardsOrFoulsLabel}: {match.referee.avgCardsOrFouls} ·{' '}
                  {match.referee.penaltyOrFtaRate}
                </p>
              </div>
              <div className="space-y-2">
                {weaknesses.slice(0, 3).map((w, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-[#0B0E16] px-3.5 py-2.5 text-xs"
                  >
                    <div className="font-semibold text-white">{w.category}</div>
                    <div className="mt-0.5 text-slate-400">{w.edgeSummary}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SIMULATOR (WHAT-IF + MONTE CARLO) */}
      {activeTab === 'simulator' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* What-If Sliders */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#00FF87]" />
                <h3 className="text-sm font-bold text-white">
                  Was-wäre-wenn Regler
                </h3>
              </div>
              <button
                type="button"
                onClick={onResetWhatIf}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="space-y-5 text-xs">
              <div>
                <div className="mb-1.5 flex justify-between text-slate-300">
                  <span>Spieltempo (Pace)</span>
                  <span className="font-mono-num font-bold text-white">
                    {whatIf.paceMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.01}
                  value={whatIf.paceMultiplier}
                  onChange={(e) =>
                    onChangeWhatIf({
                      ...whatIf,
                      paceMultiplier: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#00FF87]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-slate-300">
                  <span>Heimvorteil-Gewichtung</span>
                  <span className="font-mono-num font-bold text-white">
                    {whatIf.homeAdvantageMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={whatIf.homeAdvantageMultiplier}
                  onChange={(e) =>
                    onChangeWhatIf({
                      ...whatIf,
                      homeAdvantageMultiplier: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#00FF87]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-slate-300">
                  <span>Form-Gewichtung</span>
                  <span className="font-mono-num font-bold text-white">
                    {whatIf.formWeight.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.05}
                  value={whatIf.formWeight}
                  onChange={(e) =>
                    onChangeWhatIf({
                      ...whatIf,
                      formWeight: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#00FF87]"
                />
              </div>

              {isFootball && (
                <div className="flex items-center gap-2 pt-1">
                  {(
                    [
                      { id: 'normal', label: 'Trocken', icon: null },
                      { id: 'rain', label: 'Regen', icon: CloudRain },
                      { id: 'wind', label: 'Starker Wind', icon: Wind },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() =>
                        onChangeWhatIf({ ...whatIf, weather: w.id })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        whatIf.weather === w.id
                          ? 'bg-[#00FF87]/15 text-[#00FF87]'
                          : 'bg-[#0B0E16] text-slate-400 hover:text-white'
                      }`}
                    >
                      {w.icon && <w.icon className="h-3.5 w-3.5" />}
                      {w.label}
                    </button>
                  ))}
                </div>
              )}

              {whatIf !== DEFAULT_WHAT_IF && (
                <p className="text-[11px] text-slate-400">
                  Alle Wahrscheinlichkeiten &amp; Quoten oben rechnen sofort live neu.
                </p>
              )}
            </div>
          </div>

          {/* 10,000x Monte Carlo */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#111520] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Dices className="h-4 w-4 text-[#00FF87]" />
                <h3 className="text-sm font-bold text-white">
                  10.000x Monte-Carlo-Simulation
                </h3>
              </div>
              <button
                type="button"
                onClick={handleRunMonteCarlo}
                className="rounded-lg bg-[#00FF87] px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-[#00e67a]"
              >
                10.000x simulieren
              </button>
            </div>

            {!mcResult ? (
              <div className="flex h-52 items-center justify-center rounded-xl bg-[#0B0E16] text-xs text-slate-400">
                Klicke auf „10.000x simulieren“, um die Ergebnisverteilung zu berechnen.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#0B0E16] p-3">
                    <div className="text-[10px] text-slate-400">Heim</div>
                    <div className="font-mono-num text-base font-bold text-white">
                      {mcResult.homeWinPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B0E16] p-3">
                    <div className="text-[10px] text-slate-400">Upset-Risiko</div>
                    <div className="font-mono-num text-base font-bold text-rose-400">
                      {mcResult.upsetRiskPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B0E16] p-3">
                    <div className="text-[10px] text-slate-400">Auswärts</div>
                    <div className="font-mono-num text-base font-bold text-white">
                      {mcResult.awayWinPct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mcResult.distribution}>
                      <XAxis dataKey="bucket" stroke="#64748b" fontSize={10} />
                      <YAxis stroke="#64748b" fontSize={10} width={28} />
                      <Bar dataKey="pct" fill="#00FF87" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
