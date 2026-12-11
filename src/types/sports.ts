export type SportType = 'football' | 'nba';

export type FootballLeague =
  | 'Bundesliga'
  | 'Premier League'
  | 'Champions League'
  | 'La Liga';

export type TimeframeFilter = 'all' | 'today' | 'tomorrow' | 'week';

export type FormResult = 'W' | 'D' | 'L';

export type AppPage =
  | 'matches'
  | 'match-detail'
  | 'top-picks'
  | 'props'
  | 'trends'
  | 'simulator'
  | 'paper-trading'
  | 'calculators'
  | 'settings';

export interface ContextBadge {
  label: string;
  tone: 'warning' | 'info' | 'danger' | 'accent';
  description: string;
}

export interface RefereeProfile {
  name: string;
  matchesOfficiated: number;
  avgCardsOrFouls: number;
  cardsOrFoulsLabel: string;
  penaltyOrFtaRate: string;
  homeBiasNote: string;
  strictness: 'Streng' | 'Ausgewogen' | 'Großzügig';
}

export interface LineMovementPoint {
  timeLabel: string;
  marketHomeOdds: number;
  fairHomeOdds: number;
  marketAwayOdds: number;
}

export interface SharpMoneySignal {
  side: 'home' | 'away' | 'over' | 'under';
  label: string;
  dropPct: number;
}

export interface H2HRecord {
  date: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  note?: string;
}

export interface MatchupWeakness {
  category: string;
  homeMetric: string;
  awayMetric: string;
  advantage: 'home' | 'away' | 'neutral';
  edgeSummary: string;
}

export interface MarketReferenceOdds {
  home: number;
  draw?: number;
  away: number;
  totalLine: number;
  overOdds: number;
  underOdds: number;
  spreadLine?: number; // Home spread e.g. -5.5
  spreadHomeOdds?: number;
  spreadAwayOdds?: number;
}

export interface FootballTeamStats {
  id: string;
  name: string;
  shortName: string;
  badgeColor: string;
  elo: number;
  form: FormResult[];
  goalsScoredPerGame: number;
  goalsConcededPerGame: number;
  homeStrength: number;
  awayStrength: number;
  goalDifference: number;
  leaguePosition?: number;
  over25RatePct?: number;
  streakLabel?: string;
}

export interface FootballMatch {
  id: string;
  sport: 'football';
  league: FootballLeague;
  matchday: string;
  kickoffIso: string;
  venue: string;
  homeTeam: FootballTeamStats;
  awayTeam: FootballTeamStats;
  isLiveApi?: boolean;
  liveStatus?: 'pre' | 'in' | 'post';
  liveStatusText?: string;
  liveHomeScore?: number;
  liveAwayScore?: number;
  marketOdds: MarketReferenceOdds;
  contextBadges: ContextBadge[];
  referee: RefereeProfile;
  lineMovement: LineMovementPoint[];
  sharpSignal?: SharpMoneySignal;
  h2h: H2HRecord[];
  tacticalWeaknesses: MatchupWeakness[];
}

export interface NbaTeamStats {
  id: string;
  name: string;
  shortName: string;
  conference: 'East' | 'West';
  badgeColor: string;
  offensiveRating: number;
  defensiveRating: number;
  pace: number;
  form: ('W' | 'L')[];
  homeWinPct: number;
  awayWinPct: number;
  record: string;
  restDays: number;
  overRatePct?: number;
  streakLabel?: string;
}

export interface NbaMatch {
  id: string;
  sport: 'nba';
  league: 'NBA';
  stage: string;
  tipoffIso: string;
  arena: string;
  homeTeam: NbaTeamStats;
  awayTeam: NbaTeamStats;
  isLiveApi?: boolean;
  liveStatus?: 'pre' | 'in' | 'post';
  liveStatusText?: string;
  liveHomeScore?: number;
  liveAwayScore?: number;
  marketOdds: MarketReferenceOdds;
  contextBadges: ContextBadge[];
  referee: RefereeProfile;
  lineMovement: LineMovementPoint[];
  sharpSignal?: SharpMoneySignal;
  h2h: H2HRecord[];
  dvpWeaknesses: MatchupWeakness[];
}

export type SportMatch = FootballMatch | NbaMatch;

export type PlayerStatus = 'fit' | 'questionable' | 'out';

export type PropCategory =
  | 'Punkte'
  | 'Rebounds'
  | 'Assists'
  | '3er'
  | 'Schüsse aufs Tor'
  | 'Tore + Vorlagen';

export interface PlayerPropItem {
  id: string;
  matchId: string;
  sport: SportType;
  teamId: string;
  teamName: string;
  teamShort: string;
  opponentShort: string;
  playerName: string;
  position: string;
  isStar: boolean;
  defaultStatus: PlayerStatus;
  usageShare: number; // 0..0.42 share of team offense
  impactRating: number; // Team rating drop (Elo pts for FB or NetRtg pts for NBA) when OUT
  propCategory: PropCategory;
  line: number;
  baseProjection: number;
  bookieOverOdds: number;
  bookieUnderOdds: number;
  last10: number[];
  seasonAvg: number;
  dvpRank: number; // 1 = toughest defense, 30 (or 20) = weakest defense (favorable)
  dvpMaxRank: number;
  dvpLabel: string;
  injuryNote?: string;
}

