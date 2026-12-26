import { parseLinkStatus } from '../../shared/linkStatus';
import { hasNowPlaying } from '../../shared/nowPlaying';
import { parseReportInput } from '../../shared/reports';
import { requireAdmin } from './admins';
import { getChannels, saveChannels } from './channels';
import { cleanUp } from './cleanup';
import { finishGoogleSignIn, startGoogleSignIn } from './googleSignIn';
import { KV_KEYS, type Env } from './env';
import { corsHeaders, HttpError, json, readJson } from './http';
import { extractStreams } from './linkFinder';
import { enforceBurstLimit } from './rateLimit';
import { readNowPlaying } from './nowPlaying';
import { deleteMe, readMe } from './me';
import { addReport, isReportId, listReports as readReports, removeReport } from './reports';
import { endSession, startSession } from './session';

const MAX_REPORT_BYTES = 4 * 1024;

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

  if (request.method === 'GET' && pathname === '/auth/google/callback') {
    return finishGoogleSignIn(request, env);
  }

  if (third === '') {
    switch (endpoint) {
      case 'GET /channels':
        return getChannels(env);
      case 'POST /reports':
        return createReport(request, env);
      case 'GET /auth/google':
        return startGoogleSignIn(request, env);
      case 'POST /auth/session':
        return startSession(request, env);
      case 'DELETE /auth/session':
        return endSession(request, env);
      case 'GET /me':
        return readMe(request, env);
      case 'DELETE /me':
        return deleteMe(request, env);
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
  // The cron of wrangler.jsonc: deletions that must happen on time, not on a request.
  async scheduled(_event, env): Promise<void> {
    await cleanUp(env.DB);
  },
} satisfies ExportedHandler<Env>;
