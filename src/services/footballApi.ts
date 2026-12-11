import {
  ApiSettings,
  FetchMatchesResult,
  FootballLeague,
  FootballMatch,
  FootballTeamStats,
  FormResult,
} from '../types/sports';
import {
  createDefaultFootballExtras,
  FOOTBALL_TEAM_PROFILES,
  getMockFootballMatches,
} from '../data/footballMock';

const FOOTBALL_DATA_COMPETITIONS: Record<string, FootballLeague> = {
  BL1: 'Bundesliga',
  PL: 'Premier League',
  CL: 'Champions League',
  PD: 'La Liga',
};

const API_FOOTBALL_LEAGUE_IDS: Record<number, FootballLeague> = {
  78: 'Bundesliga',
  39: 'Premier League',
  2: 'Champions League',
  140: 'La Liga',
};

function resolveFootballTeamStats(name: string, shortName?: string): FootballTeamStats {
  const lower = name.toLowerCase();
  const known = Object.values(FOOTBALL_TEAM_PROFILES).find(
    (p) =>
      lower.includes(p.name.toLowerCase().split(' ')[0]) ||
      p.name.toLowerCase().includes(lower) ||
      (shortName && p.shortName.toLowerCase() === shortName.toLowerCase())
  );
  if (known) {
    return { ...known, name };
  }

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 10000;
  }
  const elo = 1660 + (hash % 210);
  const goalsScoredPerGame = Number((1.15 + ((hash % 95) / 100)).toFixed(2));
  const goalsConcededPerGame = Number((0.95 + (((hash >> 3) % 85) / 100)).toFixed(2));
  const formPool: FormResult[] = ['W', 'D', 'L'];
  const form: FormResult[] = Array.from({ length: 5 }, (_, idx) => {
    const val = (hash + idx * 7) % 10;
    if (val < 4) return formPool[0];
    if (val < 7) return formPool[1];
    return formPool[2];
  });

  const palette = ['#3B82F6', '#0EA5E9', '#6366F1', '#14B8A6', '#F59E0B', '#EC4899'];

  return {
    id: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
    name,
    shortName: (shortName || name.slice(0, 3)).toUpperCase().slice(0, 3),
    badgeColor: palette[hash % palette.length],
    elo,
    form,
    goalsScoredPerGame,
    goalsConcededPerGame,
    homeStrength: 68 + (hash % 22),
    awayStrength: 58 + ((hash >> 2) % 22),
    goalDifference: Math.round((goalsScoredPerGame - goalsConcededPerGame) * 14),
    over25RatePct: 54 + (hash % 24),
  };
}

