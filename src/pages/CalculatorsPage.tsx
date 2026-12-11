import { useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Percent,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  americanToDecimal,
  calculateArbitrage,
  calculateHedgeBet,
  calculateKellyCriterion,
  calculateVigAndNoVigOdds,
  convertFromDecimalOdds,
} from '../engine/proCalculators';

export function CalculatorsPage() {
  // 1. Kelly State
  const [kellyBankroll, setKellyBankroll] = useState('1000');
  const [kellyOdds, setKellyOdds] = useState('2.10');
  const [kellyProb, setKellyProb] = useState('53');

  // 2. Hedge State
  const [origStake, setOrigStake] = useState('50');
  const [origOdds, setOrigOdds] = useState('4.80');
  const [hedgeOdds, setHedgeOdds] = useState('2.15');

  // 3. Vig / Margin State
  const [vigMode, setVigMode] = useState<'2way' | '3way'>('3way');
  const [vig1, setVig1] = useState('1.85');
  const [vigX, setVigX] = useState('3.60');
  const [vig2, setVig2] = useState('4.10');

  // 4. Arbitrage / Surebet State
  const [arbBudget, setArbBudget] = useState('200');
  const [arbMode, setArbMode] = useState<'2way' | '3way'>('2way');
  const [arb1, setArb1] = useState('2.12');
  const [arbX, setArbX] = useState('3.80');
  const [arb2, setArb2] = useState('2.05');

  // 5. Odds Converter State
  const [convDec, setConvDec] = useState('2.25');
  const [convUs, setConvUs] = useState('+125');

  const num = (s: string, fallback = 0) => {
    const v = parseFloat(s.replace(',', '.'));
    return Number.isFinite(v) ? v : fallback;
  };

  const kellyRes = calculateKellyCriterion({
    bankroll: num(kellyBankroll, 1000),
    bookieOdds: num(kellyOdds, 2),
    winProbPct: num(kellyProb, 50),
  });

  const hedgeRes = calculateHedgeBet({
    originalStake: num(origStake, 50),
    originalOdds: num(origOdds, 4),
    hedgeOdds: num(hedgeOdds, 2),
  });

  const vigRes = calculateVigAndNoVigOdds(
    vigMode === '3way'
      ? [num(vig1), num(vigX), num(vig2)]
      : [num(vig1), num(vig2)]
  );

  const arbRes = calculateArbitrage({
    totalBudget: num(arbBudget, 100),
    oddsList:
      arbMode === '3way'
        ? [num(arb1), num(arbX), num(arb2)]
        : [num(arb1), num(arb2)],
  });

  const convRes = convertFromDecimalOdds(num(convDec, 2.0));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
          <Calculator className="h-5 w-5 text-[#00FF87]" />
          Profi-Rechner-Hub (Kelly, Hedge, Vig, Surebet &amp; Umrechner)
        </h1>
        <p className="text-xs text-slate-400">
          Mathematische Werkzeuge für Einsatzgrößen, Kombi-Absicherung,
          Buchmacher-Marge und Quotenformate
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Kelly Criterion */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <TrendingUp className="h-4 w-4 text-[#00FF87]" />
            1. Kelly-Kriterium-Rechner
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400">Bankroll (U)</label>
              <input
                type="text"
                value={kellyBankroll}
                onChange={(e) => setKellyBankroll(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Bookie-Quote</label>
              <input
                type="text"
                value={kellyOdds}
                onChange={(e) => setKellyOdds(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Siegchance (%)</label>
              <input
                type="text"
                value={kellyProb}
                onChange={(e) => setKellyProb(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-800 bg-[#0B0E16] p-3 text-center">
            <div>
              <p className="text-[10px] text-slate-400">Full Kelly (1.0x)</p>
              <p className="font-mono-num mt-0.5 text-sm font-extrabold text-white">
                {kellyRes.fullKellyUnits} U
              </p>
              <p className="font-mono-num text-[10px] text-slate-500">
                {kellyRes.fullKellyPct}%
              </p>
            </div>
            <div className="rounded-lg border border-[#00FF87]/35 bg-[#00FF87]/10 py-1">
              <p className="text-[10px] font-bold text-[#00FF87]">
                Half Kelly (Empf.)
              </p>
              <p className="font-mono-num mt-0.5 text-sm font-extrabold text-white">
                {kellyRes.halfKellyUnits} U
              </p>
              <p className="font-mono-num text-[10px] text-[#00FF87]">
                {kellyRes.halfKellyPct}%
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Quarter Kelly</p>
              <p className="font-mono-num mt-0.5 text-sm font-extrabold text-white">
                {kellyRes.quarterKellyUnits} U
              </p>
              <p className="font-mono-num text-[10px] text-slate-500">
                {kellyRes.quarterKellyPct}%
              </p>
            </div>
          </div>
          <p className="font-mono-num mt-2 text-xs text-slate-400">
            Expected Value:{' '}
            <strong
              className={
                kellyRes.evPct > 0 ? 'text-[#00FF87]' : 'text-rose-400'
              }
            >
              {kellyRes.evPct > 0 ? '+' : ''}
              {kellyRes.evPct}% EV
            </strong>
          </p>
        </section>

        {/* 2. Hedge / Live Kombi Absicherung */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <ShieldCheck className="h-4 w-4 text-blue-400" />
            2. Hedge- / Kombi-Absicherungs-Rechner
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400">Start-Einsatz</label>
              <input
                type="text"
                value={origStake}
                onChange={(e) => setOrigStake(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Kombi-Quote</label>
              <input
                type="text"
                value={origOdds}
                onChange={(e) => setOrigOdds(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Gegen-Quote</label>
              <input
                type="text"
                value={hedgeOdds}
                onChange={(e) => setHedgeOdds(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-[#0B0E16] p-3">
            <div>
              <p className="text-[11px] text-slate-400">Optimaler Hedge-Einsatz</p>
              <p className="font-mono-num mt-0.5 text-lg font-extrabold text-blue-300">
                {hedgeRes.equalProfitHedgeStake} U
              </p>
              <p className="text-[10px] text-slate-500">
                Für identischen Gewinn egal wer gewinnt
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Garantierter Reingewinn</p>
              <p
                className={`font-mono-num mt-0.5 text-lg font-extrabold ${
                  hedgeRes.guaranteedNetProfit >= 0
                    ? 'text-[#00FF87]'
                    : 'text-rose-400'
                }`}
              >
                {hedgeRes.guaranteedNetProfit >= 0 ? '+' : ''}
                {hedgeRes.guaranteedNetProfit} U
              </p>
              <p className="font-mono-num text-[10px] text-slate-500">
                Nur Einsatz retten: {hedgeRes.breakevenHedgeStake} U
              </p>
            </div>
          </div>
        </section>

        {/* 3. Buchmacher-Marge (Vig / Overround) */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <Percent className="h-4 w-4 text-orange-400" />
              3. Buchmacher-Marge (Vig) &amp; Faire Quoten
            </h2>
            <div className="flex gap-1 rounded-lg border border-slate-800 bg-[#0B0E16] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setVigMode('3way')}
                className={`rounded px-2 py-0.5 font-bold ${
                  vigMode === '3way' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                3-Wege
              </button>
              <button
                type="button"
                onClick={() => setVigMode('2way')}
                className={`rounded px-2 py-0.5 font-bold ${
                  vigMode === '2way' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                2-Wege
              </button>
            </div>
          </div>

          <div
            className={`grid gap-2.5 ${
              vigMode === '3way' ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <div>
              <label className="text-[11px] text-slate-400">Quote 1</label>
              <input
                type="text"
                value={vig1}
                onChange={(e) => setVig1(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            {vigMode === '3way' && (
              <div>
                <label className="text-[11px] text-slate-400">Quote X</label>
                <input
                  type="text"
                  value={vigX}
                  onChange={(e) => setVigX(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            )}
            <div>
              <label className="text-[11px] text-slate-400">Quote 2</label>
              <input
                type="text"
                value={vig2}
                onChange={(e) => setVig2(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          {vigRes && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B0E16] p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">
                  Marge (Overround):{' '}
                  <strong className="font-mono-num text-amber-300">
                    {vigRes.marginPct}%
                  </strong>
                </span>
                <span className="text-slate-400">
                  Auszahlung:{' '}
                  <strong className="font-mono-num text-white">
                    {vigRes.payoutPct}%
                  </strong>
                </span>
              </div>
              <div className="font-mono-num mt-2 flex flex-wrap gap-3 border-t border-slate-800 pt-2 text-slate-200">
                {vigRes.fairOdds.map((fo, i) => (
                  <span key={i}>
                    Fair #{i + 1}:{' '}
                    <strong className="text-[#00FF87]">{fo.toFixed(2)}</strong> (
                    {vigRes.fairProbsPct[i]}%)
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 4. Arbitrage / Surebet Checker */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <Scale className="h-4 w-4 text-[#00FF87]" />
              4. Arbitrage- / Surebet-Check
            </h2>
            <div className="flex gap-1 rounded-lg border border-slate-800 bg-[#0B0E16] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setArbMode('2way')}
                className={`rounded px-2 py-0.5 font-bold ${
                  arbMode === '2way' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                2-Wege
              </button>
              <button
                type="button"
                onClick={() => setArbMode('3way')}
                className={`rounded px-2 py-0.5 font-bold ${
                  arbMode === '3way' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                3-Wege
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="text-[11px] text-slate-400">Budget</label>
              <input
                type="text"
                value={arbBudget}
                onChange={(e) => setArbBudget(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Best 1</label>
              <input
                type="text"
                value={arb1}
                onChange={(e) => setArb1(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2 py-1.5 text-xs text-white"
              />
            </div>
            {arbMode === '3way' && (
              <div>
                <label className="text-[11px] text-slate-400">Best X</label>
                <input
                  type="text"
                  value={arbX}
                  onChange={(e) => setArbX(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2 py-1.5 text-xs text-white"
                />
              </div>
            )}
            <div>
              <label className="text-[11px] text-slate-400">Best 2</label>
              <input
                type="text"
                value={arb2}
                onChange={(e) => setArb2(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-2 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          {arbRes && (
            <div
              className={`mt-4 rounded-xl border p-3 text-xs ${
                arbRes.isSurebet
                  ? 'border-[#00FF87]/40 bg-[#00FF87]/10'
                  : 'border-slate-800 bg-[#0B0E16]'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span className={arbRes.isSurebet ? 'text-[#00FF87]' : 'text-rose-300'}>
                  {arbRes.isSurebet
                    ? `✓ SUREBET ERKANNT (+${arbRes.roiPct}% ROI)`
                    : `Keine Surebet (Summe ${arbRes.impliedSumPct}%)`}
                </span>
                <span className="font-mono-num text-white">
                  Profit: {arbRes.netProfit >= 0 ? '+' : ''}
                  {arbRes.netProfit} U
                </span>
              </div>
              <p className="font-mono-num mt-1.5 text-[11px] text-slate-300">
                Einsätze:{' '}
                {arbRes.stakes.map((s, idx) => `Weg ${idx + 1}: ${s} U`).join(' · ')}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* 5. Odds Converter */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
          <ArrowLeftRight className="h-4 w-4 text-sky-400" />
          5. Quoten-Umrechner (Dezimal ↔ Amerikanisch/US ↔ Bruch ↔ Implizite %)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-[11px] text-slate-400">
              Dezimal-Quote eingeben
            </label>
            <input
              type="text"
              value={convDec}
              onChange={(e) => {
                setConvDec(e.target.value);
                const c = convertFromDecimalOdds(num(e.target.value));
                if (c) setConvUs(c.american);
              }}
              className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-[#0B0E16] px-3 py-2 text-sm font-bold text-white"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400">
              US / Moneyline (z. B. +150 / -110)
            </label>
            <input
              type="text"
              value={convUs}
              onChange={(e) => {
                setConvUs(e.target.value);
                const d = americanToDecimal(num(e.target.value));
                if (d) setConvDec(d.toFixed(2));
              }}
              className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-[#0B0E16] px-3 py-2 text-sm font-bold text-white"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3">
            <p className="text-[11px] text-slate-400">Bruch-Quote (UK)</p>
            <p className="font-mono-num mt-1 text-lg font-extrabold text-white">
              {convRes?.fractional ?? '–'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B0E16] p-3">
            <p className="text-[11px] text-slate-400">
              Implizite Wahrscheinlichkeit
            </p>
            <p className="font-mono-num mt-1 text-lg font-extrabold text-[#00FF87]">
              {convRes ? `${convRes.impliedPct}%` : '–'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
