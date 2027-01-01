/**
 * Every limit of the server, in one place: how large, how often, how many and how long. The
 * Worker enforces them, the site reads the ones it shows or stops at, and a test
 * (limits.test.ts) holds them together, wrangler.jsonc included. What is stored, and why:
 * SECURITY.md.
 */
const MINUTE_MS = 60 * 1000;
export const DAY_MS = 24 * 60 * MINUTE_MS;
const KB = 1024;

/** The largest request body, in bytes. */
export const BODY_BYTES = {
  report: 4 * KB,
  signIn: KB,
  channels: 256 * KB,
  linkSearch: KB,
  message: 2 * KB,
  use: 256,
  sources: 64 * KB,
} as const;

/** Cloudflare's rate limiters allow one address this many requests in a minute. */
export const LIMITER_SECONDS = 60;
export const PER_MINUTE = {
  LOGIN_LIMITER: 5,
  REPORT_LIMITER: 3,
  EXTRACT_LIMITER: 10,
  NOW_PLAYING_LIMITER: 30,
  USE_LIMITER: 30,
  SOURCES_LIMITER: 20,
} as const;

/** Link searches in a real browser: ten free minutes a day, at about 25 seconds a search. */
export const BROWSER_SEARCHES = { scope: 'browser', maxRequests: 15, windowSeconds: 24 * 60 * 60 };

/** What the link finder reads of a page. */
export const PAGE = { chars: 2 * KB * KB, frames: 3, timeoutMs: 10 * 1000 } as const;

/** The longest each part of a report may be, in characters. */
export const REPORT_LIMITS = {
  channelId: 64,
  channelName: 80,
  note: 500,
  suggestedUrl: 2000,
} as const;
/** The admin is shown this many reports, the newest. */
export const REPORTS_LISTED = 200;
export const REPORT_DAYS = 90;
/** Reports from everyone together, in a day by the server's clock: each is a write to KV, of 1,000 free a day. */
export const REPORTS_PER_DAY = 200;

/** How long a person may take at Google, and then the browser to trade the code it got. */
export const SIGN_IN_MS = 10 * MINUTE_MS;
export const CODE_MS = 2 * MINUTE_MS;
export const SESSION_MS = 365 * DAY_MS;

/** An account nobody uses for this many years is deleted; the account menu says so too. */
export const IDLE_YEARS = 8;
export const IDLE_ACCOUNT_MS = IDLE_YEARS * 365.25 * DAY_MS;

/** The count of each day's failures is kept this long. */
export const FAILURE_DAYS = 30;

/** The database may hold this many bytes on the free plan; a full one takes nothing new. */
export const FREE_DATABASE_BYTES = 500_000_000;

/** The admin log: how long and how many lines it keeps, shows, and gets from one save. */
export const LOG = { days: 365, lines: 1000, shown: 100, linesPerSave: 30 } as const;

/** Counting use: at most so many a day from everyone together, and how long a day's sums stay. */
export const USE = { perDay: 5000, keepDays: 400, weekDays: 7, monthDays: 30 } as const;

/**
 * A person's own links: the longest link, server key and channel id, in characters, and how many
 * channels and links for each. The size of the request (BODY_BYTES) bounds them together.
 */
export const SOURCE_LIMITS = {
  url: 2000,
  token: 2000,
  channelId: 64,
  channels: 500,
  links: 5,
} as const;

/** The admin's message to every viewer: one line, for one of these numbers of days. */
export const MESSAGE = { chars: 120, days: [1, 3, 7, 30] } as const;