async function fetchFromFootballDataOrg(apiKey: string): Promise<FootballMatch[]> {
  const today = new Date();
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dateFrom = today.toISOString().slice(0, 10);
  const dateTo = nextWeek.toISOString().slice(0, 10);

  const url = `https://api.football-data.org/v4/matches?competitions=BL1,PL,CL,PD&dateFrom=${dateFrom}&dateTo=${dateTo}`;
  const response = await fetch(url, {
    headers: { 'X-Auth-Token': apiKey },
  });

  if (!response.ok) {
    throw new Error(`Football-Data.org HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    matches?: Array<{
      id: number;
      utcDate: string;
      matchday?: number;
      competition?: { code?: string };
      venue?: string;
      homeTeam: { name: string; tla?: string };
      awayTeam: { name: string; tla?: string };
    }>;
  };

  if (!data.matches || data.matches.length === 0) {
    return [];
  }

  return data.matches.slice(0, 16).map((m) => {
    const code = m.competition?.code ?? 'BL1';
    const league: FootballLeague = FOOTBALL_DATA_COMPETITIONS[code] ?? 'Bundesliga';
    const homeTeam = resolveFootballTeamStats(m.homeTeam.name, m.homeTeam.tla);
    const awayTeam = resolveFootballTeamStats(m.awayTeam.name, m.awayTeam.tla);
    return {
      id: `fd-${m.id}`,
      sport: 'football',
      league,
      matchday: m.matchday ? `${m.matchday}. Spieltag` : 'Aktueller Spieltag',
      kickoffIso: m.utcDate,
      venue: m.venue || 'Stadion (Live-Daten)',
      homeTeam,
      awayTeam,
      isLiveApi: true,
      ...createDefaultFootballExtras(homeTeam, awayTeam),
    };
  });
}

async function fetchFromApiFootball(apiKey: string): Promise<FootballMatch[]> {
  const today = new Date();
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dateFrom = today.toISOString().slice(0, 10);
  const dateTo = nextWeek.toISOString().slice(0, 10);
  const season = today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1;

  const leagueIds = [78, 39, 2, 140];
  const results: FootballMatch[] = [];

  for (const leagueId of leagueIds) {
    const url = `https://v3.football.api-sports.io/fixtures?league=${leagueId}&season=${season}&from=${dateFrom}&to=${dateTo}`;
    const response = await fetch(url, {
      headers: { 'x-apisports-key': apiKey },
    });
    if (!response.ok) {
      throw new Error(`API-Football HTTP ${response.status}`);
    }
    const json = (await response.json()) as {
      response?: Array<{
        fixture: { id: number; date: string; venue?: { name?: string; city?: string } };
        league: { id: number; round?: string };
        teams: { home: { name: string }; away: { name: string } };
      }>;
    };

    for (const item of json.response ?? []) {
      const homeTeam = resolveFootballTeamStats(item.teams.home.name);
      const awayTeam = resolveFootballTeamStats(item.teams.away.name);
      results.push({
        id: `apifb-${item.fixture.id}`,
        sport: 'football',
        league: API_FOOTBALL_LEAGUE_IDS[item.league.id] ?? 'Bundesliga',
        matchday: item.league.round || 'Aktuelle Runde',
        kickoffIso: item.fixture.date,
        venue: item.fixture.venue?.name
          ? `${item.fixture.venue.name}${item.fixture.venue.city ? `, ${item.fixture.venue.city}` : ''}`
          : 'Stadion (Live-Daten)',
        homeTeam,
        awayTeam,
        isLiveApi: true,
        ...createDefaultFootballExtras(homeTeam, awayTeam),
      });
    }
  }

  return results.slice(0, 16);
}

export async function fetchFootballMatches(
  settings: ApiSettings
): Promise<FetchMatchesResult<FootballMatch>> {
  const nowIso = new Date().toISOString();

  if (!settings.useLiveApis || !settings.footballApiKey.trim()) {
    return {
      matches: getMockFootballMatches(),
      source: 'mock',
      providerLabel: 'Pro Demo-Feed (Fußball)',
      fetchedAt: nowIso,
    };
  }

  try {
    const liveMatches =
      settings.footballProvider === 'football-data'
        ? await fetchFromFootballDataOrg(settings.footballApiKey.trim())
        : await fetchFromApiFootball(settings.footballApiKey.trim());

    if (liveMatches.length === 0) {
      return {
        matches: getMockFootballMatches(),
        source: 'mock',
        providerLabel: 'Fallback (Keine anstehenden API-Spiele)',
        notice:
          'Die Live-API hat im aktuellen 7-Tage-Fenster keine Spiele geliefert. Pro Demo-Daten werden angezeigt.',
        fetchedAt: nowIso,
      };
    }

    return {
      matches: liveMatches,
      source: 'live',
      providerLabel:
        settings.footballProvider === 'football-data'
          ? 'Football-Data.org (Live)'
          : 'API-Football (Live)',
      fetchedAt: nowIso,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unbekannter Fehler';
    return {
      matches: getMockFootballMatches(),
      source: 'mock',
      providerLabel: 'Fallback-Modus (Demo)',
      notice: `Live-Abruf fehlgeschlagen (${message} – häufig CORS oder ungültiger Key). Demo-Daten geladen.`,
      fetchedAt: nowIso,
    };
  }
}
