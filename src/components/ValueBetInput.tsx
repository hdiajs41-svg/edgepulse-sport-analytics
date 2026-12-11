import { Calculator, Sparkles, TrendingDown } from 'lucide-react';
import { OutcomeKey, SportType, ValueBetResult } from '../types/sports';
import { calculateValueBet, formatOdds } from '../engine/oddsCalculator';

interface ValueBetInputProps {
  sport: SportType;
  selectedOutcome: OutcomeKey;
  onSelectOutcome: (outcome: OutcomeKey) => void;
  bookieOddsInput: string;
  onBookieOddsChange: (val: string) => void;
  probabilities: {
    home: number;
    draw?: number;
    away: number;
  };
  onValueStateChange?: (result: ValueBetResult | null) => void;
}

export function ValueBetInput({
  sport,
  selectedOutcome,
  onSelectOutcome,
  bookieOddsInput,
  onBookieOddsChange,
  probabilities,
}: ValueBetInputProps) {
  const parsedOdds = parseFloat(bookieOddsInput.replace(',', '.'));
  const targetProb =
    selectedOutcome === 'home'
      ? probabilities.home
      : selectedOutcome === 'away'
      ? probabilities.away
      : probabilities.draw ?? 0;

  const result =
    bookieOddsInput.trim() !== '' && !Number.isNaN(parsedOdds)
      ? calculateValueBet(targetProb, parsedOdds)
      : null;

  const outcomes: Array<{ key: OutcomeKey; label: string }> =
    sport === 'football'
      ? [
          { key: 'home', label: '1' },
          { key: 'draw', label: 'X' },
          { key: 'away', label: '2' },
        ]
      : [
          { key: 'home', label: 'Heim' },
          { key: 'away', label: 'Ausw.' },
        ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="rounded-xl border border-slate-800/90 bg-[#0B0E16] p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <Calculator className="h-3.5 w-3.5 text-[#00FF87]" />
          Value-Bet-Check
        </span>
        {result && (
          <span
            className={`font-mono-num inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
              result.isValueBet
                ? 'border-[#00FF87]/40 bg-[#00FF87]/15 text-[#00FF87] shadow-sm shadow-[#00FF87]/15'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {result.isValueBet ? (
              <>
                <Sparkles className="h-3 w-3" />
                VALUE +{result.expectedValuePct.toFixed(1)}% EV
              </>
            ) : (
              <>
                <TrendingDown className="h-3 w-3" />
                {result.expectedValuePct.toFixed(1)}% EV
              </>
            )}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Outcome selector */}
        <div className="flex rounded-lg border border-slate-800 bg-[#111520] p-0.5">
          {outcomes.map((o) => {
            const active = selectedOutcome === o.key;
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => onSelectOutcome(o.key)}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                  active
                    ? sport === 'football'
                      ? 'bg-blue-600 text-white'
                      : 'bg-orange-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>

        {/* Bookmaker odds input */}
        <div className="relative flex-1">
          <input
            type="text"
            inputMode="decimal"
            value={bookieOddsInput}
            onChange={(e) => onBookieOddsChange(e.target.value)}
            placeholder="Buchmacher-Quote (z. B. 2,35)"
            className={`font-mono-num w-full rounded-lg border bg-[#111520] px-2.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none transition ${
              result?.isValueBet
                ? 'border-[#00FF87]/50 focus:border-[#00FF87]'
                : 'border-slate-800 focus:border-slate-600'
            }`}
          />
        </div>
      </div>

      {result && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Fair:{' '}
            <strong className="font-mono-num text-slate-200">
              {formatOdds(result.fairOdds)}
            </strong>{' '}
            vs. Bookie:{' '}
            <strong className="font-mono-num text-slate-200">
              {formatOdds(result.bookmakerOdds)}
            </strong>
          </span>
          <span
            className={`font-mono-num font-semibold ${
              result.isValueBet ? 'text-[#00FF87]' : 'text-slate-400'
            }`}
          >
            Edge: {result.edgePct > 0 ? '+' : ''}
            {result.edgePct.toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  );
}
