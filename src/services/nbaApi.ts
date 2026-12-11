import {
  ApiSettings,
  FetchMatchesResult,
  NbaMatch,
  NbaTeamStats,
} from '../types/sports';
import {
  createDefaultNbaExtras,
  getMockNbaMatches,
  NBA_TEAM_PROFILES,
} from '../data/nbaMock';
import { cachedFetchJson } from './apiCache';

function formatEspnDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function americanToDecimal(american?: number | string): number | undefined {
  if (american === undefined || american === null || american === '') return undefined;
  const num = typeof american === 'string' ? parseFloat(american) : american;
  if (!Number.isFinite(num) || num === 0) return undefined;
  const dec = num > 0 ? 1 + num / 100 : 1 + 100 / Math.abs(num);
  return Number(Math.max(1.05, Math.min(25, dec)).toFixed(2));
}

function parseWinLoss(summary?: string): { wins: number; losses: number } | null {
  if (!summary) return null;
  const parts = summary.split('-').map((p) => parseInt(p.trim(), 10));
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
    return { wins: parts[0], losses: parts[1] };
  }
  return null;
}

function resolveNbaTeamStats(
  fullName: string,
  abbreviation?: string,
  options?: {
    color?: string;
    totalRecord?: string;
    homeRecord?: string;
    awayRecord?: string;
  }
): NbaTeamStats {
  const abbrLower = abbreviation?.toLowerCase();
  const nameLower = fullName.toLowerCase();

  const known = Object.values(NBA_TEAM_PROFILES).find(
    (p) =>
      (abbrLower && p.shortName.toLowerCase() === abbrLower) ||
      p.name.toLowerCase() === nameLower ||
      nameLower.includes(p.name.toLowerCase().split(' ').slice(-1)[0])
  );

  let hash = 0;
  for (let i = 0; i < fullName.length; i++) {
    hash = (hash * 31 + fullName.charCodeAt(i)) % 10000;
  }

  const totalWL = parseWinLoss(options?.totalRecord);
  const homeWL = parseWinLoss(options?.homeRecord);
  const awayWL = parseWinLoss(options?.awayRecord);

  const winPct =
    totalWL && totalWL.wins + totalWL.losses > 0
      ? totalWL.wins / (totalWL.wins + totalWL.losses)
      : null;

  const homeWinPct =
    homeWL && homeWL.wins + homeWL.losses > 0
      ? Number((homeWL.wins / (homeWL.wins + homeWL.losses)).toFixed(2))
      : winPct !== null
      ? Number(Math.min(0.92, Math.max(0.15, winPct + 0.08)).toFixed(2))
      : known?.homeWinPct ?? Number((0.45 + (hash % 35) / 100).toFixed(2));

  const awayWinPct =
    awayWL && awayWL.wins + awayWL.losses > 0
      ? Number((awayWL.wins / (awayWL.wins + awayWL.losses)).toFixed(2))
      : winPct !== null
      ? Number(Math.min(0.88, Math.max(0.1, winPct - 0.08)).toFixed(2))
      : known?.awayWinPct ?? Number((0.35 + ((hash >> 2) % 32) / 100).toFixed(2));

  const badgeColor =
    options?.color && /^[0-9a-fA-F]{6}$/.test(options.color)
      ? `#${options.color}`
      : known?.badgeColor ?? '#F97316';

  if (known) {
    // Calibrate ORtg / DRtg gently with real live season win%
    const netTarget = winPct !== null ? (winPct - 0.5) * 18 : null;
    const offensiveRating =
      netTarget !== null
        ? Number((known.offensiveRating * 0.6 + (114.5 + netTarget * 0.55) * 0.4).toFixed(1))
        : known.offensiveRating;
    const defensiveRating =
      netTarget !== null
        ? Number((known.defensiveRating * 0.6 + (114.5 - netTarget * 0.45) * 0.4).toFixed(1))
        : known.defensiveRating;

    return {
      ...known,
      name: fullName,
      shortName: (abbreviation || known.shortName).toUpperCase().slice(0, 4),
      badgeColor,
      offensiveRating,
      defensiveRating,
      homeWinPct,
      awayWinPct,
      record: options?.totalRecord || known.record,
    };
  }

  const netTarget = winPct !== null ? (winPct - 0.5) * 20 : ((hash % 120) - 60) / 10;
  const offensiveRating = Number((114.2 + netTarget * 0.55).toFixed(1));
  const defensiveRating = Number((114.2 - netTarget * 0.45).toFixed(1));
  const pace = Number((97.2 + (hash % 42) / 10).toFixed(1));
  const form: ('W' | 'L')[] = Array.from({ length: 5 }, (_, idx) => {
    if (winPct !== null) {
      return ((hash + idx * 17) % 100) / 100 < winPct ? 'W' : 'L';
    }
    return (hash + idx * 5) % 2 === 0 ? 'W' : 'L';
  });
  const wins = totalWL?.wins ?? 10 + (hash % 13);
  const losses = totalWL?.losses ?? 26 - wins;

  return {
    id: (abbreviation || fullName).toLowerCase().replace(/[^a-z0-9]/g, '-'),
    name: fullName,
    shortName: (abbreviation || fullName.slice(0, 3)).toUpperCase().slice(0, 4),
    conference: hash % 2 === 0 ? 'East' : 'West',
    badgeColor,
    offensiveRating,
    defensiveRating,
    pace,
    form,
    homeWinPct,
    awayWinPct,
    record: options?.totalRecord || `${wins}-${losses}`,
    restDays: 1,
    overRatePct: 50 + (hash % 16),
  };
}

