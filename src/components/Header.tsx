import {
  Activity,
  Bell,
  Calculator,
  Flame,
  LayoutGrid,
  LineChart,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trophy,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { AppPage, SportType } from '../types/sports';

interface HeaderProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  activeSport: SportType | 'all';
  onSelectSport: (sport: SportType | 'all') => void;
  footballCount: number;
  nbaCount: number;
  alertMatchCount: number;
  minEvAlertThreshold: number;
  slipCount: number;
  isSlipOpen: boolean;
  onToggleSlip: () => void;
  onOpenSearch: () => void;
  isLoading: boolean;
  onRefresh: () => void;
  onOpenDisclaimer: () => void;
  bankrollUnits: number;
}

const NAV_ITEMS: Array<{
  id: Exclude<AppPage, 'match-detail'>;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'matches', label: 'Spiele', icon: LayoutGrid },
  { id: 'top-picks', label: 'Top Picks', icon: Sparkles },
  { id: 'props', label: 'Player Props', icon: Users },
  { id: 'trends', label: 'Trends', icon: Flame },
  { id: 'simulator', label: 'Simulator', icon: Sliders },
  { id: 'paper-trading', label: 'Paper-Trading', icon: LineChart },
  { id: 'calculators', label: 'Rechner', icon: Calculator },
  { id: 'settings', label: 'Einstellungen', icon: Settings },
];

export function Header({
  activePage,
  onSelectPage,
  activeSport,
  onSelectSport,
  footballCount,
  nbaCount,
  alertMatchCount,
  minEvAlertThreshold,
  slipCount,
  isSlipOpen,
  onToggleSlip,
  onOpenSearch,
  isLoading,
  onRefresh,
  onOpenDisclaimer,
  bankrollUnits,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#090B10]/95 backdrop-blur-xl">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
        {/* Top Row: Brand, Sport Filter, Global Search (Ctrl+K), Alerts & Bet-Slip Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectPage('matches')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00FF87]/35 bg-[#00FF87]/10 text-[#00FF87] shadow-lg shadow-[#00FF87]/10">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold tracking-tight text-white">
                    Edge<span className="text-[#00FF87]">Pulse</span>
                  </span>
                  <span className="rounded-md border border-[#00FF87]/30 bg-[#00FF87]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#00FF87]">
                    PRO
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Quantitative Fußball &amp; NBA Analyse-Suite
                </p>
              </div>
            </button>

            {/* Global Sport Switcher */}
            <div className="ml-1 flex rounded-xl border border-slate-800 bg-[#111520] p-1">
              <button
                type="button"
                onClick={() => onSelectSport('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  activeSport === 'all'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Alle ({footballCount + nbaCount})
              </button>
              <button
                type="button"
                onClick={() => onSelectSport('football')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  activeSport === 'football'
                    ? 'bg-blue-600 text-white shadow shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Fußball</span>
                <span className="font-mono-num hidden text-[11px] opacity-80 sm:inline">
                  {footballCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectSport('nba')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  activeSport === 'nba'
                    ? 'bg-orange-500 text-white shadow shadow-orange-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>NBA</span>
                <span className="font-mono-num hidden text-[11px] opacity-80 sm:inline">
                  {nbaCount}
                </span>
              </button>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Quick Search Ctrl+K */}
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#111520] px-3 py-1.5 text-xs text-slate-400 transition hover:border-slate-700 hover:text-white"
            >
              <Search className="h-3.5 w-3.5 text-[#00FF87]" />
              <span className="hidden md:inline">Teams &amp; Spieler suchen...</span>
              <kbd className="rounded border border-slate-700 bg-[#090B10] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                Strg+K
              </kbd>
            </button>

            {/* Value Alert Counter */}
            <button
              type="button"
              onClick={() => onSelectPage('top-picks')}
              title={`Aktiver Alert: Alle Picks mit über +${minEvAlertThreshold}% Value`}
              className="hidden items-center gap-1.5 rounded-xl border border-[#00FF87]/30 bg-[#00FF87]/10 px-2.5 py-1.5 text-xs font-bold text-[#00FF87] transition hover:bg-[#00FF87]/20 xl:flex"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="font-mono-num">{alertMatchCount}</span>
              <span>Alerts (&gt;{minEvAlertThreshold}% EV)</span>
            </button>

            {/* Paper Bankroll Pill */}
            <button
              type="button"
              onClick={() => onSelectPage('paper-trading')}
              title="Virtuelle Paper-Trading Bankroll"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-800 bg-[#111520] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-700 md:flex"
            >
              <Wallet className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono-num font-bold text-white">
                {bankrollUnits.toFixed(1)} U
              </span>
            </button>

            {/* Refresh */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              title="Daten aktualisieren"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-800 bg-[#111520] text-slate-300 transition hover:border-slate-700 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            {/* Disclaimer */}
            <button
              type="button"
              onClick={onOpenDisclaimer}
              title="18+ Glücksspiel-Hinweis"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 transition hover:bg-amber-500/20"
            >
              <ShieldAlert className="h-4 w-4" />
            </button>

            {/* Collapsible Right Bet-Slip Trigger */}
            <button
              type="button"
              onClick={onToggleSlip}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                isSlipOpen || slipCount > 0
                  ? 'border-[#00FF87]/50 bg-[#00FF87]/15 text-[#00FF87]'
                  : 'border-slate-800 bg-[#111520] text-slate-200 hover:border-slate-700'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Wettschein</span>
              <span className="font-mono-num rounded-full bg-[#00FF87] px-1.5 py-0.2 text-[11px] font-extrabold text-[#090B10]">
                {slipCount}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Row: 8 Pro Navigation Tabs */}
        <nav
          aria-label="Hauptnavigation"
          className="-mb-px flex items-center gap-1 overflow-x-auto pb-1 pt-0.5 no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id ||
              (activePage === 'match-detail' && item.id === 'matches');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-bold transition ${
                  isActive
                    ? 'border-[#00FF87] text-white'
                    : 'border-transparent text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    isActive ? 'text-[#00FF87]' : 'text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
