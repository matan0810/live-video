import type { Language } from '../i18n/strings';

const DAY_MS = 24 * 60 * 60 * 1000;
const dayOf = (time: number | Date) => new Date(time).setHours(0, 0, 0, 0);

/** A time ahead as people say it: the hour today, "tomorrow" with the hour, else the date too. */
export function formatUntil(time: number, now: Date, language: Language) {
  // Rounded, since a day on which the clock changes is an hour longer or shorter.
  const days = Math.round((dayOf(time) - dayOf(now)) / DAY_MS);
  const clock = new Intl.DateTimeFormat(language, {
    timeStyle: 'short',
    dateStyle: days > 1 ? 'short' : undefined,
  }).format(time);
  if (days !== 1) return clock;
  return `${new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(1, 'day')}, ${clock}`;
}
