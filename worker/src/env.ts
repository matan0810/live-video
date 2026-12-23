export interface Env {
  /** Stores the channel list, viewer reports and the long-window rate-limit counters. */
  KV: KVNamespace;
  /** Secret. Signs an admin in without Google, and salts the rate limits' address hashes. */
  ADMIN_PASSWORD: string;
  /** Secrets for signing in with Google; without all three only the password works. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** The Google accounts that are admins, separated by commas, spaces or lines. */
  ADMIN_EMAILS?: string;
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
}

export const KV_KEYS = {
  /** The site's channel list, the only one there is. */
  channels: 'channels',
  previousChannels: 'channels:previous',
  /** The latest daily link check, written by the Check links workflow (shared/linkStatus.ts). */
  linkStatus: 'links:status',
} as const;
