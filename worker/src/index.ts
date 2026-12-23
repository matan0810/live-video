import { parseChannels } from '../../shared/channels/parseChannels';
import { isHttpsUrl } from '../../shared/channels/url';
import { isRecord } from '../../shared/isRecord';
import { parseLinkStatus } from '../../shared/linkStatus';
import { hasNowPlaying } from '../../shared/nowPlaying';
import { parseReportInput } from '../../shared/reports';
import { findIframes, findStreamLinks, type FoundLink } from '../../shared/streamLinks';
import { captureStreamRequests } from './browserCapture';
import { startCloudflareSession } from './cloudflareBrowser';
import { createSessionToken, exchangeSignInCode, isCorrectPassword, requireAdmin } from './auth';
import { finishGoogleSignIn, startGoogleSignIn } from './googleSignIn';
import { KV_KEYS, type Env } from './env';
import { corsHeaders, HttpError, json, readJson } from './http';
import { enforceBurstLimit, enforceWindowLimit } from './rateLimit';
import { readNowPlaying } from './nowPlaying';
import { addReport, isReportId, listReports as readReports, removeReport } from './reports';

const MAX_REPORT_BYTES = 4 * 1024;
const MAX_CHANNELS_BYTES = 256 * 1024;
const MAX_LOGIN_BYTES = 1024;

/** On top of the per-minute limit, which alone would allow too many password guesses. */
const LOGIN_LIMIT = { scope: 'login', maxRequests: 5, windowSeconds: 15 * 60 };
/** The free plan allows 10 browser minutes a day; at ~25 s a search this keeps well inside it. */
const BROWSER_LIMIT = { scope: 'browser', maxRequests: 15, windowSeconds: 24 * 60 * 60 };
const MAX_EXTRACT_BYTES = 1024;
const MAX_PAGE_CHARS = 2 * 1024 * 1024;
const MAX_IFRAMES = 3;
const PAGE_TIMEOUT_MS = 10_000;
const PAGE_HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; OnAir link finder)' };

async function getChannels(env: Env) {
  const saved = await env.KV.getWithMetadata<unknown, { savedAt?: string }>(
    KV_KEYS.channels,
    'json',
  );
  return json({ channels: saved.value, savedAt: saved.metadata?.savedAt ?? null }, 200, {
    'Cache-Control': 'public, max-age=60',
  });
}

async function saveChannels(request: Request, env: Env) {
  await requireAdmin(request, env);
  const body = await readJson(request, MAX_CHANNELS_BYTES);
  let channels;
  try {
    channels = parseChannels(isRecord(body) ? body.channels : null);
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : 'Invalid channel list');
  }
  // This is the only list there is: a mistake must not leave viewers with nothing.
  if (channels.length === 0) throw new HttpError(400, 'The channel list cannot be empty');

  const previous = await env.KV.get(KV_KEYS.channels);
  if (previous) await env.KV.put(KV_KEYS.previousChannels, previous);
  const savedAt = new Date().toISOString();
  // The time is kept with the list itself, so the two can never disagree.
  await env.KV.put(KV_KEYS.channels, JSON.stringify(channels), { metadata: { savedAt } });
  return json({ channels, savedAt });
}

async function login(request: Request, env: Env) {
  await enforceBurstLimit(request, env, env.LOGIN_LIMITER, 'login');
  await enforceWindowLimit(request, env, LOGIN_LIMIT);
  const body = await readJson(request, MAX_LOGIN_BYTES);
  const password = typeof body === 'object' && body !== null && 'password' in body && body.password;
  if (!(await isCorrectPassword(env, password))) throw new HttpError(401, 'Wrong password');
  return json({ token: await createSessionToken(env) });
}

