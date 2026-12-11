import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ReceiptText, SearchX } from 'lucide-react';
import {
  AlertSettings,
  ApiSettings,
  AppPage,
  BetSlipLeg,
  DEFAULT_WHAT_IF,
  FetchMatchesResult,
  FootballLeague,
  FootballMatch,
  MatchPrediction,
  NbaMatch,
  PaperTradeTicket,
  PlayerStatus,
  SportMatch,
  SportType,
  TimeframeFilter,
  WhatIfParams,
} from './types/sports';
import { fetchFootballMatches } from './services/footballApi';
import { fetchNbaMatches } from './services/nbaApi';
import { MOCK_PLAYER_PROPS } from './data/playerPropsMock';
import { INITIAL_SAMPLE_PAPER_TRADES } from './data/tickerAndTrendsMock';
import { predictFootballMatch } from './engine/footballPrediction';
import { predictNbaMatch } from './engine/nbaPrediction';
import {
  computeMatchInjuryImpact,
  evaluatePlayerProps,
} from './engine/usageAndPropsEngine';
import { generateAutoCombos } from './engine/correlationAndParlayEngine';
import { autoSettlePaperTickets } from './engine/paperSettlementEngine';
import { matchesTimeframe } from './utils/dateTime';
import {
  decodeSlipFromUrl,
  navigateToRoute,
  parseCurrentUrl,
  RouteState,
} from './utils/urlRouter';
import { LiveTicker } from './components/LiveTicker';
import { Header } from './components/Header';
import { CommandSearchModal } from './components/CommandSearchModal';
import { BetSlipSidebar } from './components/BetSlipSidebar';
import { FilterBar } from './components/FilterBar';
import { StatsOverview } from './components/StatsOverview';
import { CardValueInputState, MatchCard } from './components/MatchCard';
import { DisclaimerModal } from './components/DisclaimerModal';
import { Footer } from './components/Footer';

