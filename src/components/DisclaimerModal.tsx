import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface DisclaimerModalProps {
  onAccept: () => void;
}

export function DisclaimerModal({ onAccept }: DisclaimerModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="disclaimer-title"
        className="w-full max-w-lg rounded-2xl border border-amber-500/30 bg-[#111520] p-6 shadow-2xl shadow-black/70"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h2
              id="disclaimer-title"
              className="text-lg font-extrabold text-white"
            >
              Wichtiger Hinweis &amp; Haftungsausschluss
            </h2>
            <p className="text-xs font-medium text-amber-300/90">
              Bitte vor der Nutzung sorgfältig lesen
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-3 rounded-xl border border-slate-800 bg-[#0B0E16] p-4 text-sm text-slate-300">
          <li className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong className="text-white">
                Rein mathematische Schätzungen ohne Gewähr:
              </strong>{' '}
              Alle angezeigten Wahrscheinlichkeiten, Ergebnisprognosen und fairen
              Quoten basieren ausschließlich auf statistischen Modellen
              (Poisson/Elo bzw. NBA-Ratings) und garantieren keinen realen
              Spielausgang.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong className="text-white">
                Keine Wett- oder Anlageberatung:
              </strong>{' '}
              Diese Anwendung dient ausschließlich zu Informations-, Statistik-
              und Unterhaltungszwecken und stellt keinerlei Aufforderung zum
              Abschluss von Sportwetten dar.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>
              <strong className="text-white">
                Glücksspiel kann süchtig machen (ab 18 Jahren):
              </strong>{' '}
              Sportwetten bergen das Risiko finanzieller Verluste. Jeder Nutzer
              handelt vollständig auf eigene Verantwortung und eigenes Risiko.
            </span>
          </li>
        </ul>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[11px] text-slate-500">
            Hilfe bei Spielsucht: check-dein-spiel.de · 0800 1 37 27 00
          </span>
          <button
            type="button"
            onClick={onAccept}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#00FF87] px-5 py-2.5 text-sm font-extrabold text-[#090B10] shadow-lg shadow-[#00FF87]/20 transition hover:bg-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4" />
            Verstanden
          </button>
        </div>
      </div>
    </div>
  );
}
