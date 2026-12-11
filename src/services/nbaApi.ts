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

function resolveNbaTeamStats(fullName: string, abbreviation?: string): NbaTeamStats {
  const abbrLower = abbreviation?.toLowerCase();
  const nameLower = fullName.toLowerCase();

  const known = Object.values(NBA_TEAM_PROFILES).find(
    (p) =>
      (abbrLower && p.shortName.toLowerCase() === abbrLower) ||
      p.name.toLowerCase() === nameLower ||
      nameLower.includes(p.name.toLowerCase().split(' ').slice(-1)[0])
  );
  if (known) {
    return { ...known, name: fullName };
  }

  let hash = 0;
  for (let i = 0; i < fullName.length; i++) {
    hash = (hash * 31 + fullName.charCodeAt(i)) % 10000;
  }

  const offensiveRating = Number((110.5 + ((hash % 110) / 10)).toFixed(1));
  const defensiveRating = Number((110.0 + (((hash >> 3) % 105) / 10)).toFixed(1));
  const pace = Number((97.2 + ((hash % 42) / 10)).toFixed(1));
  const form: ('W' | 'L')[] = Array.from({ length: 5 }, (_, idx) =>
    (hash + idx * 5) % 2 === 0 ? 'W' : 'L'
  );
  const wins = 10 + (hash % 13);
  const losses = 26 - wins;

  return {
    id: (abbreviation || fullName).toLowerCase().replace(/[^a-z0-9]/g, '-'),
    name: fullName,
    shortName: (abbreviation || fullName.slice(0, 3)).toUpperCase().slice(0, 3),
    conference: hash % 2 === 0 ? 'East' : 'West',
    badgeColor: '#F97316',
    offensiveRating,
    defensiveRating,
    pace,
    form,
    homeWinPct: Number((0.45 + (hash % 35) / 100).toFixed(2)),
    awayWinPct: Number((0.35 + ((hash >> 2) % 32) / 100).toFixed(2)),
    record: `${wins}-${losses}`,
    restDays: 1,
    overRatePct: 52 + (hash % 14),
  };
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

  return (json.data ?? []).slice(0, 12).map((g) => {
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

  return (json.response ?? []).slice(0, 12).map((g) => {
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
      ...createDefaultNbaExtras(homeTeam, awayTeam),
    };
  });
}

export async function fetchNbaMatches(
  settings: ApiSettings
): Promise<FetchMatchesResult<NbaMatch>> {
  const nowIso = new Date().toISOString();

  if (!settings.useLiveApis || !settings.nbaApiKey.trim()) {
    return {
      matches: getMockNbaMatches(),
      source: 'mock',
      providerLabel: 'Pro Demo-Feed (NBA)',
      fetchedAt: nowIso,
    };
  }

  try {
    const liveMatches =
      settings.nbaProvider === 'balldontlie'
        ? await fetchFromBallDontLie(settings.nbaApiKey.trim())
        : await fetchFromApiSportsNba(settings.nbaApiKey.trim());

    if (liveMatches.length === 0) {
      return {
        matches: getMockNbaMatches(),
        source: 'mock',
        providerLabel: 'Fallback (Keine anstehenden NBA-Spiele)',
        notice:
          'Die NBA-API hat aktuell keine anstehenden Spiele geliefert. Demo-Daten werden angezeigt.',
        fetchedAt: nowIso,
      };
    }

    return {
      matches: liveMatches,
      source: 'live',
      providerLabel:
        settings.nbaProvider === 'balldontlie'
          ? 'balldontlie.io (Live)'
          : 'API-Sports NBA (Live)',
      fetchedAt: nowIso,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unbekannter Fehler';
    return {
      matches: getMockNbaMatches(),
      source: 'mock',
      providerLabel: 'Fallback-Modus (Demo)',
      notice: `NBA Live-Abruf fehlgeschlagen (${message}). Demo-Daten wurden geladen.`,
      fetchedAt: nowIso,
    };
  }
}
