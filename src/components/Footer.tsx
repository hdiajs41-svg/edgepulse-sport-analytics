import { ShieldAlert } from 'lucide-react';

interface FooterProps {
  onOpenDisclaimer: () => void;
}

export function Footer({ onOpenDisclaimer }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-slate-800/80 bg-[#0B0E16]/90">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/15 text-amber-400">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div className="space-y-1 text-xs leading-relaxed text-slate-300">
                <p className="font-bold text-amber-200">
                  Pflicht-Hinweis (Glücksspiel &amp; Haftungsausschluss · 18+)
                </p>
                <p>
                  Alle Prognosen, Wahrscheinlichkeiten und Quoten sind{' '}
                  <strong className="text-white">
                    rein mathematische Schätzungen ohne Gewähr
                  </strong>{' '}
                  und stellen{' '}
                  <strong className="text-white">
                    keine Wett- oder Anlageberatung
                  </strong>{' '}
                  dar.{' '}
                  <strong className="text-white">
                    Glücksspiel kann süchtig machen (ab 18 Jahren)
                  </strong>{' '}
                  – jeder Nutzer handelt vollständig auf eigene Verantwortung und
                  eigenes Risiko.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="shrink-0 self-start rounded-lg border border-slate-700 bg-[#111520] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              Hinweis erneut anzeigen
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-2 text-[11px] text-slate-500 sm:flex-row">
          <span>
            EdgePulse Analytics · Modulares Sport-Prognose-Dashboard (Fußball &amp; NBA)
          </span>
          <span>
            Hilfe &amp; Beratung: BZgA-Infoline 0800 1 37 27 00 (kostenlos) · check-dein-spiel.de
          </span>
        </div>
      </div>
    </footer>
  );
}
