import { withoutUnsafeCharacters } from './cleanText';
import { isRecord } from './isRecord';
import { MESSAGE } from './limits';

/** One line from the site's admin to every viewer, until its time is over. */
export interface SiteMessage {
  he: string;
  /** For whoever reads the site in another language; null: they get the Hebrew. */
  en: string | null;
  until: number;
}

/** What the admin sends: the server works out the end by its own clock. */
export interface MessageInput {
  he: string;
  en: string | null;
  days: number;
}
export const MESSAGE_FIELDS = ['he', 'en', 'days'] as const;

/** The line cleaned; empty for no line, undefined for one that is not text or is too long. */
function line(value: unknown): string | undefined {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return undefined;
  const cleaned = withoutUnsafeCharacters(value);
  return cleaned.length <= MESSAGE.chars ? cleaned : undefined;
}

export function parseMessageInput(data: unknown): MessageInput | null {
  if (!isRecord(data)) return null;
  const he = line(data.he);
  const en = line(data.en);
  const days = MESSAGE.days.find((choice) => choice === data.days);
  return he && en !== undefined && days ? { he, en: en || null, days } : null;
}

export function parseSiteMessage(data: unknown): SiteMessage | null {
  if (!isRecord(data)) return null;
  const he = line(data.he);
  const { until } = data;
  if (!he || typeof until !== 'number' || !Number.isFinite(until)) return null;
  return { he, en: line(data.en) || null, until };
}
