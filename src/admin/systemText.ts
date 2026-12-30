import { FAILURE_DAYS, FREE_DATABASE_BYTES } from '../../shared/limits';
import type { SystemStatus } from '../../shared/system';

const UNKNOWN = 'לא ידוע';
const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeStyle: 'short' });
// A day is by the server's clock, so it is read by the same one.
const dayFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeZone: 'UTC' });
const numberFormat = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 1 });
const percentFormat = new Intl.NumberFormat('he-IL', { style: 'percent' });

export const versionText = (version: string | null, at: number | null) =>
  version && at ? `${version} · ${dateFormat.format(at)}` : (version ?? UNKNOWN);

export function databaseText(bytes: number | null) {
  if (bytes === null) return UNKNOWN;
  const free = numberFormat.format(FREE_DATABASE_BYTES / 1e6);
  const share = percentFormat.format(bytes / FREE_DATABASE_BYTES);
  return `${numberFormat.format(bytes / 1e6)} מתוך ${free} מ״ב (${share})`;
}

export function failuresText({ failures, lastFailure }: SystemStatus) {
  if (failures === 0) return `אין, ב-${FAILURE_DAYS} הימים האחרונים`;
  const last = lastFailure ? `, האחרונה ב-${dayFormat.format(Date.parse(lastFailure))}` : '';
  return `${numberFormat.format(failures)} ב-${FAILURE_DAYS} הימים האחרונים${last}`;
}