interface EspnNbaEvent {
  id: string;
  date: string;
  season?: { type?: number };
  status?: {
    type?: {
      state?: 'pre' | 'in' | 'post';
      shortDetail?: string;
    };
  };
  competitions?: Array<{
    venue?: { fullName?: string; address?: { city?: string } };
    competitors?: Array<{
      homeAway?: 'home' | 'away';
      score?: string;
      records?: Array<{ type?: string; summary?: string }>;
      team?: {
        displayName?: string;
        abbreviation?: string;
        color?: string;
      };
    }>;
    odds?: Array<{
      spread?: number;
      overUnder?: number;
      homeTeamOdds?: { moneyLine?: number };
      awayTeamOdds?: { moneyLine?: number };
    }>;
  }>;
}

async function fetchFromEspnNba(forceRefresh = false): Promise<NbaMatch[]> {
  const now = new Date();
  const dayOffsets = [0, 1, 2];
  const urls = [
    'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
    ...dayOffsets.map((d) => {
      const dt = new Date(now.getTime() + d * 24 * 60 * 60 * 1000);
      return `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${formatEspnDate(dt)}`;
    }),
  ];

  const responses = await Promise.all(
    urls.map((u) =>
      cachedFetchJson<{ events?: EspnNbaEvent[] }>(u, { forceRefresh })
        .then((json) => json.events ?? [])
        .catch(() => [] as EspnNbaEvent[])
    )
  );

  const seen = new Set<string>();
  const matches: NbaMatch[] = [];

  for (const events of responses) {
    for (const ev of events) {
      if (!ev.id || seen.has(ev.id)) continue;
      const comp = ev.competitions?.[0];
      const homeComp = comp?.competitors?.find((c) => c.homeAway === 'home');
      const awayComp = comp?.competitors?.find((c) => c.homeAway === 'away');
      if (!homeComp?.team?.displayName || !awayComp?.team?.displayName) continue;

      seen.add(ev.id);

      const state = ev.status?.type?.state ?? 'pre';
      const tipoffMs = new Date(ev.date).getTime();
      if (state === 'post' && now.getTime() - tipoffMs > 24 * 60 * 60 * 1000) {
        continue;
      }

      const getRec = (
        recs: Array<{ type?: string; summary?: string }> | undefined,
        type: string
      ) => recs?.find((r) => r.type === type)?.summary;

      const homeTeam = resolveNbaTeamStats(
        homeComp.team.displayName,
        homeComp.team.abbreviation,
        {
          color: homeComp.team.color,
          totalRecord: getRec(homeComp.records, 'total') ?? homeComp.records?.[0]?.summary,
          homeRecord: getRec(homeComp.records, 'home'),
          awayRecord: getRec(homeComp.records, 'road'),
        }
      );

      const awayTeam = resolveNbaTeamStats(
        awayComp.team.displayName,
        awayComp.team.abbreviation,
        {
          color: awayComp.team.color,
          totalRecord: getRec(awayComp.records, 'total') ?? awayComp.records?.[0]?.summary,
          homeRecord: getRec(awayComp.records, 'home'),
          awayRecord: getRec(awayComp.records, 'road'),
        }
      );

      const extras = createDefaultNbaExtras(homeTeam, awayTeam);

      const rawOdds = comp?.odds?.[0];
      if (rawOdds) {
        const homeDec = americanToDecimal(rawOdds.homeTeamOdds?.moneyLine);
        const awayDec = americanToDecimal(rawOdds.awayTeamOdds?.moneyLine);
        if (homeDec) extras.marketOdds.home = homeDec;
        if (awayDec) extras.marketOdds.away = awayDec;
        if (typeof rawOdds.overUnder === 'number' && rawOdds.overUnder > 150) {
          extras.marketOdds.totalLine = rawOdds.overUnder;
        }
        if (typeof rawOdds.spread === 'number' && Number.isFinite(rawOdds.spread)) {
          extras.marketOdds.spreadLine = rawOdds.spread;
        }
      }

      const venueName = comp?.venue?.fullName;
      const venueCity = comp?.venue?.address?.city;
      const arena = venueName
        ? `${venueName}${venueCity ? `, ${venueCity}` : ''}`
        : 'NBA Arena';

      const parsedHomeScore =
        homeComp.score !== undefined ? parseInt(homeComp.score, 10) : undefined;
      const parsedAwayScore =
        awayComp.score !== undefined ? parseInt(awayComp.score, 10) : undefined;

      matches.push({
        id: `espn-nba-${ev.id}`,
        sport: 'nba',
        league: 'NBA',
        stage:
          state === 'in'
            ? `LIVE · ${ev.status?.type?.shortDetail ?? 'Läuft'}`
            : state === 'post'
            ? `Beendet · ${ev.status?.type?.shortDetail ?? 'Final'}`
            : ev.season?.type === 3
            ? 'NBA Playoffs'
            : 'Regular Season',
        tipoffIso: ev.date,
        arena,
        homeTeam,
        awayTeam,
        isLiveApi: true,
        liveStatus: state,
        liveStatusText: ev.status?.type?.shortDetail,
        liveHomeScore: Number.isFinite(parsedHomeScore) ? parsedHomeScore : undefined,
        liveAwayScore: Number.isFinite(parsedAwayScore) ? parsedAwayScore : undefined,
        ...extras,
      });
    }
  }

  const order = { in: 0, pre: 1, post: 2 };
  matches.sort((a, b) => {
    const sa = order[a.liveStatus ?? 'pre'];
    const sb = order[b.liveStatus ?? 'pre'];
    if (sa !== sb) return sa - sb;
    return new Date(a.tipoffIso).getTime() - new Date(b.tipoffIso).getTime();
  });

  return matches.slice(0, 24);
}

