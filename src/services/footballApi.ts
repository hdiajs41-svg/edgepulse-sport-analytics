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

const ESPN_FOOTBALL_LEAGUES: Array<{ slug: string; league: FootballLeague }> = [
  { slug: 'ger.1', league: 'Bundesliga' },
  { slug: 'eng.1', league: 'Premier League' },
  { slug: 'uefa.champions', league: 'Champions League' },
  { slug: 'esp.1', league: 'La Liga' },
];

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

function parseEspnForm(raw?: string): FormResult[] | undefined {
  if (!raw) return undefined;
  const parsed: FormResult[] = [];
  for (const ch of raw.toUpperCase()) {
    if (ch === 'W' || ch === 'D' || ch === 'L') {
      parsed.push(ch);
    }
  }
  return parsed.length >= 3 ? parsed.slice(-5) : undefined;
}

function parseSoccerRecord(summary?: string): { wins: number; draws: number; losses: number } | null {
  if (!summary) return null;
  const parts = summary.split('-').map((p) => parseInt(p.trim(), 10));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return { wins: parts[0], draws: parts[1], losses: parts[2] };
  }
  return null;
}

function resolveFootballTeamStats(
  name: string,
  shortName?: string,
  options?: {
    color?: string;
    formStr?: string;
    recordSummary?: string;
  }
): FootballTeamStats {
  const lower = name.toLowerCase();
  const known = Object.values(FOOTBALL_TEAM_PROFILES).find(
    (p) =>
      lower.includes(p.name.toLowerCase()) ||
      p.name.toLowerCase().includes(lower) ||
      (shortName && p.shortName.toLowerCase() === shortName.toLowerCase())
  );

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 10000;
  }

  const parsedForm = parseEspnForm(options?.formStr);
  const rec = parseSoccerRecord(options?.recordSummary);

  // Calibrate strength from real ESPN season record if available
  const played = rec ? rec.wins + rec.draws + rec.losses : 0;
  const ppg = played > 0 && rec ? (rec.wins * 3 + rec.draws) / played : null;

  const badgeColor =
    options?.color && /^[0-9a-fA-F]{6}$/.test(options.color)
      ? `#${options.color}`
      : known?.badgeColor ??
        ['#3B82F6', '#0EA5E9', '#6366F1', '#14B8A6', '#F59E0B', '#EC4899'][hash % 6];

  if (known) {
    const calibratedElo =
      ppg !== null ? Math.round(known.elo * 0.55 + (1520 + ppg * 175) * 0.45) : known.elo;
    return {
      ...known,
      name,
      shortName: (shortName || known.shortName).toUpperCase().slice(0, 4),
      badgeColor,
      elo: calibratedElo,
      form: parsedForm ?? known.form,
      streakLabel: options?.recordSummary ? `Bilanz ${options.recordSummary}` : known.streakLabel,
    };
  }

  const elo =
    ppg !== null ? Math.round(1510 + ppg * 185) : 1650 + (hash % 210);
  const goalsScoredPerGame =
    ppg !== null
      ? Number(Math.max(0.75, Math.min(2.85, 0.85 + ppg * 0.62)).toFixed(2))
      : Number((1.15 + (hash % 95) / 100).toFixed(2));
  const goalsConcededPerGame =
    ppg !== null
      ? Number(Math.max(0.65, Math.min(2.4, 2.05 - ppg * 0.48)).toFixed(2))
      : Number((0.95 + ((hash >> 3) % 85) / 100).toFixed(2));

  const formPool: FormResult[] = ['W', 'D', 'L'];
  const fallbackForm: FormResult[] = Array.from({ length: 5 }, (_, idx) => {
    const val = (hash + idx * 7) % 10;
    if (val < 4) return formPool[0];
    if (val < 7) return formPool[1];
    return formPool[2];
  });

  return {
    id: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
    name,
    shortName: (shortName || name.slice(0, 3)).toUpperCase().slice(0, 4),
    badgeColor,
    elo,
    form: parsedForm ?? fallbackForm,
    goalsScoredPerGame,
    goalsConcededPerGame,
    homeStrength: Math.min(95, Math.max(55, Math.round(62 + (ppg ?? 1.4) * 12))),
    awayStrength: Math.min(92, Math.max(48, Math.round(52 + (ppg ?? 1.4) * 12))),
    goalDifference: Math.round((goalsScoredPerGame - goalsConcededPerGame) * Math.max(played, 12)),
    over25RatePct: Math.min(80, Math.max(40, Math.round(44 + (goalsScoredPerGame + goalsConcededPerGame) * 6))),
    streakLabel: options?.recordSummary ? `Bilanz ${options.recordSummary}` : undefined,
  };
}

