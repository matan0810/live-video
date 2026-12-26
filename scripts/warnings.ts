import type { Issue } from './issues.ts';

/**
 * What the daily check tells the owner of (warn.ts measures and sends). Everything here ends
 * in a public issue, so it is made of numbers alone: these functions are handed no text of a
 * viewer's, no channel, no address and no id, and so cannot repeat one.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * What Cloudflare's free plan allows the whole account (developers.cloudflare.com, "Pricing"
 * of Workers, read 2026-12-26). Past a day's number the server refuses until midnight UTC.
 */
export const FREE = {
  requests: 100_000,
  kvReads: 100_000,
  kvWrites: 1_000,
  kvDeletes: 1_000,
  kvLists: 1_000,
  rowsRead: 5_000_000,
  rowsWritten: 100_000,
} as const;
/** The database may hold this many bytes; a full one takes nothing new. */
export const FREE_DATABASE_BYTES = 500_000_000;

export type DayUse = Record<keyof typeof FREE, number>;

const NAMES: Record<keyof typeof FREE, string> = {
  requests: 'requests',
  kvReads: 'storage reads',
  kvWrites: 'storage writes',
  kvDeletes: 'storage deletions',
  kvLists: 'storage listings',
  rowsRead: 'database reads',
  rowsWritten: 'database writes',
};
/** Told at these shares of what is free, in percent. */
const SHARES = [50, 80];

/** What was measured; a part that could not be read is left out. */
export interface Measured {
  /** Yesterday, by the server's clock (UTC). */
  use?: DayUse;
  databaseBytes?: number;
  /** Requests that failed yesterday through the server's own fault. */
  failures?: number;
  /** Reports viewers sent in the last day. */
  reports?: number;
}

export interface Warning {
  title: string;
  body: string;
  /** While its issue is open nothing more is said; once closed, not again for this many days. */
  quietDays: number;
}

const passed = (used: number, free: number) =>
  SHARES.filter((share) => used * 100 >= free * share).at(-1);

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString('en')} ${count === 1 ? one : many}`;

function dayWarnings(use: DayUse): Warning[] {
  return Object.entries(FREE).flatMap(([key, free]) => {
    const name = key as keyof typeof FREE;
    const share = passed(use[name], free);
    if (!share) return [];
    const percent = Math.floor((use[name] * 100) / free);
    return {
      title: `Usage: ${NAMES[name]} passed ${share}% of a free day`,
      body: `Yesterday used ${percent}% of what Cloudflare gives for free in a day. Past all of it the server refuses until midnight UTC.`,
      quietDays: 30,
    };
  });
}

/** Everything worth telling now; nothing at all on an ordinary day. */
export function warnings({ use, databaseBytes = 0, failures = 0, reports = 0 }: Measured) {
  const list: Warning[] = use ? dayWarnings(use) : [];
  const share = passed(databaseBytes, FREE_DATABASE_BYTES);
  if (share) {
    list.push({
      title: `Usage: the database passed ${share}% of its free size`,
      body: 'A full database takes nothing new, so no one could sign in.',
      quietDays: 365,
    });
  }
  if (failures > 0) {
    list.push({
      title: 'The server had failures',
      body: `${plural(failures, 'request', 'requests')} failed yesterday. The details are in the Worker's own log at Cloudflare. Close this issue once handled.`,
      quietDays: 0,
    });
  }
  if (reports > 0) {
    list.push({
      title: 'New reports from viewers',
      body: `${plural(reports, 'report', 'reports')} in the last day, to read in the admin area. Close this issue once read.`,
      quietDays: 0,
    });
  }
  return list;
}

/** The warnings whose issue is not open, nor was opened within their quiet days. */
export function untold(list: readonly Warning[], issues: readonly Issue[], now: number) {
  return list.filter(
    ({ title, quietDays }) =>
      !issues.some(
        (issue) =>
          issue.title === title && (issue.isOpen || now - issue.createdAt < quietDays * DAY_MS),
      ),
  );
}

const REPORT_KEY = /^report:(\d{13})-/;
/** A report's key opens with this less its time (worker/src/reports.ts). */
const LATEST_TIME = 9_999_999_999_999;

/** How many reports came in the last day, from the names of their keys: none is opened. */
export function reportsSince(keys: readonly unknown[], now: number) {
  return keys.filter((key) => {
    const time = typeof key === 'string' ? REPORT_KEY.exec(key)?.[1] : undefined;
    return time !== undefined && now - (LATEST_TIME - Number(time)) < DAY_MS;
  }).length;
}
