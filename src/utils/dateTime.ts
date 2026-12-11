import { TimeframeFilter } from '../types/sports';

const GERMAN_TZ = 'Europe/Berlin';

/**
 * Formats an ISO timestamp into German local date & time (MEZ / MESZ).
 */
export function formatGermanDateTime(isoString: string): {
  dateLabel: string;
  timeLabel: string;
  weekdayShort: string;
  relativeDay: string;
} {
  const date = new Date(isoString);

  const timeFormatter = new Intl.DateTimeFormat('de-DE', {
    timeZone: GERMAN_TZ,
    hour: '2-digit',
    minute: '2-digit',
  });

  const dateFormatter = new Intl.DateTimeFormat('de-DE', {
    timeZone: GERMAN_TZ,
    day: '2-digit',
    month: '2-digit',
  });

  const weekdayFormatter = new Intl.DateTimeFormat('de-DE', {
    timeZone: GERMAN_TZ,
    weekday: 'short',
  });

  const tzPart = new Intl.DateTimeFormat('de-DE', {
    timeZone: GERMAN_TZ,
    timeZoneName: 'short',
  })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName')?.value;

  const tzLabel = tzPart === 'MESZ' ? 'MESZ' : 'MEZ';
  const dayDiff = getBerlinDayDifference(date, new Date());

  let relativeDay = `${weekdayFormatter.format(date)}, ${dateFormatter.format(date)}`;
  if (dayDiff === 0) relativeDay = 'Heute';
  else if (dayDiff === 1) relativeDay = 'Morgen';

  return {
    dateLabel: dateFormatter.format(date),
    timeLabel: `${timeFormatter.format(date)} ${tzLabel}`,
    weekdayShort: weekdayFormatter.format(date),
    relativeDay,
  };
}

function getBerlinDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: GERMAN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getBerlinDayDifference(target: Date, base: Date): number {
  const tKey = getBerlinDateKey(target);
  const bKey = getBerlinDateKey(base);
  const tUtc = Date.parse(`${tKey}T00:00:00Z`);
  const bUtc = Date.parse(`${bKey}T00:00:00Z`);
  return Math.round((tUtc - bUtc) / (1000 * 60 * 60 * 24));
}

export function matchesTimeframe(isoString: string, filter: TimeframeFilter): boolean {
  if (filter === 'all') return true;
  const diff = getBerlinDayDifference(new Date(isoString), new Date());
  if (filter === 'today') return diff === 0;
  if (filter === 'tomorrow') return diff === 1;
  if (filter === 'week') return diff >= 0 && diff <= 7;
  return true;
}

/**
 * Helper to create an ISO string offset by `daysFromNow` at a given Berlin hour & minute.
 */
export function createBerlinDateIso(
  daysFromNow: number,
  berlinHour: number,
  berlinMinute: number
): string {
  const now = new Date();
  const baseKey = getBerlinDateKey(now);
  const baseMidnightUtc = new Date(`${baseKey}T00:00:00Z`);
  baseMidnightUtc.setUTCDate(baseMidnightUtc.getUTCDate() + daysFromNow);

  // Determine Berlin UTC offset for that date (typically +1 MEZ or +2 MESZ)
  const sampleDate = new Date(baseMidnightUtc.getTime() + 12 * 3600 * 1000);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: GERMAN_TZ,
    timeZoneName: 'shortOffset',
  }).formatToParts(sampleDate);
  const offsetStr = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+1';
  const match = offsetStr.match(/GMT([+-]\d+)/);
  const offsetHours = match ? parseInt(match[1], 10) : 1;

  const utcMs =
    baseMidnightUtc.getTime() +
    (berlinHour - offsetHours) * 3600 * 1000 +
    berlinMinute * 60 * 1000;

  return new Date(utcMs).toISOString();
}
