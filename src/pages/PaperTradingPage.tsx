import { useMemo } from 'react';
import {
  CheckCircle2,
  LineChart as LineChartIcon,
  MinusCircle,
  RotateCcw,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PaperTradeTicket } from '../types/sports';
import { formatOdds } from '../engine/oddsCalculator';

interface PaperTradingPageProps {
  tickets: PaperTradeTicket[];
  onSettleTicket: (
    ticketId: string,
    status: 'won' | 'lost' | 'push'
  ) => void;
  onDeleteTicket: (ticketId: string) => void;
  onResetBankroll: () => void;
  onAutoSettle?: () => void;
  lastAutoSettledCount?: number;
}

const STARTING_BANKROLL = 1000;

export function PaperTradingPage({
  tickets,
  onSettleTicket,
  onDeleteTicket,
  onResetBankroll,
  onAutoSettle,
  lastAutoSettledCount = 0,
}: PaperTradingPageProps) {
  const summary = useMemo(() => {
    let bankroll = STARTING_BANKROLL;
    let stakedSettled = 0;
    let netProfit = 0;
    let wins = 0;
    let losses = 0;
    let openStaked = 0;

    const chartPoints: Array<{ step: string; bankroll: number; roi: number }> = [
      { step: 'Start', bankroll: STARTING_BANKROLL, roi: 0 },
    ];

    const bySport = {
      football: { staked: 0, profit: 0, wins: 0, total: 0 },
      nba: { staked: 0, profit: 0, wins: 0, total: 0 },
    };

    const byMarket: Record<
      string,
      { staked: number; profit: number; wins: number; total: number }
    > = {};

    const chronological = [...tickets].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );

    chronological.forEach((t, idx) => {
      if (t.status === 'open') {
        openStaked += t.stakeUnits;
        return;
      }

      let delta = 0;
      if (t.status === 'won') {
        delta = t.potentialPayout - t.stakeUnits;
        wins++;
      } else if (t.status === 'lost') {
        delta = -t.stakeUnits;
        losses++;
      }

      if (t.status !== 'push') {
        stakedSettled += t.stakeUnits;
        netProfit += delta;
        bankroll += delta;
      }

      const roi = stakedSettled > 0 ? (netProfit / stakedSettled) * 100 : 0;
      chartPoints.push({
        step: `#${idx + 1}`,
        bankroll: Number(bankroll.toFixed(2)),
        roi: Number(roi.toFixed(1)),
      });

      // Attribute to primary sport and market category
      const primarySport = t.legs[0]?.sport ?? 'football';
      bySport[primarySport].staked += t.stakeUnits;
      bySport[primarySport].profit += delta;
      bySport[primarySport].total += 1;
      if (t.status === 'won') bySport[primarySport].wins += 1;

      const mKey =
        t.legs.length > 1 ? 'Kombi-Wetten' : t.legs[0]?.marketType ?? '1X2 / Moneyline';
      const bucket = byMarket[mKey] ?? { staked: 0, profit: 0, wins: 0, total: 0 };
      bucket.staked += t.stakeUnits;
      bucket.profit += delta;
      bucket.total += 1;
      if (t.status === 'won') bucket.wins += 1;
      byMarket[mKey] = bucket;
    });

    const availableBankroll = bankroll - openStaked;
    const totalRoiPct =
      stakedSettled > 0 ? (netProfit / stakedSettled) * 100 : 0;
    const hitRatePct =
      wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0;

    return {
      bankroll,
      availableBankroll,
      openStaked,
      netProfit,
      totalRoiPct,
      hitRatePct,
      wins,
      losses,
      chartPoints,
      bySport,
      byMarket,
    };
  }, [tickets]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
            <Wallet className="h-5 w-5 text-[#00FF87]" />
            Virtuelles Paper-Trading (Startkapital: 1.000 Units)
          </h1>
          <p className="text-xs text-slate-400">
            Teste deine Value-Strategie risikofrei im Browser (LocalStorage) und
            werte deinen ROI nach Sportart &amp; Markt aus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onAutoSettle && (
            <button
              type="button"
              onClick={onAutoSettle}
              className="flex items-center gap-1.5 rounded-xl bg-[#00FF87]/15 px-3.5 py-2 text-xs font-bold text-[#00FF87] transition hover:bg-[#00FF87]/25"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Scheine aktualisieren (Auto-Settlement)
              {lastAutoSettledCount > 0 && (
                <span className="rounded bg-[#00FF87] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  +{lastAutoSettledCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onResetBankroll}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B0E16] px-3.5 py-2 text-xs font-bold text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Auf Demo-Start (1.000 U) zurücksetzen
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-[#111520] p-4">
          <p className="text-xs text-slate-400">Verfügbare Bankroll</p>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
            {summary.availableBankroll.toFixed(1)} U
          </p>
          <p className="font-mono-num mt-0.5 text-[11px] text-slate-500">
            Offen im Spiel: {summary.openStaked.toFixed(1)} U
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111520] p-4">
          <p className="text-xs text-slate-400">Netto-Gewinn / Verlust</p>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              summary.netProfit >= 0 ? 'text-[#00FF87]' : 'text-rose-400'
            }`}
          >
            {summary.netProfit >= 0 ? '+' : ''}
            {summary.netProfit.toFixed(2)} U
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Abgerechnete Scheine
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111520] p-4">
          <p className="text-xs text-slate-400">Yield / ROI</p>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              summary.totalRoiPct >= 0 ? 'text-[#00FF87]' : 'text-rose-400'
            }`}
          >
            {summary.totalRoiPct >= 0 ? '+' : ''}
            {summary.totalRoiPct.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Return on Investment
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111520] p-4">
          <p className="text-xs text-slate-400">Trefferquote</p>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
            {summary.hitRatePct.toFixed(0)}%
          </p>
          <p className="font-mono-num mt-0.5 text-[11px] text-slate-500">
            {summary.wins}W – {summary.losses}L
          </p>
        </div>
      </section>

      {/* Bankroll Progression Chart + Breakdowns */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 lg:col-span-7">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <LineChartIcon className="h-4 w-4 text-[#00FF87]" />
            Bankroll-Entwicklung (Units)
          </h2>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.chartPoints}>
                <defs>
                  <linearGradient id="bankrollFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00FF87" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00FF87" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="step"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0E16',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bankroll"
                  name="Bankroll (Units)"
                  stroke="#00FF87"
                  strokeWidth={2.5}
                  fill="url(#bankrollFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Breakdown by Sport & Market */}
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#111520] p-5 lg:col-span-5">
          <h2 className="text-sm font-extrabold text-white">
            Performance nach Sportart &amp; Markt
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            {(['football', 'nba'] as const).map((sp) => {
              const d = summary.bySport[sp];
              const roi = d.staked > 0 ? (d.profit / d.staked) * 100 : 0;
              return (
                <div
                  key={sp}
                  className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3"
                >
                  <p className="text-xs font-bold text-white">
                    {sp === 'football' ? 'Fußball' : 'NBA'}
                  </p>
                  <p
                    className={`font-mono-num mt-1 text-base font-extrabold ${
                      d.profit >= 0 ? 'text-[#00FF87]' : 'text-rose-400'
                    }`}
                  >
                    {d.profit >= 0 ? '+' : ''}
                    {d.profit.toFixed(1)} U ({roi.toFixed(0)}%)
                  </p>
                  <p className="font-mono-num text-[11px] text-slate-400">
                    {d.wins}/{d.total} gewonnen
                  </p>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 pt-1">
            {Object.entries(summary.byMarket).map(([market, d]) => {
              const roi = d.staked > 0 ? (d.profit / d.staked) * 100 : 0;
              return (
                <div
                  key={market}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{market}</p>
                    <p className="font-mono-num text-[11px] text-slate-400">
                      Treffer: {d.wins}/{d.total}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num font-extrabold ${
                      d.profit >= 0 ? 'text-[#00FF87]' : 'text-rose-400'
                    }`}
                  >
                    {d.profit >= 0 ? '+' : ''}
                    {d.profit.toFixed(1)} U ({roi.toFixed(0)}% ROI)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Ticket Log Table */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <h2 className="mb-3 text-sm font-extrabold text-white">
          Geloggte Paper-Trading Scheine ({tickets.length})
        </h2>

        <div className="space-y-2.5">
          {[...tickets].reverse().map((ticket) => (
            <div
              key={ticket.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B0E16] p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      ticket.status === 'won'
                        ? 'bg-[#00FF87]/15 text-[#00FF87]'
                        : ticket.status === 'lost'
                        ? 'bg-rose-500/15 text-rose-300'
                        : ticket.status === 'push'
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {ticket.status === 'open'
                      ? 'Offen'
                      : ticket.status === 'won'
                      ? 'Gewonnen'
                      : ticket.status === 'lost'
                      ? 'Verloren'
                      : 'Push'}
                  </span>
                  <span className="font-mono-num text-xs text-slate-400">
                    Quote {formatOdds(ticket.combinedBookieOdds)} · Einsatz{' '}
                    {ticket.stakeUnits} U → Rückfluss{' '}
                    {ticket.potentialPayout.toFixed(2)} U
                  </span>
                  <span className="font-mono-num text-[11px] text-[#00FF87]">
                    ({ticket.expectedValuePct >= 0 ? '+' : ''}
                    {ticket.expectedValuePct}% EV)
                  </span>
                </div>

                <ul className="space-y-0.5 text-xs text-slate-200">
                  {ticket.legs.map((l) => (
                    <li key={l.id}>
                      • <strong>{l.selectionLabel}</strong>{' '}
                      <span className="text-slate-400">({l.matchTitle})</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Settlement Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSettleTicket(ticket.id, 'won')}
                  title="Als Gewonnen markieren"
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                    ticket.status === 'won'
                      ? 'border-[#00FF87] bg-[#00FF87]/20 text-[#00FF87]'
                      : 'border-slate-800 bg-[#111520] text-slate-300 hover:border-[#00FF87]/50'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Sieg
                </button>
                <button
                  type="button"
                  onClick={() => onSettleTicket(ticket.id, 'lost')}
                  title="Als Verloren markieren"
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                    ticket.status === 'lost'
                      ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                      : 'border-slate-800 bg-[#111520] text-slate-300 hover:border-rose-500/50'
                  }`}
                >
                  <XCircle className="h-3.5 w-3.5" /> Verlust
                </button>
                <button
                  type="button"
                  onClick={() => onSettleTicket(ticket.id, 'push')}
                  title="Push / Storno"
                  className="rounded-lg border border-slate-800 bg-[#111520] p-1.5 text-slate-400 hover:text-white"
                >
                  <MinusCircle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTicket(ticket.id)}
                  title="Eintrag löschen"
                  className="rounded-lg border border-slate-800 bg-[#111520] p-1.5 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
