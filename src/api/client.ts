import { readSignedIn } from '../account/account';
import { parseAccount } from '../../shared/account';
import type { CatalogChannel } from '../../shared/channels/types';
import { parseLinkStatus } from '../../shared/linkStatus';
import { isRecord } from '../../shared/isRecord';
import { parseNowPlaying } from '../../shared/nowPlaying';
import type { ReportInput } from '../../shared/reports';
import { parseSiteMessage, type MessageInput } from '../../shared/siteMessage';
import { parseSystemStatus } from '../../shared/system';
import type { Use } from '../../shared/usage';
import { parseUserSources, type UserSources } from '../../shared/userSources';
import { parseSavedList, type SavedList } from '../../shared/channels/savedList';
import { parseExtractedLinks, parseLog, parseReports, parseUses } from './responses';

export type { BrowserOutcome, ExtractedLinks } from './responses';

const configuredUrl: string | undefined = import.meta.env.VITE_API_URL;

/** Base address of the Worker API, or null when the site is built without one. */
export const API_URL = configuredUrl ? configuredUrl.replace(/\/+$/, '') : null;

/** A request that has not answered by then is given up, so the page never hangs. */
const REQUEST_TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** How long a refusal for asking too often lasts, in seconds; 0 when it does not say. */
    readonly retryAfter = 0,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
  cache?: RequestCache;
}

async function request(path: string, { method = 'GET', body, token, cache }: RequestOptions = {}) {
  if (!API_URL) throw new ApiError(0, 'The API is not configured');

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    // Status 0: no answer at all (offline, blocked, or the server took too long).
    const isTimeout = error instanceof DOMException && error.name === 'TimeoutError';
    throw new ApiError(0, isTimeout ? 'timeout' : 'network');
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(data) && typeof data.error === 'string' ? data.error : '';
    const retryAfter = Number(response.headers.get('Retry-After')) || 0;
    throw new ApiError(response.status, message || `HTTP ${response.status}`, retryAfter);
  }
  return data;
}

/** An answer of the expected shape, or an error: the shape is checked, never assumed. */
function expect<T>(data: unknown, parse: (data: unknown) => T | null): T {
  const parsed = parse(data);
  if (parsed === null) throw new ApiError(0, 'malformed answer');
  return parsed;
}

/** The copy of the list that the last deploy published with the site, on the site's own host. */
export async function fetchPublishedList(): Promise<SavedList> {
  const response = await fetch(`${import.meta.env.BASE_URL}channels.json`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new ApiError(response.status, `HTTP ${response.status}`);
  return expect(await response.json(), parseSavedList);
}

/**
 * The channel list, from the Worker. `fresh` skips the browser's one-minute copy: the
 * admin area must never edit a stale list.
 */
export async function fetchSavedList({ fresh = false } = {}): Promise<SavedList> {
  const options: RequestOptions = fresh ? { cache: 'no-cache' } : {};
  return expect(await request('/channels', options), parseSavedList);
}

export async function submitReport(report: ReportInput) {
  await request('/reports', { method: 'POST', body: report });
}

/** Tells that something was used, and nothing of who or of which channel (src/usage). */
export async function sendUse(use: Use) {
  await request('/uses', { method: 'POST', body: { use } });
}

const messageIn = (data: unknown) => (isRecord(data) ? parseSiteMessage(data.message) : null);

/** The admin's message to every viewer, or null. */
export async function fetchMessage({ fresh = false } = {}) {
  return messageIn(await request('/message', fresh ? { cache: 'no-cache' } : {}));
}

export async function saveMessage(token: string, body: MessageInput) {
  return messageIn(await request('/admin/message', { method: 'PUT', body, token }));
}

export async function removeMessage(token: string) {
  return messageIn(await request('/admin/message', { method: 'DELETE', token }));
}

/** What a station plays now; null when it does not say. */
export async function fetchNowPlaying(stationId: string) {
  return parseNowPlaying(await request(`/now-playing/${encodeURIComponent(stationId)}`));
}

/** Where to sign in with Google, for the browser that holds the secret `device` is the hash of. */
export function googleSignInUrl(device: string) {
  return `${API_URL ?? ''}/auth/google?device=${device}`;
}

/** Trades the code that came back from signing in with Google for a session, once. */
export async function exchangeSignInCode(code: string, secret: string) {
  const body = { code, secret };
  return expect(await request('/auth/session', { method: 'POST', body }), readSignedIn);
}

export async function endSession(token: string) {
  await request('/auth/session', { method: 'DELETE', token });
}

/** The account a session belongs to, and whether it is an admin now. */
export async function fetchAccount(token: string) {
  return expect(await request('/me', { token }), parseAccount);
}

/** The links, and the server of their own, that the signed-in person set for themselves. */
export async function fetchSources(token: string) {
  return expect(await request('/me/sources', { token }), parseUserSources);
}

/** Saves them in place of what was there, and answers them as saved. */
export async function saveSources(token: string, body: UserSources) {
  return expect(await request('/me/sources', { method: 'PUT', body, token }), parseUserSources);
}

export async function deleteAccount(token: string) {
  await request('/me', { method: 'DELETE', token });
}

/**
 * Saves the list and answers it as saved. `base` is when the list it was made from was saved:
 * when a newer one is there by now the Worker refuses (409). Left out, it saves over anything.
 */
export async function saveChannels(
  token: string,
  channels: readonly CatalogChannel[],
  base?: string | null,
): Promise<SavedList> {
  const options = { method: 'PUT', body: { channels, base }, token };
  return expect(await request('/admin/channels', options), parseSavedList);
}

export async function fetchReports(token: string) {
  return expect(await request('/admin/reports', { token }), parseReports);
}

export async function deleteReport(token: string, reportId: string) {
  const path = `/admin/reports/${encodeURIComponent(reportId)}`;
  return expect(await request(path, { method: 'DELETE', token }), parseReports);
}

/** What was done in the admin area, newest first. */
export async function fetchAdminLog(token: string) {
  return expect(await request('/admin/log', { token }), parseLog);
}

/** On how many devices the site was used, in sums. */
export async function fetchUses(token: string) {
  return expect(await request('/admin/uses', { token }), parseUses);
}

/** How the server is doing. */
export async function fetchSystem(token: string) {
  const data = await request('/admin/system', { token });
  return isRecord(data) ? parseSystemStatus(data.system) : null;
}

/** Asks the Worker to find stream links on a web page (and the players it embeds). */
export async function extractStreamLinks(token: string, url: string) {
  return expect(
    await request('/admin/extract', { method: 'POST', body: { url }, token }),
    parseExtractedLinks,
  );
}

/** The latest daily link check, validated; null before the first run or if malformed. */
export async function fetchLinkStatus(token: string) {
  const data = await request('/admin/link-status', { token });
  return isRecord(data) ? parseLinkStatus(data.status) : null;
}
