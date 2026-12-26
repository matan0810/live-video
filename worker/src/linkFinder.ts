import { isHttpsUrl } from '../../shared/channels/url';
import { isRecord } from '../../shared/isRecord';
import { findIframes, findStreamLinks, type FoundLink } from '../../shared/streamLinks';
import { requireAdmin } from './admins';
import { captureStreamRequests } from './browserCapture';
import { startCloudflareSession } from './cloudflareBrowser';
import type { Env } from './env';
import { HttpError, json, readJson } from './http';
import { enforceBurstLimit, enforceWindowLimit } from './rateLimit';

/** The free plan allows 10 browser minutes a day; at ~25 s a search this keeps well inside it. */
const BROWSER_LIMIT = { scope: 'browser', maxRequests: 15, windowSeconds: 24 * 60 * 60 };
const MAX_EXTRACT_BYTES = 1024;
const MAX_PAGE_CHARS = 2 * 1024 * 1024;
const MAX_IFRAMES = 3;
const PAGE_TIMEOUT_MS = 10_000;
const PAGE_HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; OnAir link finder)' };

/** Downloads a page as text, giving up on slow pages and cutting oversized ones. */
async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: PAGE_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return (await response.text()).slice(0, MAX_PAGE_CHARS);
  } catch {
    return null;
  }
}

type BrowserOutcome = 'not-needed' | 'used' | 'unavailable' | 'limit-reached' | 'failed';

/** Opens the page in a real browser and records the playlists its player requests. */
async function captureWithBrowser(
  request: Request,
  env: Env,
  url: string,
): Promise<{ links: FoundLink[]; outcome: BrowserOutcome }> {
  const binding = env.BROWSER;
  if (!binding) return { links: [], outcome: 'unavailable' };
  try {
    await enforceWindowLimit(request, env, BROWSER_LIMIT);
  } catch {
    return { links: [], outcome: 'limit-reached' };
  }
  try {
    const urls = await captureStreamRequests(() => startCloudflareSession(binding), url);
    return { links: urls.map((link) => ({ url: link, source: 'browser' })), outcome: 'used' };
  } catch (error) {
    console.error('Browser capture failed', error);
    return { links: [], outcome: 'failed' };
  }
}

/**
 * Finds stream links for a channel's web page, in stages, stopping at the first that finds
 * something: the page source, then the players it embeds (one level of iframes), then a
 * real browser that plays the page and records what the player requests.
 */
export async function extractStreams(request: Request, env: Env) {
  await requireAdmin(request, env);
  await enforceBurstLimit(request, env, env.EXTRACT_LIMITER, 'extract');
  const body = await readJson(request, MAX_EXTRACT_BYTES);
  const url = isRecord(body) ? body.url : null;
  if (!isHttpsUrl(url)) throw new HttpError(400, 'The page address must be an https URL');

  const page = await fetchPage(url);
  const links: FoundLink[] =
    page === null ? [] : findStreamLinks(page, url).map((link) => ({ url: link, source: 'page' }));
  const iframes = page === null ? [] : findIframes(page, url).slice(0, MAX_IFRAMES);
  for (const frame of iframes) {
    const framePage = await fetchPage(frame);
    if (framePage === null) continue;
    links.push(
      ...findStreamLinks(framePage, frame).map((link) => ({ url: link, source: 'frame' as const })),
    );
  }

  // Pages that block plain requests (page === null) may still open in a real browser.
  let browser: BrowserOutcome = 'not-needed';
  if (links.length === 0) {
    const captured = await captureWithBrowser(request, env, url);
    links.push(...captured.links);
    browser = captured.outcome;
  }
  if (page === null && links.length === 0) throw new HttpError(502, 'Could not load the page');

  const unique = links.filter(
    (link, index) => links.findIndex((other) => other.url === link.url) === index,
  );
  return json({ links: unique, pagesScanned: (page === null ? 0 : 1) + iframes.length, browser });
}
