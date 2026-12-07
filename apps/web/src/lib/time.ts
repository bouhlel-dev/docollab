const formatterCache = new Map<string, Intl.RelativeTimeFormat>();

function relativeFormatter(locale: string): Intl.RelativeTimeFormat {
  let formatter = formatterCache.get(locale);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'long' });
    formatterCache.set(locale, formatter);
  }
  return formatter;
}

const UNITS: Array<{ unit: Intl.RelativeTimeFormatUnit; ms: number }> = [
  { unit: 'year', ms: 365 * 24 * 60 * 60 * 1000 },
  { unit: 'month', ms: 30 * 24 * 60 * 60 * 1000 },
  { unit: 'week', ms: 7 * 24 * 60 * 60 * 1000 },
  { unit: 'day', ms: 24 * 60 * 60 * 1000 },
  { unit: 'hour', ms: 60 * 60 * 1000 },
  { unit: 'minute', ms: 60 * 1000 },
  { unit: 'second', ms: 1000 },
];

export function formatRelativeTime(isoDate: string, locale = 'en'): string {
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return '';
  const delta = then - Date.now();
  const absolute = Math.abs(delta);
  const formatter = relativeFormatter(locale);

  for (const { unit, ms } of UNITS) {
    if (absolute >= ms || unit === 'second') {
      const value = Math.round(delta / ms);
      return formatter.format(value, unit);
    }
  }
  return formatter.format(0, 'second');
}

export function formatDateTime(isoDate: string, locale = 'en'): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoDate));
}