interface EspnSoccerEvent {
  id: string;
  date: string;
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
      form?: string;
      records?: Array<{ summary?: string }>;
      team?: {
        displayName?: string;
        shortDisplayName?: string;
        abbreviation?: string;
        color?: string;
      };
    }>;
    odds?: Array<{
      overUnder?: number;
      homeTeamOdds?: { moneyLine?: number };
      awayTeamOdds?: { moneyLine?: number };
      drawOdds?: { moneyLine?: number };
    }>;
  }>;
}

async function fetchFromEspnFootball(): Promise<FootballMatch[]> {
  const now = new Date();
  // Fetch default scoreboard + today + next 3 days across all 4 leagues
  const dayOffsets = [0, 1, 2, 3];
  const dateParams = dayOffsets.map((d) => {
    const dt = new Date(now.getTime() + d * 24 * 60 * 60 * 1000);
    return formatEspnDate(dt);
  });

  const requests: Array<Promise<{ league: FootballLeague; events: EspnSoccerEvent[] }>> = [];

  for (const { slug, league } of ESPN_FOOTBALL_LEAGUES) {
    // Also fetch default scoreboard (for Champions League / current matchweek)
    requests.push(
      fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard`)
        .then((r) => (r.ok ? r.json() : { events: [] }))
        .then((json: { events?: EspnSoccerEvent[] }) => ({
          league,
          events: json.events ?? [],
        }))
        .catch(() => ({ league, events: [] }))
    );

    for (const dateStr of dateParams) {
      requests.push(
        fetch(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${dateStr}`
        )
          .then((r) => (r.ok ? r.json() : { events: [] }))
          .then((json: { events?: EspnSoccerEvent[] }) => ({
            league,
            events: json.events ?? [],
          }))
          .catch(() => ({ league, events: [] }))
      );
    }
  }

  const responses = await Promise.all(requests);
  const seen = new Set<string>();
  const matches: FootballMatch[] = [];

  for (const { league, events } of responses) {
    for (const ev of events) {
      if (!ev.id || seen.has(ev.id)) continue;
      const comp = ev.competitions?.[0];
      const homeComp = comp?.competitors?.find((c) => c.homeAway === 'home');
      const awayComp = comp?.competitors?.find((c) => c.homeAway === 'away');
      if (!homeComp?.team?.displayName || !awayComp?.team?.displayName) continue;

      seen.add(ev.id);

      const state = ev.status?.type?.state ?? 'pre';
      // Skip finished games older than 24h so schedule stays fresh & relevant
      const kickoffMs = new Date(ev.date).getTime();
      if (state === 'post' && now.getTime() - kickoffMs > 24 * 60 * 60 * 1000) {
        continue;
      }

      const homeTeam = resolveFootballTeamStats(
        homeComp.team.displayName,
        homeComp.team.abbreviation,
        {
          color: homeComp.team.color,
          formStr: homeComp.form,
          recordSummary: homeComp.records?.[0]?.summary,
        }
      );

      const awayTeam = resolveFootballTeamStats(
        awayComp.team.displayName,
        awayComp.team.abbreviation,
        {
          color: awayComp.team.color,
          formStr: awayComp.form,
          recordSummary: awayComp.records?.[0]?.summary,
        }
      );

      const extras = createDefaultFootballExtras(homeTeam, awayTeam);

      // Apply real ESPN market odds if available
      const rawOdds = comp?.odds?.[0];
      if (rawOdds) {
        const homeDec = americanToDecimal(rawOdds.homeTeamOdds?.moneyLine);
        const awayDec = americanToDecimal(rawOdds.awayTeamOdds?.moneyLine);
        const drawDec = americanToDecimal(rawOdds.drawOdds?.moneyLine);
        if (homeDec) extras.marketOdds.home = homeDec;
        if (awayDec) extras.marketOdds.away = awayDec;
        if (drawDec) extras.marketOdds.draw = drawDec;
        if (typeof rawOdds.overUnder === 'number' && rawOdds.overUnder > 0) {
          extras.marketOdds.totalLine = rawOdds.overUnder;
        }
      }

      const venueName = comp?.venue?.fullName;
      const venueCity = comp?.venue?.address?.city;
      const venue = venueName
        ? `${venueName}${venueCity ? `, ${venueCity}` : ''}`
        : `${league} Stadion`;

      const parsedHomeScore =
        homeComp.score !== undefined ? parseInt(homeComp.score, 10) : undefined;
      const parsedAwayScore =
        awayComp.score !== undefined ? parseInt(awayComp.score, 10) : undefined;

      matches.push({
        id: `espn-fb-${ev.id}`,
        sport: 'football',
        league,
        matchday:
          state === 'in'
            ? `LIVE · ${ev.status?.type?.shortDetail ?? 'Läuft'}`
            : state === 'post'
            ? `Beendet · ${ev.status?.type?.shortDetail ?? 'FT'}`
            : `${league} Spieltag`,
        kickoffIso: ev.date,
        venue,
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

  // Sort: live first, then upcoming chronologically, then recently finished
  const order = { in: 0, pre: 1, post: 2 };
  matches.sort((a, b) => {
    const sa = order[a.liveStatus ?? 'pre'];
    const sb = order[b.liveStatus ?? 'pre'];
    if (sa !== sb) return sa - sb;
    return new Date(a.kickoffIso).getTime() - new Date(b.kickoffIso).getTime();
  });

  return matches.slice(0, 28);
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

  return data.matches.slice(0, 20).map((m) => {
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
      liveStatus: 'pre',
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
        liveStatus: 'pre',
        ...createDefaultFootballExtras(homeTeam, awayTeam),
      });
    }
  }

  return results.slice(0, 20);
}

export async function fetchFootballMatches(
  settings: ApiSettings
): Promise<FetchMatchesResult<FootballMatch>> {
  const nowIso = new Date().toISOString();

  // 1. If user explicitly configured a custom API key, try that first
  if (settings.useLiveApis && settings.footballApiKey.trim()) {
    try {
      const customMatches =
        settings.footballProvider === 'football-data'
          ? await fetchFromFootballDataOrg(settings.footballApiKey.trim())
          : await fetchFromApiFootball(settings.footballApiKey.trim());

      if (customMatches.length > 0) {
        return {
          matches: customMatches,
          source: 'live',
          providerLabel:
            settings.footballProvider === 'football-data'
              ? 'Football-Data.org (Live)'
              : 'API-Football (Live)',
          fetchedAt: nowIso,
        };
      }
    } catch {
      // Fall through to free ESPN live feed
    }
  }

  // 2. Default: Free public ESPN Live Feed (real matches, zero API-key needed!)
  try {
    const espnMatches = await fetchFromEspnFootball();
    if (espnMatches.length > 0) {
      return {
        matches: espnMatches,
        source: 'live',
        providerLabel: 'ESPN Live-Feed (Echte Spiele)',
        fetchedAt: nowIso,
      };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Netzwerkfehler';
    return {
      matches: getMockFootballMatches(),
      source: 'mock',
      providerLabel: 'Offline-Fallback (Demo)',
      notice: `Live-Spiele konnten nicht geladen werden (${message}). Demo-Daten werden angezeigt.`,
      fetchedAt: nowIso,
    };
  }

  return {
    matches: getMockFootballMatches(),
    source: 'mock',
    providerLabel: 'Offline-Fallback (Demo)',
    notice: 'Aktuell keine anstehenden Spiele im Live-Feed gefunden. Demo-Daten werden angezeigt.',
    fetchedAt: nowIso,
  };
}