async function fetchFromBallDontLie(apiKey: string): Promise<NbaMatch[]> {
  const today = new Date();
  const nextWeek = new Date(today.getTime() + 6 * 24 * 60 * 60 * 1000);
  const startDate = today.toISOString().slice(0, 10);
  const endDate = nextWeek.toISOString().slice(0, 10);

  const url = `https://api.balldontlie.io/v1/games?start_date=${startDate}&end_date=${endDate}&per_page=15`;
  const response = await fetch(url, {
    headers: { Authorization: apiKey },
  });

  if (!response.ok) {
    throw new Error(`balldontlie.io HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    data?: Array<{
      id: number;
      date: string;
      datetime?: string;
      postseason?: boolean;
      home_team: { full_name: string; abbreviation: string };
      visitor_team: { full_name: string; abbreviation: string };
    }>;
  };

  return (json.data ?? []).slice(0, 16).map((g) => {
    const homeTeam = resolveNbaTeamStats(g.home_team.full_name, g.home_team.abbreviation);
    const awayTeam = resolveNbaTeamStats(
      g.visitor_team.full_name,
      g.visitor_team.abbreviation
    );
    return {
      id: `bdl-${g.id}`,
      sport: 'nba',
      league: 'NBA',
      stage: g.postseason ? 'NBA Playoffs' : 'Regular Season',
      tipoffIso: g.datetime || `${g.date}T01:00:00Z`,
      arena: 'NBA Arena (Live-Daten)',
      homeTeam,
      awayTeam,
      isLiveApi: true,
      liveStatus: 'pre',
      ...createDefaultNbaExtras(homeTeam, awayTeam),
    };
  });
}

async function fetchFromApiSportsNba(apiKey: string): Promise<NbaMatch[]> {
  const todayStr = new Date().toISOString().slice(0, 10);
  const url = `https://v2.nba.api-sports.io/games?date=${todayStr}`;
  const response = await fetch(url, {
    headers: { 'x-apisports-key': apiKey },
  });

  if (!response.ok) {
    throw new Error(`API-Sports NBA HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    response?: Array<{
      id: number;
      date: { start: string };
      arena?: { name?: string; city?: string };
      teams: {
        home: { name: string; code: string };
        visitors: { name: string; code: string };
      };
    }>;
  };

  return (json.response ?? []).slice(0, 16).map((g) => {
    const homeTeam = resolveNbaTeamStats(g.teams.home.name, g.teams.home.code);
    const awayTeam = resolveNbaTeamStats(g.teams.visitors.name, g.teams.visitors.code);
    return {
      id: `apisnba-${g.id}`,
      sport: 'nba',
      league: 'NBA',
      stage: 'Regular Season',
      tipoffIso: g.date.start,
      arena: g.arena?.name
        ? `${g.arena.name}${g.arena.city ? `, ${g.arena.city}` : ''}`
        : 'NBA Arena (Live-Daten)',
      homeTeam,
      awayTeam,
      isLiveApi: true,
      liveStatus: 'pre',
      ...createDefaultNbaExtras(homeTeam, awayTeam),
    };
  });
}

export async function fetchNbaMatches(
  settings: ApiSettings,
  forceRefresh = false
): Promise<FetchMatchesResult<NbaMatch>> {
  const nowIso = new Date().toISOString();

  // 1. If user explicitly configured a custom API key, try that first
  if (settings.useLiveApis && settings.nbaApiKey.trim()) {
    try {
      const customMatches =
        settings.nbaProvider === 'balldontlie'
          ? await fetchFromBallDontLie(settings.nbaApiKey.trim())
          : await fetchFromApiSportsNba(settings.nbaApiKey.trim());

      if (customMatches.length > 0) {
        return {
          matches: customMatches,
          source: 'live',
          providerLabel:
            settings.nbaProvider === 'balldontlie'
              ? 'balldontlie.io (Live)'
              : 'API-Sports NBA (Live)',
          fetchedAt: nowIso,
        };
      }
    } catch {
      // Fall through to free ESPN live feed
    }
  }

  // 2. Default: Free public ESPN NBA Live Feed (real games, zero API-key needed!)
  try {
    const espnMatches = await fetchFromEspnNba(forceRefresh);
    if (espnMatches.length > 0) {
      return {
        matches: espnMatches,
        source: 'live',
        providerLabel: 'ESPN NBA Live-Feed (Echte Spiele)',
        fetchedAt: nowIso,
      };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Netzwerkfehler';
    return {
      matches: getMockNbaMatches(),
      source: 'mock',
      providerLabel: 'Offline-Fallback (Demo)',
      notice: `NBA Live-Spiele konnten nicht geladen werden (${message}). Demo-Daten werden angezeigt.`,
      fetchedAt: nowIso,
    };
  }

  return {
    matches: getMockNbaMatches(),
    source: 'mock',
    providerLabel: 'Offline-Fallback (Demo)',
    notice: 'Aktuell keine NBA-Spiele im Live-Feed gefunden. Demo-Daten werden angezeigt.',
    fetchedAt: nowIso,
  };
}
