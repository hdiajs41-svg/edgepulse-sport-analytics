import { SportType } from '../types/sports';

interface ProbabilityBarProps {
  sport: SportType;
  homeLabel: string;
  awayLabel: string;
  homeProb: number;
  drawProb?: number;
  awayProb: number;
}

export function ProbabilityBar({
  sport,
  homeLabel,
  awayLabel,
  homeProb,
  drawProb,
  awayProb,
}: ProbabilityBarProps) {
  const homePct = Math.round(homeProb * 100);
  const drawPct = drawProb !== undefined ? Math.round(drawProb * 100) : 0;
  const awayPct =
    drawProb !== undefined
      ? Math.max(0, 100 - homePct - drawPct)
      : Math.max(0, Math.min(100 - homePct, Math.round(awayProb * 100)));

  const homeColor = sport === 'football' ? 'bg-blue-500' : 'bg-orange-500';
  const awayColor = sport === 'football' ? 'bg-sky-400/80' : 'bg-amber-400/85';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-medium">
        <span className="flex items-center gap-1.5 text-slate-200">
          <span className={`h-2 w-2 rounded-full ${homeColor}`} />
          <span>{homeLabel}</span>
          <span className="font-mono-num font-bold text-white">{homePct}%</span>
        </span>

        {sport === 'football' && (
          <span className="flex items-center gap-1 text-slate-400">
            <span>Remis</span>
            <span className="font-mono-num font-semibold text-slate-200">
              {drawPct}%
            </span>
          </span>
        )}

        <span className="flex items-center gap-1.5 text-slate-200">
          <span className="font-mono-num font-bold text-white">{awayPct}%</span>
          <span>{awayLabel}</span>
          <span className={`h-2 w-2 rounded-full ${awayColor}`} />
        </span>
      </div>

      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 p-[1px]">
        <div
          style={{ width: `${homePct}%` }}
          className={`${homeColor} h-full rounded-l-full transition-all duration-500`}
        />
        {sport === 'football' && (
          <div
            style={{ width: `${drawPct}%` }}
            className="h-full border-x border-[#090B10] bg-slate-500/80 transition-all duration-500"
          />
        )}
        <div
          style={{ width: `${awayPct}%` }}
          className={`${awayColor} h-full rounded-r-full transition-all duration-500`}
        />
      </div>
    </div>
  );
}
