import { useState, useRef, useEffect } from 'react';
import {
  Activity,
  Calculator,
  ChevronDown,
  Flame,
  ReceiptText,
  RefreshCw,
  Search,
  Settings,
  Sliders,
  TrendingUp,
  UserCheck,
  Wallet,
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

export function Header({
  activePage,
  onSelectPage,
  activeSport,
  onSelectSport,
  footballCount,
  nbaCount,
  alertMatchCount,
  slipCount,
  isSlipOpen,
  onToggleSlip,
  onOpenSearch,
  isLoading,
  onRefresh,
  bankrollUnits,
}: HeaderProps) {
  const [openMenu, setOpenMenu] = useState<'picks' | 'tools' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isPicksActive = activePage === 'top-picks' || activePage === 'props';
  const isToolsActive =
    activePage === 'simulator' ||
    activePage === 'calculators' ||
    activePage === 'settings';

  const navBtnClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
      active
        ? 'bg-slate-800/90 text-white'
        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090B10]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectPage('matches')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00FF87]/15 text-[#00FF87]">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight text-white">
                EdgePulse
              </span>
              <span className="rounded bg-[#00FF87]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00FF87]">
                PRO
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Fußball &amp; NBA Analytics
            </p>
          </div>
        </button>

        {/* 5 Streamlined Navigation Items */}
        <nav ref={navRef} className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={() => onSelectPage('matches')}
            className={navBtnClass(
              activePage === 'matches' || activePage === 'match-detail'
            )}
          >
            Spiele
          </button>

          {/* Dropdown 1: Top Picks & Props */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'picks' ? null : 'picks'))
              }
              className={navBtnClass(isPicksActive)}
            >
              <Flame className="h-3.5 w-3.5 text-[#00FF87]" />
              Top Picks &amp; Props
              {alertMatchCount > 0 && (
                <span className="rounded-full bg-[#00FF87]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#00FF87]">
                  {alertMatchCount}
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === 'picks' && (
              <div className="absolute left-0 top-full mt-2 w-52 rounded-xl border border-slate-800 bg-[#111520] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage('top-picks');
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Flame className="h-4 w-4 text-[#00FF87]" />
                  <div>
                    <div>Top Value Picks</div>
                    <div className="text-[10px] text-slate-400">
                      Stärkste +EV-Kanten
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage('props');
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <UserCheck className="h-4 w-4 text-slate-300" />
                  <div>
                    <div>Player Props</div>
                    <div className="text-[10px] text-slate-400">
                      10-Spiele-Form &amp; Usage
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectPage('trends')}
            className={navBtnClass(activePage === 'trends')}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Analyse &amp; Trends
          </button>

          <button
            type="button"
            onClick={() => onSelectPage('paper-trading')}
            className={navBtnClass(activePage === 'paper-trading')}
          >
            <Wallet className="h-3.5 w-3.5" />
            Paper-Trading
            <span className="font-mono-num text-[11px] text-slate-400">
              {bankrollUnits.toFixed(0)}u
            </span>
          </button>

          {/* Dropdown 2: Tools */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'tools' ? null : 'tools'))
              }
              className={navBtnClass(isToolsActive)}
            >
              <Sliders className="h-3.5 w-3.5" />
              Tools
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === 'tools' && (
              <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-slate-800 bg-[#111520] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage('simulator');
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Sliders className="h-4 w-4 text-slate-300" />
                  <span>Was-wäre-wenn Simulator</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage('calculators');
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Calculator className="h-4 w-4 text-slate-300" />
                  <span>Profi-Rechner Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage('settings');
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4 text-slate-300" />
                  <span>Einstellungen &amp; API-Keys</span>
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Compact Sport Switcher */}
          <div className="hidden items-center rounded-lg bg-[#111520] p-0.5 text-xs sm:flex">
            {(
              [
                { id: 'all', label: `Alle (${footballCount + nbaCount})` },
                { id: 'football', label: 'Fußball' },
                { id: 'nba', label: 'NBA' },
              ] as const
            ).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => onSelectSport(sp.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  activeSport === sp.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            title="Schnellsuche (Strg+K)"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111520] px-2.5 py-2 text-xs text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline text-[11px] text-slate-500">
              Strg+K
            </span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            title="Live-Daten neu laden"
            className="rounded-lg border border-slate-800 bg-[#111520] p-2 text-slate-400 transition hover:border-slate-700 hover:text-white disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onToggleSlip}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
              isSlipOpen || slipCount > 0
                ? 'bg-[#00FF87]/15 text-[#00FF87] hover:bg-[#00FF87]/25'
                : 'border border-slate-800 bg-[#111520] text-slate-300 hover:text-white'
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Schein</span>
            {slipCount > 0 && (
              <span className="rounded-full bg-[#00FF87] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                {slipCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Compact Navigation Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-800/60 px-4 py-2 lg:hidden">
        {(
          [
            { id: 'matches', label: 'Spiele' },
            { id: 'top-picks', label: 'Top Picks' },
            { id: 'props', label: 'Props' },
            { id: 'trends', label: 'Trends' },
            { id: 'paper-trading', label: 'Paper' },
            { id: 'simulator', label: 'Simulator' },
            { id: 'calculators', label: 'Rechner' },
            { id: 'settings', label: 'Setup' },
          ] as Array<{ id: AppPage; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPage(item.id)}
            className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
              activePage === item.id
                ? 'bg-slate-800 text-white'
                : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
