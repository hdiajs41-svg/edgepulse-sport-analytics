import { AppPage, BetSlipLeg } from '../types/sports';

export interface RouteState {
  page: AppPage;
  matchId?: string;
}

const PAGE_PATHS: Record<Exclude<AppPage, 'match-detail'>, string> = {
  matches: '/',
  'top-picks': '/top-picks',
  props: '/props',
  trends: '/trends',
  simulator: '/simulator',
  'paper-trading': '/paper-trading',
  calculators: '/calculators',
  settings: '/settings',
};

const BASE_PATH = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function stripBasePath(pathname: string): string {
  if (BASE_PATH && pathname.startsWith(BASE_PATH)) {
    const rest = pathname.slice(BASE_PATH.length);
    return rest || '/';
  }
  return pathname || '/';
}

function withBasePath(routePath: string): string {
  if (!BASE_PATH) return routePath;
  if (routePath === '/') return `${BASE_PATH}/`;
  return `${BASE_PATH}${routePath}`;
}

export function parseCurrentUrl(): RouteState {
  const raw = stripBasePath(window.location.pathname);
  const path = raw.replace(/\/+$/, '') || '/';

  if (path.startsWith('/match/')) {
    const matchId = decodeURIComponent(path.slice('/match/'.length));
    if (matchId) {
      return { page: 'match-detail', matchId };
    }
  }

  for (const [page, routePath] of Object.entries(PAGE_PATHS)) {
    if (routePath === path) {
      return { page: page as AppPage };
    }
  }

  return { page: 'matches' };
}

export function buildRouteUrl(route: RouteState): string {
  if (route.page === 'match-detail' && route.matchId) {
    return withBasePath(`/match/${encodeURIComponent(route.matchId)}`);
  }
  if (route.page === 'match-detail') {
    return withBasePath('/');
  }
  return withBasePath(PAGE_PATHS[route.page] ?? '/');
}

export function navigateToRoute(route: RouteState): void {
  const target = buildRouteUrl(route);
  if (window.location.pathname !== target) {
    window.history.pushState({}, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
}

export function getMatchShareUrl(matchId: string): string {
  return `${window.location.origin}${withBasePath(`/match/${encodeURIComponent(matchId)}`)}`;
}

/**
 * Encodes a Bet-Slip (legs) compactly into a shareable URL query parameter (?slip=...).
 */
export function encodeSlipShareUrl(legs: BetSlipLeg[]): string {
  const payload = JSON.stringify(
    legs.map((l) => ({
      i: l.id,
      m: l.matchId,
      s: l.sport,
      t: l.matchTitle,
      l: l.selectionLabel,
      k: l.marketType,
      d: l.side,
      b: l.bookieOdds,
      f: l.fairOdds,
      p: Number(l.modelProb.toFixed(4)),
      tm: l.teamId,
      pl: l.playerId,
    }))
  );
  const b64 = btoa(encodeURIComponent(payload));
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('slip', b64);
  return url.toString();
}

export function decodeSlipFromUrl(): BetSlipLeg[] | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('slip');
    if (!raw) return null;
    const json = decodeURIComponent(atob(raw));
    const arr = JSON.parse(json) as Array<{
      i: string;
      m: string;
      s: 'football' | 'nba';
      t: string;
      l: string;
      k: BetSlipLeg['marketType'];
      d: BetSlipLeg['side'];
      b: number;
      f: number;
      p: number;
      tm?: string;
      pl?: string;
    }>;
    if (!Array.isArray(arr) || arr.length === 0) return null;
    return arr.map((x) => ({
      id: x.i,
      matchId: x.m,
      sport: x.s,
      matchTitle: x.t,
      selectionLabel: x.l,
      marketType: x.k,
      side: x.d,
      bookieOdds: x.b,
      fairOdds: x.f,
      modelProb: x.p,
      teamId: x.tm,
      playerId: x.pl,
    }));
  } catch {
    return null;
  }
}