const MatchDetailPage = lazy(() =>
  import('./pages/MatchDetailPage').then((m) => ({ default: m.MatchDetailPage }))
);
const TopPicksPage = lazy(() =>
  import('./pages/TopPicksPage').then((m) => ({ default: m.TopPicksPage }))
);
const PlayerPropsPage = lazy(() =>
  import('./pages/PlayerPropsPage').then((m) => ({ default: m.PlayerPropsPage }))
);
const TrendsPage = lazy(() =>
  import('./pages/TrendsPage').then((m) => ({ default: m.TrendsPage }))
);
const SimulatorPage = lazy(() =>
  import('./pages/SimulatorPage').then((m) => ({ default: m.SimulatorPage }))
);
const PaperTradingPage = lazy(() =>
  import('./pages/PaperTradingPage').then((m) => ({ default: m.PaperTradingPage }))
);
const CalculatorsPage = lazy(() =>
  import('./pages/CalculatorsPage').then((m) => ({ default: m.CalculatorsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-28 animate-pulse rounded-2xl bg-[#111520]" />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-[#111520]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#111520]" />
      </div>
    </div>
  );
}

const DISCLAIMER_STORAGE_KEY = 'edgepulse_disclaimer_accepted_v1';
const SETTINGS_STORAGE_KEY = 'edgepulse_api_settings_v1';
const ALERTS_STORAGE_KEY = 'edgepulse_alert_settings_v1';
const FAVORITES_STORAGE_KEY = 'edgepulse_favorites_v1';
const SLIP_STORAGE_KEY = 'edgepulse_betslip_v1';
const PAPER_STORAGE_KEY = 'edgepulse_paper_trades_v1';

const DEFAULT_API_SETTINGS: ApiSettings = {
  footballProvider: 'football-data',
  footballApiKey: '',
  nbaProvider: 'balldontlie',
  nbaApiKey: '',
  useLiveApis: false,
};

const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  minEvPct: 5,
  highlightFavoritesOnly: false,
  showSharpAlerts: true,
  defaultStakeUnits: 20,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  // URL Route state
  const [route, setRoute] = useState<RouteState>(() => parseCurrentUrl());

  useEffect(() => {
    const onPopState = () => setRoute(parseCurrentUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const goToPage = useCallback((page: AppPage) => {
    navigateToRoute({ page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goToMatch = useCallback((matchId: string) => {
    navigateToRoute({ page: 'match-detail', matchId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Global sport & filters
  const [activeSport, setActiveSport] = useState<SportType | 'all'>('all');
  const [selectedLeague, setSelectedLeague] = useState<FootballLeague | 'ALL'>('ALL');
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyValueAlerts, setOnlyValueAlerts] = useState(false);

  // Settings, Favorites, Alerts
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() =>
    readStorage(SETTINGS_STORAGE_KEY, DEFAULT_API_SETTINGS)
  );
  const [alertSettings, setAlertSettings] = useState<AlertSettings>(() =>
    readStorage(ALERTS_STORAGE_KEY, DEFAULT_ALERT_SETTINGS)
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage(FAVORITES_STORAGE_KEY, ['team:bayern', 'team:bos', 'player:pp-tatum'])
  );

  // What-If & Injury Overrides (shared across Simulator, Match Detail, Props & Cards!)
  const [whatIf, setWhatIf] = useState<WhatIfParams>(DEFAULT_WHAT_IF);
  const [playerStatusOverrides, setPlayerStatusOverrides] = useState<
    Record<string, PlayerStatus>
  >({});

  // Bet-Slip (supports ?slip=... shared links!)
  const [slipLegs, setSlipLegs] = useState<BetSlipLeg[]>(() => {
    const shared = decodeSlipFromUrl();
    if (shared) return shared;
    return readStorage<BetSlipLeg[]>(SLIP_STORAGE_KEY, []);
  });

  // Bet-Slip stays collapsed by default until opened or a shared ?slip= link is loaded
  const [isSlipOpen, setIsSlipOpen] = useState<boolean>(() =>
    Boolean(decodeSlipFromUrl())
  );

  // Paper-Trading Bankroll & Tickets
  const [paperTickets, setPaperTickets] = useState<PaperTradeTicket[]>(() =>
    readStorage(PAPER_STORAGE_KEY, INITIAL_SAMPLE_PAPER_TRADES)
  );
  const [lastAutoSettledCount, setLastAutoSettledCount] = useState(0);

  // Command Search Modal (Ctrl+K / Cmd+K)
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Mandatory First-Visit Gambling Disclaimer
  const [showDisclaimer, setShowDisclaimer] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISCLAIMER_STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });

  // Match Data Fetching
  const [footballData, setFootballData] =
    useState<FetchMatchesResult<FootballMatch> | null>(null);
  const [nbaData, setNbaData] = useState<FetchMatchesResult<NbaMatch> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [valueInputs, setValueInputs] = useState<Record<string, CardValueInputState>>(
    {}
  );

  const loadAllData = useCallback(
    async (settings: ApiSettings, forceRefresh = false) => {
      setIsLoading(true);
      const [fbRes, nbaRes] = await Promise.all([
        fetchFootballMatches(settings, forceRefresh),
        fetchNbaMatches(settings, forceRefresh),
      ]);
      setFootballData(fbRes);
      setNbaData(nbaRes);
      setIsLoading(false);

      // Auto-settle open Paper-Trading tickets against finished ESPN matches
      const combinedMatches: SportMatch[] = [...fbRes.matches, ...nbaRes.matches];
      setPaperTickets((prev) => {
        const { updatedTickets, settledCount } = autoSettlePaperTickets(
          prev,
          combinedMatches
        );
        if (settledCount > 0) {
          setLastAutoSettledCount(settledCount);
          return updatedTickets;
        }
        return prev;
      });
    },
    []
  );

  useEffect(() => {
    void loadAllData(apiSettings);
  }, [apiSettings, loadAllData]);

  // Persist user state
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alertSettings));
    } catch {
      // ignore
    }
  }, [alertSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(SLIP_STORAGE_KEY, JSON.stringify(slipLegs));
    } catch {
      // ignore
    }
  }, [slipLegs]);

  useEffect(() => {
    try {
      localStorage.setItem(PAPER_STORAGE_KEY, JSON.stringify(paperTickets));
    } catch {
      // ignore
    }
  }, [paperTickets]);

  // Evaluated Player Props (live Usage-Bump + What-If!)
  const evaluatedProps = useMemo(
    () => evaluatePlayerProps(MOCK_PLAYER_PROPS, playerStatusOverrides, whatIf),
    [playerStatusOverrides, whatIf]
  );

  // All Matches + Live Predictions (reactive to What-If + Injury Overrides!)
  const allMatchItems = useMemo(() => {
    const fbMatches = footballData?.matches ?? [];
    const nbaMatches = nbaData?.matches ?? [];
    const combined: Array<{ match: SportMatch; prediction: MatchPrediction }> = [];

    for (const m of fbMatches) {
      const inj = computeMatchInjuryImpact(m, MOCK_PLAYER_PROPS, playerStatusOverrides);
      combined.push({
        match: m,
        prediction: predictFootballMatch(m, whatIf, inj),
      });
    }
    for (const m of nbaMatches) {
      const inj = computeMatchInjuryImpact(m, MOCK_PLAYER_PROPS, playerStatusOverrides);
      combined.push({
        match: m,
        prediction: predictNbaMatch(m, whatIf, inj),
      });
    }

    return combined;
  }, [footballData, nbaData, playerStatusOverrides, whatIf]);

  const predictionsMap = useMemo(() => {
    const map = new Map<string, MatchPrediction>();
    for (const item of allMatchItems) {
      map.set(item.match.id, item.prediction);
    }
    return map;
  }, [allMatchItems]);

  const allMatchesOnly = useMemo(
    () => allMatchItems.map((i) => i.match),
    [allMatchItems]
  );

  // Auto-Kombis
  const autoCombos = useMemo(
    () => generateAutoCombos(allMatchItems, evaluatedProps),
    [allMatchItems, evaluatedProps]
  );

  // Count global Value Alerts (> minEvPct)
  const alertMatchCount = useMemo(() => {
    let count = 0;
    for (const { match, prediction } of allMatchItems) {
      const homeEv = (prediction.homeWinProb * match.marketOdds.home - 1) * 100;
      const awayEv = (prediction.awayWinProb * match.marketOdds.away - 1) * 100;
      if (Math.max(homeEv, awayEv) >= alertSettings.minEvPct) count++;
    }
    for (const p of evaluatedProps) {
      if (p.effectiveStatus !== 'out' && p.bestEvPct >= alertSettings.minEvPct) {
        count++;
      }
    }
    return count;
  }, [allMatchItems, evaluatedProps, alertSettings.minEvPct]);

  // Filtered Matches for Spiele Page
  const visibleMatchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMatchItems.filter(({ match, prediction }) => {
      if (activeSport !== 'all' && match.sport !== activeSport) return false;

      if (
        match.sport === 'football' &&
        selectedLeague !== 'ALL' &&
        match.league !== selectedLeague
      ) {
        return false;
      }

      const iso = match.sport === 'football' ? match.kickoffIso : match.tipoffIso;
      if (!matchesTimeframe(iso, timeframe)) return false;

      if (onlyFavorites) {
        const hasFav =
          favorites.includes(`team:${match.homeTeam.id}`) ||
          favorites.includes(`team:${match.awayTeam.id}`);
        if (!hasFav) return false;
      }

      if (onlyValueAlerts) {
        const homeEv = (prediction.homeWinProb * match.marketOdds.home - 1) * 100;
        const awayEv = (prediction.awayWinProb * match.marketOdds.away - 1) * 100;
        if (Math.max(homeEv, awayEv) < alertSettings.minEvPct) return false;
      }

      if (q) {
        const hay = `${match.homeTeam.name} ${match.homeTeam.shortName} ${match.awayTeam.name} ${match.awayTeam.shortName} ${match.league}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    allMatchItems,
    activeSport,
    selectedLeague,
    timeframe,
    onlyFavorites,
    onlyValueAlerts,
    favorites,
    alertSettings.minEvPct,
    searchQuery,
  ]);

  // Bankroll calculation for Header & Bet-Slip
  const availableBankrollUnits = useMemo(() => {
    let bankroll = 1000;
    for (const t of paperTickets) {
      if (t.status === 'open') {
        bankroll -= t.stakeUnits;
      } else if (t.status === 'won') {
        bankroll += t.potentialPayout - t.stakeUnits;
      } else if (t.status === 'lost') {
        bankroll -= t.stakeUnits;
      }
    }
    return bankroll;
  }, [paperTickets]);

  // Handlers
  const toggleFavorite = useCallback((entityId: string) => {
    setFavorites((prev) =>
      prev.includes(entityId)
        ? prev.filter((x) => x !== entityId)
        : [...prev, entityId]
    );
  }, []);

  const slipLegIds = useMemo(() => slipLegs.map((l) => l.id), [slipLegs]);

  const toggleSlipLeg = useCallback((leg: BetSlipLeg) => {
    setSlipLegs((prev) => {
      const exists = prev.some((x) => x.id === leg.id);
      if (exists) return prev.filter((x) => x.id !== leg.id);
      return [...prev, leg];
    });
    setIsSlipOpen(true);
  }, []);

  const updateSlipLegOdds = useCallback((legId: string, newOdds: number) => {
    setSlipLegs((prev) =>
      prev.map((l) => (l.id === legId ? { ...l, bookieOdds: newOdds } : l))
    );
  }, []);

  const handleLogPaperTrade = useCallback(
    (params: {
      stakeUnits: number;
      combinedBookieOdds: number;
      combinedFairOdds: number;
      expectedValuePct: number;
    }) => {
      if (slipLegs.length === 0) return;
      const newTicket: PaperTradeTicket = {
        id: `pt-${Date.now()}`,
        createdAt: new Date().toISOString(),
        title:
          slipLegs.length === 1
            ? slipLegs[0].selectionLabel
            : `${slipLegs.length}er Analyse-Kombi`,
        legs: [...slipLegs],
        stakeUnits: params.stakeUnits,
        combinedBookieOdds: params.combinedBookieOdds,
        combinedFairOdds: params.combinedFairOdds,
        expectedValuePct: params.expectedValuePct,
        potentialPayout: Number(
          (params.stakeUnits * params.combinedBookieOdds).toFixed(2)
        ),
        status: 'open',
      };
      setPaperTickets((prev) => [...prev, newTicket]);
    },
    [slipLegs]
  );

  const handleSettleTicket = useCallback(
    (ticketId: string, status: 'won' | 'lost' | 'push') => {
      setPaperTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? { ...t, status, settledAt: new Date().toISOString() }
            : t
        )
      );
    },
    []
  );

  const handleDeleteTicket = useCallback((ticketId: string) => {
    setPaperTickets((prev) => prev.filter((t) => t.id !== ticketId));
  }, []);

  const handleSaveApiSettings = (next: ApiSettings) => {
    setApiSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAcceptDisclaimer = () => {
    setShowDisclaimer(false);
    try {
      localStorage.setItem(DISCLAIMER_STORAGE_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handlePlayerStatusChange = useCallback(
    (playerId: string, status: PlayerStatus) => {
      setPlayerStatusOverrides((prev) => ({ ...prev, [playerId]: status }));
    },
    []
  );

  // Active Match Detail item (when URL is /match/:id)
  const detailItem = useMemo(() => {
    if (route.page !== 'match-detail' || !route.matchId) return null;
    return allMatchItems.find((i) => i.match.id === route.matchId) ?? null;
  }, [route, allMatchItems]);

  const highConfCount = useMemo(
    () =>
      visibleMatchItems.filter((i) => i.prediction.confidence === 'Hoch').length,
    [visibleMatchItems]
  );

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Marquee Live-Ticker */}
      <LiveTicker items={allMatchItems} onSelectMatch={goToMatch} />

      {/* Fixed Navigation Header */}
      <Header
        activePage={route.page}
        onSelectPage={goToPage}
        activeSport={activeSport}
        onSelectSport={(sp) => {
          setActiveSport(sp);
          setSelectedLeague('ALL');
        }}
        footballCount={footballData?.matches.length ?? 0}
        nbaCount={nbaData?.matches.length ?? 0}
        alertMatchCount={alertMatchCount}
        minEvAlertThreshold={alertSettings.minEvPct}
        slipCount={slipLegs.length}
        isSlipOpen={isSlipOpen}
        onToggleSlip={() => setIsSlipOpen((v) => !v)}
        onOpenSearch={() => setIsSearchOpen(true)}
        isLoading={isLoading}
        onRefresh={() => void loadAllData(apiSettings, true)}
        onOpenDisclaimer={() => setShowDisclaimer(true)}
        bankrollUnits={availableBankrollUnits}
      />

      {/* Desktop Multi-Column Workspace + Collapsible Right Bet-Slip */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 sm:px-6">
        <main className="min-w-0 flex-1 space-y-6">
          <Suspense fallback={<PageSkeleton />}>
          {/* API Fallback Notice */}
          {(footballData?.notice || nbaData?.notice) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p>{footballData?.notice || nbaData?.notice}</p>
            </div>
          )}

          {/* PAGE 1: SPIELE DASHBOARD */}
          {route.page === 'matches' && (
            <>
              <StatsOverview
                activeSport={activeSport}
                totalVisibleMatches={visibleMatchItems.length}
                highConfidenceCount={highConfCount}
                valueAlertsDetected={alertMatchCount}
                minEvThreshold={alertSettings.minEvPct}
                modelLabel={
                  activeSport === 'football'
                    ? 'Poisson + Elo (3-Wege)'
                    : activeSport === 'nba'
                    ? 'ORtg/DRtg + Spread (2-Wege)'
                    : 'Hybrid Fußball & NBA Quant'
                }
              />

              <FilterBar
                activeSport={activeSport}
                selectedLeague={selectedLeague}
                onSelectLeague={setSelectedLeague}
                timeframe={timeframe}
                onSelectTimeframe={setTimeframe}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onlyFavorites={onlyFavorites}
                onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
                onlyValueAlerts={onlyValueAlerts}
                onToggleOnlyValueAlerts={() => setOnlyValueAlerts((v) => !v)}
                minEvThreshold={alertSettings.minEvPct}
              />

              {isLoading ? (
                <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-80 animate-pulse rounded-2xl border border-slate-800 bg-[#111520]"
                    />
                  ))}
                </div>
              ) : visibleMatchItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#111520]/80 px-6 py-16 text-center">
                  <SearchX className="h-10 w-10 text-slate-500" />
                  <h2 className="mt-3 text-base font-bold text-white">
                    Keine Spiele für diese Filterkombination
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLeague('ALL');
                      setTimeframe('all');
                      setSearchQuery('');
                      setOnlyFavorites(false);
                      setOnlyValueAlerts(false);
                    }}
                    className="mt-4 rounded-xl border border-slate-700 bg-[#0B0E16] px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white"
                  >
                    Alle Filter zurücksetzen
                  </button>
                </div>
              ) : (
                <section
                  className={`grid gap-4 md:grid-cols-2 ${
                    isSlipOpen ? '2xl:grid-cols-3' : 'xl:grid-cols-3'
                  }`}
                >
                  {visibleMatchItems.map(({ match, prediction }) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      prediction={prediction}
                      valueState={
                        valueInputs[match.id] ?? { outcome: 'home', oddsText: '' }
                      }
                      onChangeValueState={(next) =>
                        setValueInputs((prev) => ({ ...prev, [match.id]: next }))
                      }
                      onOpenDetail={() => goToMatch(match.id)}
                      slipLegIds={slipLegIds}
                      onToggleSlipLeg={toggleSlipLeg}
                      favorites={favorites}
                      onToggleFavorite={toggleFavorite}
                      minEvAlertThreshold={alertSettings.minEvPct}
                    />
                  ))}
                </section>
              )}
            </>
          )}

          {/* PAGE 2: DEDICATED MATCH DETAIL URL (/match/:id) */}
          {route.page === 'match-detail' &&
            (detailItem ? (
              <MatchDetailPage
                match={detailItem.match}
                prediction={detailItem.prediction}
                matchProps={evaluatedProps.filter(
                  (p) => p.matchId === detailItem.match.id
                )}
                whatIf={whatIf}
                onChangeWhatIf={setWhatIf}
                onResetWhatIf={() => setWhatIf(DEFAULT_WHAT_IF)}
                onChangePlayerStatus={handlePlayerStatusChange}
                slipLegIds={slipLegIds}
                onToggleSlipLeg={toggleSlipLeg}
                onBack={() => goToPage('matches')}
              />
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-[#111520] p-10 text-center">
                <p className="text-sm font-bold text-white">
                  Spiel wird geladen oder nicht gefunden.
                </p>
                <button
                  type="button"
                  onClick={() => goToPage('matches')}
                  className="mt-3 rounded-xl bg-[#00FF87] px-4 py-2 text-xs font-extrabold text-[#090B10]"
                >
                  Zurück zu allen Spielen
                </button>
              </div>
            ))}

          {/* PAGE 3: TOP PICKS & AUTO-KOMBI */}
          {route.page === 'top-picks' && (
            <TopPicksPage
              activeSport={activeSport}
              items={allMatchItems}
              evaluatedProps={evaluatedProps}
              autoCombos={autoCombos}
              slipLegIds={slipLegIds}
              onToggleSlipLeg={toggleSlipLeg}
              onLoadPreset={(legs) => {
                setSlipLegs(legs);
                setIsSlipOpen(true);
              }}
              onOpenMatch={goToMatch}
              minEvThreshold={alertSettings.minEvPct}
            />
          )}

          {/* PAGE 4: PLAYER PROPS & L10 CHARTS */}
          {route.page === 'props' && (
            <PlayerPropsPage
              activeSport={activeSport}
              evaluatedProps={evaluatedProps}
              onChangePlayerStatus={handlePlayerStatusChange}
              slipLegIds={slipLegIds}
              onToggleSlipLeg={toggleSlipLeg}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              minEvThreshold={alertSettings.minEvPct}
              onOpenMatch={goToMatch}
            />
          )}

          {/* PAGE 5: TRENDS, STREAKS & H2H */}
          {route.page === 'trends' && (
            <TrendsPage
              activeSport={activeSport}
              allMatches={allMatchesOnly}
              evaluatedProps={evaluatedProps}
              onOpenMatch={goToMatch}
            />
          )}

          {/* PAGE 6: WHAT-IF & MONTE CARLO SIMULATOR */}
          {route.page === 'simulator' && (
            <SimulatorPage
              allMatches={allMatchesOnly}
              livePredictions={predictionsMap}
              evaluatedProps={evaluatedProps}
              whatIf={whatIf}
              onChangeWhatIf={setWhatIf}
              onResetWhatIf={() => setWhatIf(DEFAULT_WHAT_IF)}
              onChangePlayerStatus={handlePlayerStatusChange}
              onResetPlayerStatuses={() => setPlayerStatusOverrides({})}
            />
          )}

          {/* PAGE 7: VIRTUAL PAPER-TRADING */}
          {route.page === 'paper-trading' && (
            <PaperTradingPage
              tickets={paperTickets}
              onSettleTicket={handleSettleTicket}
              onDeleteTicket={handleDeleteTicket}
              onResetBankroll={() => setPaperTickets(INITIAL_SAMPLE_PAPER_TRADES)}
              onAutoSettle={() => void loadAllData(apiSettings, true)}
              lastAutoSettledCount={lastAutoSettledCount}
            />
          )}

          {/* PAGE 8: PRO CALCULATORS HUB */}
          {route.page === 'calculators' && <CalculatorsPage />}

          {/* PAGE 9: SETTINGS, ALERTS & API KEYS */}
          {route.page === 'settings' && (
            <SettingsPage
              apiSettings={apiSettings}
              onSaveApiSettings={handleSaveApiSettings}
              alertSettings={alertSettings}
              onChangeAlertSettings={setAlertSettings}
              favorites={favorites}
              onRemoveFavorite={toggleFavorite}
            />
          )}
          </Suspense>
        </main>

        {/* Compact Floating Bet-Slip Button when collapsed */}
        {!isSlipOpen && (
          <button
            type="button"
            onClick={() => setIsSlipOpen(true)}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-[#111520] px-4 py-3 text-xs font-bold text-white shadow-2xl transition hover:border-[#00FF87]/60 hover:bg-[#161c2b]"
          >
            <ReceiptText className="h-4 w-4 text-[#00FF87]" />
            <span>Wettschein</span>
            <span className="font-mono-num rounded-full bg-[#00FF87] px-2 py-0.5 text-[11px] font-extrabold text-slate-950">
              {slipLegs.length}
            </span>
          </button>
        )}

        {/* Collapsible Right Bet-Slip / Bet-Builder Sidebar */}
        <BetSlipSidebar
          isOpen={isSlipOpen}
          onClose={() => setIsSlipOpen(false)}
          legs={slipLegs}
          onRemoveLeg={(id) =>
            setSlipLegs((prev) => prev.filter((l) => l.id !== id))
          }
          onUpdateLegOdds={updateSlipLegOdds}
          onClearSlip={() => setSlipLegs([])}
          onLoadPreset={(legs) => setSlipLegs(legs)}
          autoCombos={autoCombos}
          defaultStakeUnits={alertSettings.defaultStakeUnits}
          bankrollUnits={availableBankrollUnits}
          onLogPaperTrade={handleLogPaperTrade}
        />
      </div>

      {/* Permanent Gambling Disclaimer Footer */}
      <Footer onOpenDisclaimer={() => setShowDisclaimer(true)} />

      {/* Global Strg+K Command Search */}
      <CommandSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        matches={allMatchesOnly}
        propsList={evaluatedProps}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
        onNavigateMatch={goToMatch}
        onNavigatePage={goToPage}
      />

      {/* First-Visit Mandatory Disclaimer Modal */}
      {showDisclaimer && <DisclaimerModal onAccept={handleAcceptDisclaimer} />}
    </div>
  );
}

export default App;
