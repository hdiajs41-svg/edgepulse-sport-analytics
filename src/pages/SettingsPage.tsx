import { useState } from 'react';
import {
  Bell,
  Check,
  Info,
  KeyRound,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import { AlertSettings, ApiSettings } from '../types/sports';

interface SettingsPageProps {
  apiSettings: ApiSettings;
  onSaveApiSettings: (next: ApiSettings) => void;
  alertSettings: AlertSettings;
  onChangeAlertSettings: (next: AlertSettings) => void;
  favorites: string[];
  onRemoveFavorite: (id: string) => void;
}

export function SettingsPage({
  apiSettings,
  onSaveApiSettings,
  alertSettings,
  onChangeAlertSettings,
  favorites,
  onRemoveFavorite,
}: SettingsPageProps) {
  const [draftApi, setDraftApi] = useState<ApiSettings>(apiSettings);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiSettings(draftApi);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left: Value Alerts & Favorites */}
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h1 className="mb-1 flex items-center gap-2 text-base font-extrabold text-white">
            <Bell className="h-4 w-4 text-[#00FF87]" />
            Lokale Value-Alerts &amp; Paper-Trading Vorgaben
          </h1>
          <p className="mb-4 text-xs text-slate-400">
            Lege fest, ab welchem mathematischen Vorteil (+EV%) Spiele und
            Player Props mit einem Alert-Signal hervorgehoben werden.
          </p>

          <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0B0E16] p-4">
            <div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-white">
                  Markiere alle Picks mit über X% Value:
                </span>
                <span className="font-mono-num font-extrabold text-[#00FF87]">
                  &gt; +{alertSettings.minEvPct}% EV
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="15"
                step="0.5"
                value={alertSettings.minEvPct}
                onChange={(e) =>
                  onChangeAlertSettings({
                    ...alertSettings,
                    minEvPct: parseFloat(e.target.value),
                  })
                }
                className="mt-2 w-full accent-[#00FF87]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between border-t border-slate-800 pt-3 text-xs">
              <span className="text-slate-300">
                Sharp-Money &amp; Quoten-Drop Hinweise anzeigen
              </span>
              <input
                type="checkbox"
                checked={alertSettings.showSharpAlerts}
                onChange={(e) =>
                  onChangeAlertSettings({
                    ...alertSettings,
                    showSharpAlerts: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#00FF87]"
              />
            </label>

            <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
              <span className="text-slate-300">
                Standard-Einsatz im Wettschein (Units):
              </span>
              <input
                type="number"
                min="1"
                max="250"
                value={alertSettings.defaultStakeUnits}
                onChange={(e) =>
                  onChangeAlertSettings({
                    ...alertSettings,
                    defaultStakeUnits: Math.max(
                      1,
                      parseFloat(e.target.value) || 20
                    ),
                  })
                }
                className="font-mono-num w-20 rounded-lg border border-slate-700 bg-[#111520] px-2.5 py-1 text-right font-bold text-white"
              />
            </div>
          </div>
        </section>

        {/* Favorites Manager */}
        <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
          <h2 className="mb-2 flex items-center gap-2 text-base font-extrabold text-white">
            <Star className="h-4 w-4 text-amber-400" />
            Gespeicherte Favoriten ({favorites.length})
          </h2>
          {favorites.length === 0 ? (
            <p className="text-xs text-slate-400">
              Noch keine Favoriten markiert. Klicke auf das Stern-Symbol neben
              einem Team, Spieler oder in der Schnellsuche (
              <code className="text-slate-200">Strg+K</code>).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {favorites.map((fav) => (
                <span
                  key={fav}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0B0E16] px-3 py-1.5 text-xs font-semibold text-slate-200"
                >
                  <span>{fav.replace('team:', 'Team: ').replace('player:pp-', 'Spieler: ')}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveFavorite(fav)}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right: Live Sports API Keys */}
      <section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-extrabold text-white">
          <KeyRound className="h-4 w-4 text-emerald-400" />
          Live-Sportdaten API-Anbindung (Optional)
        </h2>
        <p className="mb-4 text-xs text-slate-400">
          Alle Features funktionieren sofort mit unserem realistischen Pro
          Demo-Feed. Optional kannst du eigene API-Keys hinterlegen.
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0B0E16] p-3.5">
            <div>
              <p className="text-xs font-bold text-white">Live-APIs aktivieren</p>
              <p className="text-[11px] text-slate-400">
                Automatischer Fallback auf Demo-Daten bei fehlendem Key / CORS
              </p>
            </div>
            <input
              type="checkbox"
              checked={draftApi.useLiveApis}
              onChange={(e) =>
                setDraftApi({ ...draftApi, useLiveApis: e.target.checked })
              }
              className="h-4 w-4 accent-[#00FF87]"
            />
          </label>

          <div className="space-y-2 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3.5">
            <p className="text-xs font-bold text-blue-300">Fußball-Provider</p>
            <div className="grid grid-cols-2 gap-2">
              {(['football-data', 'api-football'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() =>
                    setDraftApi({ ...draftApi, footballProvider: p })
                  }
                  className={`rounded-lg border py-1.5 text-xs font-bold ${
                    draftApi.footballProvider === p
                      ? 'border-blue-500 bg-blue-500/20 text-white'
                      : 'border-slate-800 bg-[#0B0E16] text-slate-400'
                  }`}
                >
                  {p === 'football-data' ? 'Football-Data.org' : 'API-Football'}
                </button>
              ))}
            </div>
            <input
              type="password"
              value={draftApi.footballApiKey}
              onChange={(e) =>
                setDraftApi({ ...draftApi, footballApiKey: e.target.value })
              }
              placeholder="Fußball API-Key eingeben..."
              className="w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-orange-500/20 bg-orange-500/5 p-3.5">
            <p className="text-xs font-bold text-orange-300">NBA-Provider</p>
            <div className="grid grid-cols-2 gap-2">
              {(['balldontlie', 'api-sports'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setDraftApi({ ...draftApi, nbaProvider: p })}
                  className={`rounded-lg border py-1.5 text-xs font-bold ${
                    draftApi.nbaProvider === p
                      ? 'border-orange-500 bg-orange-500/20 text-white'
                      : 'border-slate-800 bg-[#0B0E16] text-slate-400'
                  }`}
                >
                  {p === 'balldontlie' ? 'balldontlie.io' : 'API-Sports NBA'}
                </button>
              ))}
            </div>
            <input
              type="password"
              value={draftApi.nbaApiKey}
              onChange={(e) =>
                setDraftApi({ ...draftApi, nbaApiKey: e.target.value })
              }
              placeholder="NBA API-Key eingeben..."
              className="w-full rounded-lg border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#0B0E16] p-3 text-[11px] text-slate-400">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Keys verbleiben ausschließlich lokal in deinem Browser (
              <code className="text-slate-300">localStorage</code>).
            </span>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00FF87] py-2.5 text-xs font-extrabold text-[#090B10] transition hover:bg-emerald-300"
          >
            {savedToast ? (
              <>
                <Check className="h-4 w-4" /> Einstellungen gespeichert!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> API-Einstellungen speichern
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
