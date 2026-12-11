import { BarChart3, Bell, CheckCircle2, TrendingUp } from 'lucide-react';
import { SportType } from '../types/sports';

interface StatsOverviewProps {
  activeSport: SportType | 'all';
  totalVisibleMatches: number;
  highConfidenceCount: number;
  valueAlertsDetected: number;
  minEvThreshold: number;
  modelLabel: string;
}

export function StatsOverview({
  activeSport,
  totalVisibleMatches,
  highConfidenceCount,
  valueAlertsDetected,
  minEvThreshold,
  modelLabel,
}: StatsOverviewProps) {
  const accentText =
    activeSport === 'nba'
      ? 'text-orange-400'
      : activeSport === 'football'
      ? 'text-blue-400'
      : 'text-[#00FF87]';

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-2xl border border-slate-800/80 bg-[#111520]/80 p-3.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Aktive Spiele im Feed</span>
          <BarChart3 className={`h-4 w-4 ${accentText}`} />
        </div>
        <p className="font-mono-num mt-1.5 text-2xl font-bold text-white">
          {totalVisibleMatches}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Anstoß &amp; Tip-off in MEZ/MESZ
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-[#111520]/80 p-3.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Klare Favoriten</span>
          <TrendingUp className={`h-4 w-4 ${accentText}`} />
        </div>
        <p className="font-mono-num mt-1.5 text-2xl font-bold text-white">
          {highConfidenceCount}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Hohe Modell-Konfidenz
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-[#111520]/80 p-3.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Value-Alerts (&gt;{minEvThreshold}% EV)</span>
          <Bell className="h-4 w-4 text-[#00FF87]" />
        </div>
        <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#00FF87]">
          {valueAlertsDetected}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Spiele &amp; Player Props mit Edge
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-[#111520]/80 p-3.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Aktive Quant-Engine</span>
          <CheckCircle2 className={`h-4 w-4 ${accentText}`} />
        </div>
        <p className="mt-1.5 truncate text-sm font-bold text-white">
          {modelLabel}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Inkl. Usage-Bump &amp; 10k Monte Carlo
        </p>
      </div>
    </section>
  );
}
