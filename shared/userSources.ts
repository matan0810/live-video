import { ID_PATTERN } from './channels/parseChannels';
import { isHttpsUrl } from './channels/url';
import { isRecord } from './isRecord';
import { SOURCE_LIMITS } from './limits';

/** Links in place of the list's own, by channel. */
export type Overrides = Readonly<Record<string, readonly string[]>>;

/** What a signed-in person set for themselves. */
export interface UserSources {
  overrides: Overrides;
  /** A server of theirs that gives links too (src/sources/provider.ts), and the key it asks for. */
  providerUrl: string | null;
  providerToken: string | null;
}
export const USER_SOURCES_FIELDS = ['overrides', 'providerUrl', 'providerToken'] as const;

export const NO_SOURCES: UserSources = { overrides: {}, providerUrl: null, providerToken: null };

/** What may stand in a request's header, and nothing that could start another. */
const TOKEN = /^[\x21-\x7e]+$/;

/** A link that can be played, or null. */
export function parseSourceUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  return isHttpsUrl(url) && url.length <= SOURCE_LIMITS.url ? url : null;
}

/** Links by channel: one that is wrong refuses them all. */
export function parseOverrides(data: unknown): Overrides | null {
  if (!isRecord(data)) return null;
  const entries = Object.entries(data);
  if (entries.length > SOURCE_LIMITS.channels) return null;
  const overrides: [string, string[]][] = [];
  for (const [id, links] of entries) {
    if (!ID_PATTERN.test(id) || id.length > SOURCE_LIMITS.channelId) return null;
    if (!Array.isArray(links) || links.length === 0 || links.length > SOURCE_LIMITS.links) {
      return null;
    }
    const urls = links.map(parseSourceUrl).filter((url) => url !== null);
    if (urls.length !== links.length) return null;
    overrides.push([id, [...new Set(urls)]]);
  }
  return Object.fromEntries(overrides);
}

/**
 * The address of a person's server, as it is kept: without the slash at its end, since a path
 * is added to it, and so with no query either. Null when it is not one.
 */
export function parseProviderUrl(value: unknown): string | null {
  const url = parseSourceUrl(value);
  if (url === null) return null;
  const { origin, pathname, search, hash, username, password } = new URL(url);
  return search || hash || username || password ? null : origin + pathname.replace(/\/+$/, '');
}

export function parseProviderToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const token = value.trim();
  return TOKEN.test(token) && token.length <= SOURCE_LIMITS.token ? token : null;
}

const isLeftOut = (value: unknown) => value === undefined || value === null;

/** Both what the site sends and what the Worker answers; a key with no server is refused. */
export function parseUserSources(data: unknown): UserSources | null {
  if (!isRecord(data)) return null;
  const overrides = parseOverrides(data.overrides);
  const providerUrl = parseProviderUrl(data.providerUrl);
  const providerToken = parseProviderToken(data.providerToken);
  const isWrong =
    overrides === null ||
    (providerUrl === null && !isLeftOut(data.providerUrl)) ||
    (providerToken === null && !isLeftOut(data.providerToken)) ||
    (providerToken !== null && providerUrl === null);
  return isWrong ? null : { overrides, providerUrl, providerToken };
}

/** The links of one channel; none for a name that only every object has. */
export function linksFor(overrides: Overrides, channelId: string): readonly string[] {
  return Object.hasOwn(overrides, channelId) ? (overrides[channelId] ?? []) : [];
}

/** The links with one channel's replaced, or with null taken off. */
export function withLink(overrides: Overrides, channelId: string, url: string | null): Overrides {
  const others = Object.entries(overrides).filter(([id]) => id !== channelId);
  return Object.fromEntries(url ? [...others, [channelId, [url]]] : others);
}
