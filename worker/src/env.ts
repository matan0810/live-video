import type { Sql } from './sql';

export interface Env {
  /** Stores the channel list, viewer reports and the long-window rate-limit counters. */
  KV: KVNamespace;
  /** Accounts and sessions, in D1 (worker/migrations). */
  DB: Sql;
  /** Google's client, two secrets; without them no one can sign in. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /**
   * The key every stored hash of an id, a token or an address is made with: a secret the
   * deploy creates once and never replaces, since a new one would orphan every account.
   */
  ACCOUNT_PEPPER?: string;
  /** The admins' account codes, separated by commas. Not a secret: a code opens nothing. */
  ADMIN_USERS?: string;
  /** The version in package.json and the time (ms) of the deploy, which sets both. */
  VERSION?: string;
  DEPLOYED_AT?: string;
  /** The site's address, where signing in with Google returns to. */
  SITE_URL: string;
  /** Comma-separated origins allowed to call the API from a browser. */
  ALLOWED_ORIGINS: string;
  /**
   * Cloudflare Browser Run (formerly Browser Rendering), used by the link finder for players that fetch their
   * stream address only at run time. Optional: without it the finder scans pages only.
   */
  BROWSER?: Fetcher;
  /** Cloudflare rate limiters (per address, per minute); see wrangler.jsonc. */
  LOGIN_LIMITER: RateLimit;
  REPORT_LIMITER: RateLimit;
  EXTRACT_LIMITER: RateLimit;
  NOW_PLAYING_LIMITER: RateLimit;
  USE_LIMITER: RateLimit;
  SOURCES_LIMITER: RateLimit;
}

export const KV_KEYS = {
  /** The site's channel list, the only one there is. */
  channels: 'channels',
  previousChannels: 'channels:previous',
  /** The latest daily link check, written by the Check links workflow (shared/linkStatus.ts). */
  linkStatus: 'links:status',
} as const;