export interface EvaluatedPlayerProp extends PlayerPropItem {
  effectiveStatus: PlayerStatus;
  adjustedProjection: number;
  usageBumpPct: number;
  overProb: number;
  underProb: number;
  fairOverOdds: number;
  fairUnderOdds: number;
  overEvPct: number;
  underEvPct: number;
  recommendedSide: 'over' | 'under';
  bestEvPct: number;
  hitRateL10: number; // 0..10 count over line
}

export interface WhatIfParams {
  paceMultiplier: number; // 0.85 .. 1.15
  homeAdvantageMultiplier: number; // 0 .. 2.0
  weather: 'normal' | 'rain' | 'wind';
  formWeight: number; // 0 .. 2.0
}

export const DEFAULT_WHAT_IF: WhatIfParams = {
  paceMultiplier: 1.0,
  homeAdvantageMultiplier: 1.0,
  weather: 'normal',
  formWeight: 1.0,
};

export interface ScorelineProbability {
  home: number;
  away: number;
  probability: number;
}

export interface FootballPrediction {
  sport: 'football';
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  expectedHomeGoals: number;
  expectedAwayGoals: number;
  predictedScore: {
    home: number;
    away: number;
  };
  fairOdds: {
    home: number;
    draw: number;
    away: number;
  };
  topScorelines: ScorelineProbability[];
  factors: {
    eloDiff: number;
    homeAdvantageGoals: number;
    homeFormScore: number;
    awayFormScore: number;
    over25Prob: number;
    bttsProb: number;
    injuryHomeDeltaGoals: number;
    injuryAwayDeltaGoals: number;
  };
  confidence: 'Hoch' | 'Mittel' | 'Ausgeglichen';
}

export interface NbaPrediction {
  sport: 'nba';
  homeWinProb: number;
  awayWinProb: number;
  predictedSpread: number;
  predictedTotal: number;
  predictedScore: {
    home: number;
    away: number;
  };
  fairOdds: {
    home: number;
    away: number;
  };
  factors: {
    homeNetRating: number;
    awayNetRating: number;
    expectedPace: number;
    homeCourtBoost: number;
    homeFormScore: number;
    awayFormScore: number;
    restAdjustment: number;
    injuryHomeDeltaPts: number;
    injuryAwayDeltaPts: number;
  };
  confidence: 'Hoch' | 'Mittel' | 'Ausgeglichen';
}

export type MatchPrediction = FootballPrediction | NbaPrediction;

export interface MonteCarloResult {
  iterations: number;
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  upsetRiskPct: number;
  underdogName: string;
  avgHomeScore: number;
  avgAwayScore: number;
  overLine: number;
  overHitPct: number;
  topOutcomes: Array<{ label: string; pct: number }>;
  distribution: Array<{ bucket: string; pct: number; isOverLine?: boolean }>;
}

export type OutcomeKey = 'home' | 'draw' | 'away';

export interface ValueBetResult {
  bookmakerOdds: number;
  fairOdds: number;
  modelProbability: number;
  impliedProbability: number;
  expectedValuePct: number;
  edgePct: number;
  isValueBet: boolean;
  kellyFractionPct: number;
}

export type MarketCategory =
  | '1X2 / Moneyline'
  | 'Spread / Handicap'
  | 'Über / Unter'
  | 'Player Prop';

export interface BetSlipLeg {
  id: string;
  matchId: string;
  sport: SportType;
  matchTitle: string;
  selectionLabel: string;
  marketType: MarketCategory;
  side: 'home' | 'draw' | 'away' | 'over' | 'under';
  teamId?: string;
  playerId?: string;
  bookieOdds: number;
  fairOdds: number;
  modelProb: number;
}

export interface CorrelationPair {
  legAId: string;
  legBId: string;
  legALabel: string;
  legBLabel: string;
  coefficient: number; // -0.85 .. +0.75
  type: 'synergy' | 'conflict' | 'neutral';
  explanation: string;
}

export interface PaperTradeTicket {
  id: string;
  createdAt: string;
  title: string;
  legs: BetSlipLeg[];
  stakeUnits: number;
  combinedBookieOdds: number;
  combinedFairOdds: number;
  expectedValuePct: number;
  potentialPayout: number;
  status: 'open' | 'won' | 'lost' | 'push';
  settledAt?: string;
}

export interface AlertSettings {
  minEvPct: number;
  highlightFavoritesOnly: boolean;
  showSharpAlerts: boolean;
  defaultStakeUnits: number;
}

export interface ApiSettings {
  footballProvider: 'football-data' | 'api-football';
  footballApiKey: string;
  nbaProvider: 'balldontlie' | 'api-sports';
  nbaApiKey: string;
  useLiveApis: boolean;
}

export interface FetchMatchesResult<T> {
  matches: T[];
  source: 'live' | 'mock';
  providerLabel: string;
  notice?: string;
  fetchedAt: string;
}

export interface TickerEvent {
  id: string;
  sport: SportType;
  category: 'LIVE' | 'ODDS DROP' | 'INJURY' | 'SHARP';
  text: string;
  highlight: string;
  matchId?: string;
}
