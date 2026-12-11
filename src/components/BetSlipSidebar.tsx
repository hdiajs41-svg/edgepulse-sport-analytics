import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  GitMerge,
  Link2,
  Receipt,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { BetSlipLeg } from '../types/sports';
import {
  analyzeSlipCorrelations,
  AutoComboPreset,
} from '../engine/correlationAndParlayEngine';
import { formatOdds } from '../engine/oddsCalculator';
import { encodeSlipShareUrl } from '../utils/urlRouter';
import { downloadSlipAsPng } from '../utils/slipExport';

interface BetSlipSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  legs: BetSlipLeg[];
  onRemoveLeg: (legId: string) => void;
  onUpdateLegOdds: (legId: string, newOdds: number) => void;
  onClearSlip: () => void;
  onLoadPreset: (legs: BetSlipLeg[]) => void;
  autoCombos: AutoComboPreset[];
  defaultStakeUnits: number;
  bankrollUnits: number;
  onLogPaperTrade: (params: {
    stakeUnits: number;
    combinedBookieOdds: number;
    combinedFairOdds: number;
    expectedValuePct: number;
  }) => void;
}

export function BetSlipSidebar({
  isOpen,
  onClose,
  legs,
  onRemoveLeg,
  onUpdateLegOdds,
  onClearSlip,
  onLoadPreset,
  autoCombos,
  defaultStakeUnits,
  bankrollUnits,
  onLogPaperTrade,
}: BetSlipSidebarProps) {
  const [stakeText, setStakeText] = useState(String(defaultStakeUnits));
  const [copied, setCopied] = useState(false);
  const [loggedToast, setLoggedToast] = useState(false);

  const analysis = analyzeSlipCorrelations(legs);
  const stakeUnits = Math.max(0.5, parseFloat(stakeText.replace(',', '.')) || 10);
  const potentialReturn = stakeUnits * analysis.combinedBookieOdds;

  const handleCopyShareLink = async () => {
    const url = encodeSlipShareUrl(legs);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Kombi-Link kopieren:', url);
    }
  };

  const handleExportPng = () => {
    downloadSlipAsPng({
      legs,
      stakeUnits,
      combinedBookieOdds: analysis.combinedBookieOdds,
      combinedFairOdds: analysis.adjustedFairOdds,
      evPct: analysis.expectedValuePct,
    });
  };

  const handlePaperSubmit = () => {
    if (legs.length === 0) return;
    onLogPaperTrade({
      stakeUnits,
      combinedBookieOdds: analysis.combinedBookieOdds,
      combinedFairOdds: analysis.adjustedFairOdds,
      expectedValuePct: analysis.expectedValuePct,
    });
    setLoggedToast(true);
    setTimeout(() => setLoggedToast(false), 2400);
  };

  if (!isOpen) return null;

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col border-l border-slate-800 bg-[#0D111A] shadow-2xl xl:sticky xl:top-[105px] xl:z-20 xl:h-[calc(100vh-120px)] xl:w-[370px] xl:shrink-0 xl:rounded-2xl xl:border">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-[#00FF87]" />
          <h2 className="text-sm font-extrabold text-white">
            Bet-Builder &amp; Schein
          </h2>
          <span className="font-mono-num rounded-full bg-slate-800 px-2 py-0.5 text-xs font-bold text-[#00FF87]">
            {legs.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {legs.length > 0 && (
            <button
              type="button"
              onClick={onClearSlip}
              title="Schein leeren"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Wettschein einklappen"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* 1-Click Auto-Kombi Generator */}
        <div className="rounded-xl border border-slate-800/90 bg-[#111520] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
              <Wand2 className="h-3.5 w-3.5 text-[#00FF87]" />
              Auto-Kombi Generator
            </span>
            <span className="text-[10px] text-slate-500">1-Klick Laden</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {autoCombos.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onLoadPreset(preset.legs)}
                title={preset.subtitle}
                className="flex flex-col items-center rounded-lg border border-slate-800 bg-[#090B10] px-2 py-1.5 text-center transition hover:border-[#00FF87]/50 hover:bg-[#00FF87]/10"
              >
                <span className="text-[11px] font-bold text-white">
                  {preset.id === 'safe'
                    ? 'Sicher'
                    : preset.id === 'value'
                    ? 'Value'
                    : 'SGP'}
                </span>
                <span className="text-[9px] text-slate-400">
                  {preset.legs.length}er Kombi
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Legs List */}
        {legs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#111520]/40 px-4 py-10 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-slate-600" />
            <p className="mt-2 text-xs font-semibold text-slate-300">
              Dein Analyse-Schein ist noch leer
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Klicke auf eine Quote bei Spielen, Top Picks oder Player Props – oder
              nutze oben den Auto-Kombi-Generator.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {legs.map((leg) => {
              const singleEv = (leg.modelProb * leg.bookieOdds - 1) * 100;
              return (
                <div
                  key={leg.id}
                  className="rounded-xl border border-slate-800 bg-[#111520] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            leg.sport === 'football' ? 'bg-blue-500' : 'bg-orange-500'
                          }`}
                        />
                        <span className="text-[11px] text-slate-400">
                          {leg.matchTitle} · {leg.marketType}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-bold text-white">
                        {leg.selectionLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveLeg(leg.id)}
                      className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-400">
                      Fair:{' '}
                      <strong className="font-mono-num text-slate-200">
                        {formatOdds(leg.fairOdds)}
                      </strong>{' '}
                      ({Math.round(leg.modelProb * 100)}%)
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono-num text-[10px] font-bold ${
                          singleEv >= 0 ? 'text-[#00FF87]' : 'text-rose-400'
                        }`}
                      >
                        {singleEv >= 0 ? '+' : ''}
                        {singleEv.toFixed(1)}%
                      </span>
                      <input
                        type="number"
                        step="0.05"
                        min="1.01"
                        value={leg.bookieOdds}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (v > 1) onUpdateLegOdds(leg.id, v);
                        }}
                        className="font-mono-num w-16 rounded border border-slate-700 bg-[#090B10] px-1.5 py-0.5 text-right text-xs font-bold text-white outline-none focus:border-[#00FF87]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Correlation Matrix Feedback */}
        {analysis.pairs.length > 0 && (
          <div className="space-y-2 rounded-xl border border-slate-800 bg-[#111520] p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                <GitMerge className="h-3.5 w-3.5 text-blue-400" />
                Korrelations-Matrix
              </span>
              <span
                className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  analysis.correlationMultiplier >= 1.03
                    ? 'bg-[#00FF87]/15 text-[#00FF87]'
                    : analysis.correlationMultiplier <= 0.95
                    ? 'bg-rose-500/15 text-rose-300'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Faktor {analysis.correlationMultiplier}x
              </span>
            </div>

            {analysis.pairs.map((pair, idx) => (
              <div
                key={idx}
                className={`rounded-lg border p-2 text-[11px] ${
                  pair.type === 'synergy'
                    ? 'border-[#00FF87]/30 bg-[#00FF87]/5 text-emerald-200'
                    : pair.type === 'conflict'
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                    : 'border-slate-800 bg-[#090B10] text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="truncate">
                    {pair.type === 'synergy'
                      ? '✓ Positive Synergie'
                      : pair.type === 'conflict'
                      ? '⚠ Gegenläufig / Konflikt'
                      : '• Neutral'}
                  </span>
                  <span className="font-mono-num">
                    r = {pair.coefficient > 0 ? '+' : ''}
                    {pair.coefficient}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] opacity-90">{pair.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Summary & Actions */}
      {legs.length > 0 && (
        <div className="space-y-3 border-t border-slate-800 bg-[#090B10] p-4">
          {analysis.hasConflict && (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Achtung: Widersprüchliche Same-Game-Tipps drücken den EV!</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-[#111520] p-2.5 text-center">
            <div>
              <p className="text-[10px] text-slate-400">Bookie-Quote</p>
              <p className="font-mono-num text-sm font-extrabold text-white">
                {formatOdds(analysis.combinedBookieOdds)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Fair (Korr.)</p>
              <p className="font-mono-num text-sm font-bold text-slate-200">
                {formatOdds(analysis.adjustedFairOdds)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Gesamt-EV</p>
              <p
                className={`font-mono-num text-sm font-extrabold ${
                  analysis.expectedValuePct >= 0
                    ? 'text-[#00FF87]'
                    : 'text-rose-400'
                }`}
              >
                {analysis.expectedValuePct >= 0 ? '+' : ''}
                {analysis.expectedValuePct}%
              </p>
            </div>
          </div>

          {/* Stake Input */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">
              Einsatz (Bankroll {bankrollUnits.toFixed(0)} U):
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="decimal"
                value={stakeText}
                onChange={(e) => setStakeText(e.target.value)}
                className="font-mono-num w-20 rounded-lg border border-slate-700 bg-[#111520] px-2.5 py-1 text-right text-xs font-bold text-white outline-none focus:border-[#00FF87]"
              />
              <span className="text-slate-400">Units</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Möglicher Rückfluss:</span>
            <strong className="font-mono-num text-sm text-[#00FF87]">
              {potentialReturn.toFixed(2).replace('.', ',')} Units
            </strong>
          </div>

          {/* Log to Paper Trading */}
          <button
            type="button"
            onClick={handlePaperSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00FF87] py-2.5 text-xs font-extrabold text-[#090B10] shadow-lg shadow-[#00FF87]/20 transition hover:bg-emerald-300"
          >
            {loggedToast ? (
              <>
                <Check className="h-4 w-4" /> Im Paper-Trading gespeichert!
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Schein im Paper-Trading loggen
              </>
            )}
          </button>

          {/* Share Link + PNG Download */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-[#111520] py-2 text-[11px] font-semibold text-slate-200 transition hover:border-slate-700 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#00FF87]" /> Link kopiert!
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" /> Link teilen
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-[#111520] py-2 text-[11px] font-semibold text-slate-200 transition hover:border-slate-700 hover:text-white"
            >
              <Download className="h-3.5 w-3.5 text-[#00FF87]" /> PNG-Grafik
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