/** The site trades the code it got back from signing in with Google for a session. */
async function createGoogleSession(request: Request, env: Env) {
  await enforceBurstLimit(request, env, env.LOGIN_LIMITER, 'session');
  const body = await readJson(request, MAX_LOGIN_BYTES);
  return json({ token: await exchangeSignInCode(env, isRecord(body) ? body.code : null) });
}

async function createReport(request: Request, env: Env) {
  await enforceBurstLimit(request, env, env.REPORT_LIMITER, 'report');
  const input = parseReportInput(await readJson(request, MAX_REPORT_BYTES));
  if (!input) throw new HttpError(400, 'Invalid report');
  await addReport(env, input);
  return json({ ok: true }, 201);
}

async function listReports(request: Request, env: Env) {
  await requireAdmin(request, env);
  return json({ reports: await readReports(env) });
}

/** The latest daily link check, for the admin's status board; null before the first run. */
async function getLinkStatus(request: Request, env: Env) {
  await requireAdmin(request, env);
  return json({ status: parseLinkStatus(await env.KV.get(KV_KEYS.linkStatus, 'json')) });
}

async function deleteReport(request: Request, env: Env, reportId: string) {
  await requireAdmin(request, env);
  if (!isReportId(reportId)) throw new HttpError(404, 'Not found');
  return json({ reports: await removeReport(env, reportId) });
}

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
async function extractStreams(request: Request, env: Env) {
  await requireAdmin(request, env);
  await enforceBurstLimit(request, env, env.EXTRACT_LIMITER, 'extract');
  const body = await readJson(request, MAX_EXTRACT_BYTES);
  const url = typeof body === 'object' && body !== null && 'url' in body ? body.url : null;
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

/** What a listed radio station plays now. The answer is kept a moment by the browser. */
async function getNowPlaying(request: Request, env: Env, stationId: string) {
  if (!hasNowPlaying(stationId)) throw new HttpError(404, 'Not found');
  await enforceBurstLimit(request, env, env.NOW_PLAYING_LIMITER, 'now-playing');
  return json({ nowPlaying: await readNowPlaying(stationId, env) }, 200, {
    'Cache-Control': 'public, max-age=15',
  });
}

function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const [, first = '', second = '', third = ''] = pathname.split('/');
  if (request.method === 'GET' && first === 'now-playing' && third === '') {
    return getNowPlaying(request, env, second);
  }
  const endpoint = `${request.method} /${[first, second].filter(Boolean).join('/')}`;

  if (request.method === 'GET' && first === 'auth' && second === 'google') {
    if (third === 'start') return startGoogleSignIn(request, env);
    if (third === 'callback') return finishGoogleSignIn(request, env);
  }

  if (third === '') {
    switch (endpoint) {
      case 'GET /channels':
        return getChannels(env);
      case 'POST /reports':
        return createReport(request, env);
      case 'POST /admin/login':
        return login(request, env);
      case 'POST /admin/session':
        return createGoogleSession(request, env);
      case 'PUT /admin/channels':
        return saveChannels(request, env);
      case 'GET /admin/reports':
        return listReports(request, env);
      case 'GET /admin/link-status':
        return getLinkStatus(request, env);
      case 'POST /admin/extract':
        return extractStreams(request, env);
    }
  }
  if (endpoint === 'DELETE /admin/reports' && third) return deleteReport(request, env, third);

  throw new HttpError(404, 'Not found');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const startedAt = Date.now();
    let response: Response;
    try {
      response = await route(request, env);
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error);
      response =
        error instanceof HttpError
          ? json({ error: error.message }, error.status)
          : json({ error: 'Internal error' }, 500);
    }

    for (const [name, value] of Object.entries(cors)) response.headers.set(name, value);
    response.headers.set('X-Content-Type-Options', 'nosniff');
    // Method, path and outcome only: no address, token, query or body is logged.
    console.log(
      `${request.method} ${new URL(request.url).pathname} ${response.status} ${Date.now() - startedAt}ms`,
    );
    return response;
  },
} satisfies ExportedHandler<Env>;
