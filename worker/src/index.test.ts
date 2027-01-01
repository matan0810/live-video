import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_MS, FAILURE_DAYS, MESSAGE, REPORTS_PER_DAY, USE } from '../../shared/limits';
import { signedIn } from '../test/account';
import { testDatabase } from '../test/sqlite';
import { cleanUp } from './cleanup';
import type { Env } from './env';
import worker from './index';
import { enforceWindowLimit } from './rateLimit';
import { first } from './sql';

const capture = vi.hoisted(() => ({ urls: [] as string[], calls: 0 }));
vi.mock('./cloudflareBrowser', () => ({
  startCloudflareSession: async () => ({
    async open(_url: string, onRequest: (url: string) => void) {
      capture.calls += 1;
      for (const url of capture.urls) onRequest(url);
    },
    async tryPlay() {
      // The fake page needs no nudge.
    },
    async close() {
      // Nothing to release.
    },
  }),
}));

const ORIGIN = 'https://site.example';

/** The small part of KV the worker uses, backed by a Map. */
function createFakeKv() {
  const store = new Map<string, string>();
  const metadata = new Map<string, unknown>();
  return {
    store,
    get: async (key: string, type?: string) => {
      const value = store.get(key) ?? null;
      return value !== null && type === 'json' ? JSON.parse(value) : value;
    },
    getWithMetadata: async (key: string) => ({
      value: store.get(key) ?? null,
      metadata: metadata.get(key) ?? null,
    }),
    put: async (key: string, value: string, options?: { metadata?: unknown }) => {
      store.set(key, value);
      metadata.set(key, options?.metadata);
    },
    delete: async (key: string) => void store.delete(key),
    list: async ({ prefix = '', limit = 1000 }: { prefix?: string; limit?: number }) => ({
      keys: [...store.keys()]
        .filter((name) => name.startsWith(prefix))
        .sort()
        .slice(0, limit)
        .map((name) => ({ name })),
    }),
  };
}

/** Cloudflare's per-minute rate limiter, counting in memory like the real one. */
function createFakeLimiter(limit: number) {
  const counts = new Map<string, number>();
  return {
    limit: async ({ key }: { key: string }) => {
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return { success: count <= limit };
    },
  };
}

let kv: ReturnType<typeof createFakeKv>;
let env: Env;

beforeEach(() => {
  kv = createFakeKv();
  env = {
    KV: kv as unknown as Env['KV'],
    DB: testDatabase(),
    GOOGLE_CLIENT_ID: 'client',
    GOOGLE_CLIENT_SECRET: 'client secret',
    ACCOUNT_PEPPER: 'test-pepper-0123456789abcdef0123456789',
    ALLOWED_ORIGINS: ORIGIN,
    SITE_URL: `${ORIGIN}/`,
    LOGIN_LIMITER: createFakeLimiter(5),
    REPORT_LIMITER: createFakeLimiter(3),
    EXTRACT_LIMITER: createFakeLimiter(10),
    NOW_PLAYING_LIMITER: createFakeLimiter(2),
    USE_LIMITER: createFakeLimiter(30),
    SOURCES_LIMITER: createFakeLimiter(20),
  };
});

function call(method: string, path: string, options: { body?: unknown; token?: string } = {}) {
  const headers: Record<string, string> = { Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.7' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const hasBody = method !== 'GET' && options.body !== undefined;
  const body = hasBody ? JSON.stringify(options.body) : undefined;
  if (hasBody) headers['Content-Type'] = 'application/json';
  return worker.fetch(new Request(`https://api.example${path}`, { method, headers, body }), env);
}

/** An admin's session. */
async function signIn() {
  const { token, code } = await signedIn(env, 'owner');
  env.ADMIN_USERS = code;
  return token;
}

const channel = {
  id: 'demo',
  name: 'Demo',
  short: 'D',
  group: 'world',
  sources: ['https://a.example/live.m3u8'],
};
const report = { channelId: 'demo', channelName: 'Demo', reason: 'not-working' };

describe('request bodies', () => {
  it.each(['text/plain', 'application/x-www-form-urlencoded', ''])(
    'are refused unless declared as JSON (%s)',
    async (type) => {
      const request = new Request('https://api.example/reports', {
        method: 'POST',
        headers: { Origin: ORIGIN, ...(type && { 'Content-Type': type }) },
        // Bytes, so that no type is declared by itself.
        body: new TextEncoder().encode(JSON.stringify(report)),
      });
      expect((await worker.fetch(request, env)).status).toBe(415);
      expect([...kv.store.keys()]).toEqual([]);
    },
  );

  it('are accepted with a charset on the type', async () => {
    const request = new Request('https://api.example/reports', {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'Application/JSON; charset=utf-8' },
      body: JSON.stringify(report),
    });
    expect((await worker.fetch(request, env)).status).toBe(201);
  });
});

describe('CORS', () => {
  it('allows a listed origin', async () => {
    const response = await call('GET', '/channels');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('gives no CORS headers to other origins', async () => {
    const request = new Request('https://api.example/channels', {
      headers: { Origin: 'https://evil.example' },
    });
    const response = await worker.fetch(request, env);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});

describe('a field the server does not know', () => {
  it('is refused, whatever else is right, without saying what it held', async () => {
    const token = await signIn();
    const extra = { surprise: 'kept to ourselves' };
    const requests: [string, string, object][] = [
      ['POST', '/reports', { ...report, ...extra }],
      ['POST', '/auth/session', { code: 'c', secret: 's', ...extra }],
      ['PUT', '/admin/channels', { channels: [channel], ...extra }],
      ['PUT', '/admin/channels', { channels: [{ ...channel, ...extra }] }],
      ['POST', '/admin/extract', { url: 'https://tv.example/live', ...extra }],
      ['PUT', '/me/sources', { overrides: {}, ...extra }],
    ];
    for (const [method, path, body] of requests) {
      const response = await call(method, path, { body, token });
      expect(response.status, path).toBe(400);
      expect(await response.json(), path).toEqual({ error: 'Unknown field' });
    }
    expect(kv.store.size).toBe(0);
  });

  it('is nothing the site sends: every field of the full list is known', async () => {
    const channels: unknown = JSON.parse(
      readFileSync(new URL('../../tests/fixtures/channels.json', import.meta.url), 'utf8'),
    );
    const body = { channels, base: null };
    const response = await call('PUT', '/admin/channels', { body, token: await signIn() });
    expect(response.status).toBe(200);
  });
});

describe('too many requests', () => {
  it('are told when to try again, where the site can read it', async () => {
    for (let count = 0; count < 3; count += 1) await call('POST', '/reports', { body: report });
    const refused = await call('POST', '/reports', { body: report });
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBe('60');
    expect(refused.headers.get('Access-Control-Expose-Headers')).toContain('Retry-After');
  });

  it('say so for a limit over a day too', async () => {
    const request = new Request('https://api.example/');
    const limit = { scope: 'day', maxRequests: 1, windowSeconds: 86_400 };
    await enforceWindowLimit(request, env, limit);
    await expect(enforceWindowLimit(request, env, limit)).rejects.toMatchObject({
      status: 429,
      headers: { 'Retry-After': '86400' },
    });
  });
});

describe('health', () => {
  it('is well only with a database and a channel list, and tells nothing more', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await call('GET', '/health')).status).toBe(500);
    await call('PUT', '/admin/channels', { body: { channels: [channel] }, token: await signIn() });
    const response = await call('GET', '/health');
    expect([response.status, await response.json()]).toEqual([200, { ok: true }]);
    vi.restoreAllMocks();
  });
});

describe('failures', () => {
  afterEach(() => vi.restoreAllMocks());
  const counted = async () =>
    first(env.DB.prepare('SELECT COUNT(*) AS days, SUM(count) AS n FROM failures'));

  it('of the server are counted by day; a refusal is not one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(env.KV, 'getWithMetadata').mockRejectedValue(new Error('KV is down'));
    expect((await call('GET', '/channels')).status).toBe(500);
    expect((await call('GET', '/channels')).status).toBe(500);
    expect((await call('GET', '/nope')).status).toBe(404);
    expect(await counted()).toMatchObject({ days: 1, n: 2 });
    await cleanUp(env, Date.now() + (FAILURE_DAYS + 1) * DAY_MS);
    expect(await counted()).toMatchObject({ days: 0 });
  });

  it('are still answered when they cannot be counted', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(env.KV, 'getWithMetadata').mockRejectedValue(new Error('KV is down'));
    vi.spyOn(env.DB, 'prepare').mockImplementation(() => {
      throw new Error('D1 is down');
    });
    expect((await call('GET', '/channels')).status).toBe(500);
  });
});

describe('now playing', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('answers for a listed station, and says when nothing is known', async () => {
    vi.stubGlobal('fetch', async () => new Response('<BroadcastMonitor />'));
    const response = await call('GET', '/now-playing/radio-galgalatz');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ nowPlaying: null });
  });

  it('refuses any other station without fetching anything', async () => {
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    for (const id of ['radio-kan-bet', 'constructor', 'https%3A%2F%2Fevil.example']) {
      expect((await call('GET', `/now-playing/${id}`)).status).toBe(404);
    }
    expect(fetched).not.toHaveBeenCalled();
  });

  it('limits how often one address may ask', async () => {
    vi.stubGlobal('fetch', async () => new Response('<BroadcastMonitor />'));
    await call('GET', '/now-playing/radio-galgalatz');
    await call('GET', '/now-playing/radio-galgalatz');
    expect((await call('GET', '/now-playing/radio-galgalatz')).status).toBe(429);
  });
});

describe('admin endpoints', () => {
  it.each([
    ['PUT', '/admin/channels'],
    ['GET', '/admin/reports'],
    ['GET', '/admin/link-status'],
    ['GET', '/admin/log'],
    ['GET', '/admin/uses'],
    ['GET', '/admin/system'],
    ['PUT', '/admin/message'],
    ['DELETE', '/admin/message'],
    ['POST', '/admin/extract'],
    ['DELETE', '/admin/reports/some-id'],
  ])('%s %s requires an admin', async (method, path) => {
    expect((await call(method, path, { body: [] })).status).toBe(401);
    const forged = 'x'.repeat(43);
    expect((await call(method, path, { body: [], token: forged })).status).toBe(401);
    const viewer = await signedIn(env, 'viewer');
    await signIn();
    expect((await call(method, path, { body: [], token: viewer.token })).status).toBe(403);
  });
});

describe('the state of the system', () => {
  it('is the version, the size of the database and the failures, in numbers', async () => {
    const token = await signIn();
    const read = async () => (await call('GET', '/admin/system', { token })).json();
    expect(await read()).toEqual({
      system: {
        version: null,
        deployedAt: null,
        databaseBytes: expect.any(Number),
        failures: 0,
        lastFailure: null,
      },
    });
    env.VERSION = '2.28.0';
    env.DEPLOYED_AT = '1798000000000';
    await env.DB.prepare("INSERT INTO failures VALUES ('2026-12-24', 2), ('2026-12-26', 1)").run();
    expect(await read()).toMatchObject({
      system: {
        version: '2.28.0',
        deployedAt: 1_798_000_000_000,
        failures: 3,
        lastFailure: '2026-12-26',
      },
    });
  });
});

describe('link status', () => {
  it('is null before the first daily check', async () => {
    const response = await call('GET', '/admin/link-status', { token: await signIn() });
    expect(await response.json()).toEqual({ status: null });
  });

  it('returns the latest daily check, and nothing that is not one', async () => {
    const run = { checkedAt: '2026-11-22T04:17:00.000Z', from: 'הקוד', channels: [] };
    kv.store.set('links:status', JSON.stringify(run));
    const token = await signIn();
    expect(await (await call('GET', '/admin/link-status', { token })).json()).toEqual({
      status: run,
    });
    kv.store.set('links:status', JSON.stringify({ hello: 'world' }));
    expect(await (await call('GET', '/admin/link-status', { token })).json()).toEqual({
      status: null,
    });
  });
});

describe('channels', () => {
  const list = async () => (await call('GET', '/channels')).json();
  const save = async (body: unknown, token: string) =>
    (await call('PUT', '/admin/channels', { body, token })).status;

  it('returns null until a list is saved, then the saved list and when it was saved', async () => {
    expect(await list()).toEqual({ channels: null, savedAt: null });
    expect(await save({ channels: [channel] }, await signIn())).toBe(200);
    expect(await list()).toEqual({
      channels: [channel],
      savedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
    });
  });

  it('refuses to save without signing in', async () => {
    const body = { channels: [channel] };
    expect((await call('PUT', '/admin/channels', { body })).status).toBe(401);
    expect(kv.store.has('channels')).toBe(false);
  });

  it('rejects an invalid or empty list and keeps the saved one', async () => {
    const token = await signIn();
    await save({ channels: [channel] }, token);
    const invalid = [{ ...channel, sources: ['http://a.example/live.m3u8'] }];
    for (const body of [{ channels: invalid }, { channels: [] }, {}, 'x']) {
      expect(await save(body, token)).toBe(400);
    }
    expect(await list()).toMatchObject({ channels: [channel] });
  });

  it('keeps the previous list as a backup', async () => {
    const token = await signIn();
    await save({ channels: [channel] }, token);
    await save({ channels: [{ ...channel, name: 'New' }] }, token);
    expect(JSON.parse(kv.store.get('channels:previous') ?? 'null')).toEqual([channel]);
  });

  describe('saving over a list that changed since it was opened', () => {
    afterEach(() => vi.useRealTimers());
    const changed = { ...channel, name: 'New' };
    const put = async (token: string, body: unknown) => {
      const response = await call('PUT', '/admin/channels', { body, token });
      return { status: response.status, ...((await response.json()) as { savedAt?: string }) };
    };

    it('is refused, and keeps the newer list', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const token = await signIn();
      const opened = (await put(token, { channels: [channel] })).savedAt;
      vi.advanceTimersByTime(1000);
      expect((await put(token, { channels: [changed], base: opened })).status).toBe(200);
      vi.advanceTimersByTime(1000);
      expect((await put(token, { channels: [channel], base: opened })).status).toBe(409);
      expect((await put(token, { channels: [channel], base: null })).status).toBe(409);
      expect(await list()).toMatchObject({ channels: [changed] });
      expect(JSON.parse(kv.store.get('channels:previous') ?? 'null')).toEqual([channel]);
    });

    it('is allowed from the list just saved, even where the old one is still read', async () => {
      const token = await signIn();
      await put(token, { channels: [channel] });
      const later = new Date(Date.now() + 60_000).toISOString();
      expect((await put(token, { channels: [changed], base: later })).status).toBe(200);
    });

    it('is allowed when nothing is saved yet, or when the site does not say', async () => {
      const token = await signIn();
      expect((await put(token, { channels: [channel], base: null })).status).toBe(200);
      expect((await put(token, { channels: [changed] })).status).toBe(200);
    });

    it('refuses a base that is not a time', async () => {
      const token = await signIn();
      for (const base of ['x', 5, {}]) {
        expect((await put(token, { channels: [channel], base })).status).toBe(400);
      }
    });
  });
});

describe('rate limiter trouble', () => {
  it('lets a report through when the limiter throws or never answers', async () => {
    env.REPORT_LIMITER = {
      limit: () => Promise.reject(new Error('limiter down')),
    } as unknown as Env['REPORT_LIMITER'];
    expect((await call('POST', '/reports', { body: report })).status).toBe(201);
    env.REPORT_LIMITER = {
      limit: () => new Promise(() => undefined),
    } as unknown as Env['REPORT_LIMITER'];
    expect((await call('POST', '/reports', { body: report })).status).toBe(201);
  });
});

describe('reports', () => {
  it('stores a report that only the admin can read and delete', async () => {
    expect((await call('POST', '/reports', { body: report })).status).toBe(201);
    expect((await call('GET', '/admin/reports')).status).toBe(401);

    const token = await signIn();
    const listed = (await (await call('GET', '/admin/reports', { token })).json()) as {
      reports: { id: string }[];
    };
    expect(listed.reports).toMatchObject([report]);

    const reportId = listed.reports[0]?.id;
    const afterDelete = await call('DELETE', `/admin/reports/${reportId}`, { token });
    expect(await afterDelete.json()).toEqual({ reports: [] });
  });

  it('rejects invalid and oversized reports', async () => {
    expect((await call('POST', '/reports', { body: { ...report, reason: 'x' } })).status).toBe(400);
    const oversized = { ...report, note: 'x'.repeat(5000) };
    expect((await call('POST', '/reports', { body: oversized })).status).toBe(413);
  });

  it('limits how many reports one address can send, without writing to KV for it', async () => {
    for (let count = 0; count < 3; count += 1) await call('POST', '/reports', { body: report });
    expect((await call('POST', '/reports', { body: report })).status).toBe(429);
    expect([...kv.store.keys()].filter((key) => key.startsWith('rate:'))).toEqual([]);
  });

  it('refuses more than a day may hold, whoever sends, and writes nothing for it', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await env.DB.prepare('INSERT INTO reports_sent VALUES (?1, ?2)')
      .bind(today, REPORTS_PER_DAY - 1)
      .run();
    expect((await call('POST', '/reports', { body: report })).status).toBe(201);
    const kept = [...kv.store.keys()];
    const refused = await call('POST', '/reports', { body: report });
    expect(refused.status).toBe(429);
    const wait = Number(refused.headers.get('Retry-After'));
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(DAY_MS / 1000);
    expect([...kv.store.keys()]).toEqual(kept);
    expect(await first(env.DB.prepare('SELECT count FROM reports_sent'))).toMatchObject({
      count: REPORTS_PER_DAY,
    });
    await cleanUp(env, Date.now() + DAY_MS);
    expect(await first(env.DB.prepare('SELECT count FROM reports_sent'))).toBeNull();
  });

  it('keeps reports sent at the same moment, newest first', async () => {
    await Promise.all(
      ['a', 'b', 'c'].map((note) => call('POST', '/reports', { body: { ...report, note } })),
    );
    const token = await signIn();
    const { reports } = (await (await call('GET', '/admin/reports', { token })).json()) as {
      reports: { note: string; createdAt: string }[];
    };
    expect(reports.map((item) => item.note).sort()).toEqual(['a', 'b', 'c']);
    const times = reports.map((item) => item.createdAt);
    expect(times).toEqual([...times].sort().reverse());
  });

  it('carries over reports stored in the old single list', async () => {
    const old = { ...report, note: 'old', id: 'legacy', createdAt: '2026-01-01T00:00:00.000Z' };
    kv.store.set('reports', JSON.stringify([old, { junk: true }]));
    const token = await signIn();
    const { reports } = (await (await call('GET', '/admin/reports', { token })).json()) as {
      reports: { note: string; id: string }[];
    };
    expect(reports).toMatchObject([{ note: 'old' }]);
    expect(reports[0]?.id).toMatch(/^\d{13}-/);
    expect(kv.store.has('reports')).toBe(false);
  });

  it('refuses to delete an id that is not a report id', async () => {
    const token = await signIn();
    expect((await call('DELETE', '/admin/reports/..%2Fchannels', { token })).status).toBe(404);
  });
});

describe('an answer', () => {
  it('to an admin is never kept by the browser', async () => {
    const token = await signIn();
    for (const path of ['/admin/reports', '/admin/link-status', '/admin/log']) {
      const response = await call('GET', path, { token });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    }
    const saved = await call('PUT', '/admin/channels', { body: { channels: [channel] }, token });
    expect(saved.headers.get('Cache-Control')).toBe('no-store');
  });

  it('may be kept for a moment only where it is the same for everyone', async () => {
    const list = await call('GET', '/channels');
    expect(list.headers.get('Cache-Control')).toBe('public, max-age=60');
    const refused = await call('GET', '/admin/reports');
    expect(refused.headers.get('Cache-Control')).toBe('no-store');
  });
});

describe('the admin log', () => {
  it('says what was done, newest first, and nothing of who or of a report', async () => {
    const token = await signIn();
    await call('PUT', '/admin/channels', { body: { channels: [channel] }, token });
    const renamed = { ...channel, name: 'Demo 2' };
    await call('PUT', '/admin/channels', { body: { channels: [renamed] }, token });
    await call('POST', '/reports', { body: { ...report, note: 'private words' } });
    const id = [...kv.store.keys()].find((key) => key.startsWith('report:'))?.slice(7) ?? '';
    await call('DELETE', `/admin/reports/${id}`, { token });

    const text = await (await call('GET', '/admin/log', { token })).text();
    expect(JSON.parse(text)).toEqual({
      log: [
        { at: expect.any(Number), action: 'report-handled', subject: id.split('-')[1] },
        { at: expect.any(Number), action: 'channel-changed', subject: 'Demo 2' },
        { at: expect.any(Number), action: 'channel-added', subject: 'Demo' },
      ],
    });
    expect(text).not.toContain('private words');
    expect(text).not.toContain(env.ADMIN_USERS);
  });

  it('does not record a save that was refused', async () => {
    const token = await signIn();
    await call('PUT', '/admin/channels', { body: { channels: [] }, token });
    expect(await (await call('GET', '/admin/log', { token })).json()).toEqual({ log: [] });
  });
});

describe('counting use', () => {
  const rows = () =>
    (env.DB as ReturnType<typeof testDatabase>).raw.prepare('SELECT * FROM uses').all();

  it('keeps a sum for each day and thing, and no place for anything else', async () => {
    for (let device = 0; device < 3; device += 1) {
      expect((await call('POST', '/uses', { body: { use: 'radio' } })).status).toBe(204);
    }
    expect(rows()).toEqual([
      { day: expect.stringMatching(/^\d{4}-\d\d-\d\d$/), use: 'radio', devices: 3 },
    ]);
  });

  it('refuses anything that is not on the list, a channel above all', async () => {
    for (const body of [{ use: 'kan11' }, { use: 'tv', channelId: 'kan11' }, { use: ['tv'] }, {}]) {
      expect((await call('POST', '/uses', { body })).status).toBe(400);
    }
    expect(rows()).toEqual([]);
  });

  it('stops writing at the limit of a day, without troubling the viewer', async () => {
    await env.DB.prepare('INSERT INTO uses VALUES (?1, ?2, ?3)')
      .bind(new Date().toISOString().slice(0, 10), 'visit', USE.perDay)
      .run();
    expect((await call('POST', '/uses', { body: { use: 'tv' } })).status).toBe(204);
    expect((await call('POST', '/uses', { body: { use: 'visit' } })).status).toBe(204);
    expect(rows()).toMatchObject([{ use: 'visit', devices: USE.perDay }]);
  });

  it('tells the admin the last week and month, and forgets after its time', async () => {
    const token = await signIn();
    const now = Date.now();
    const add = (daysAgo: number) =>
      env.DB.prepare('INSERT INTO uses VALUES (?1, ?2, 5)')
        .bind(new Date(now - daysAgo * DAY_MS).toISOString().slice(0, 10), 'visit')
        .run();
    for (const daysAgo of [0, 6, 7, 29, 30]) await add(daysAgo);
    const { uses } = (await (await call('GET', '/admin/uses', { token })).json()) as {
      uses: unknown[];
    };
    expect(uses[0]).toEqual({ use: 'visit', week: 10, month: 20 });
    expect(uses[1]).toEqual({ use: 'tv', week: 0, month: 0 });
    await cleanUp(env, now + (USE.keepDays + 1) * DAY_MS);
    expect(rows()).toEqual([]);
  });
});

describe('the message to everyone', () => {
  const message = { he: 'הלילה תחזוקה', en: 'Maintenance tonight', days: 1 };
  const shown = async () => (await call('GET', '/message')).json();

  it('is shown to everyone until its time is over or it is taken down', async () => {
    expect(await shown()).toEqual({ message: null });
    const token = await signIn();
    expect((await call('PUT', '/admin/message', { body: message, token })).status).toBe(200);
    expect(await shown()).toEqual({
      message: { he: message.he, en: message.en, until: expect.any(Number) },
    });
    await call('PUT', '/admin/message', { body: { he: 'אחרת', en: null, days: 3 }, token });
    expect(await shown()).toMatchObject({ message: { he: 'אחרת', en: null } });
    await call('DELETE', '/admin/message', { token });
    expect(await shown()).toEqual({ message: null });

    await call('PUT', '/admin/message', { body: message, token });
    await cleanUp(env, Date.now() + DAY_MS + 1000);
    expect(await shown()).toEqual({ message: null });
  });

  it('is one clean line, for one of the offered times', async () => {
    const token = await signIn();
    const put = (body: unknown) => call('PUT', '/admin/message', { body, token });
    for (const wrong of [
      { ...message, he: ' ' },
      { ...message, he: 'x'.repeat(MESSAGE.chars + 1) },
      { ...message, days: 365 },
      { ...message, until: 1 },
      { ...message, en: 7 },
    ]) {
      expect((await put(wrong)).status).toBe(400);
    }
    await put({ ...message, he: 'שורה\nועוד\u202e' });
    expect(await shown()).toMatchObject({ message: { he: 'שורה ועוד' } });
  });

  it('is in the log without its words', async () => {
    const token = await signIn();
    await call('PUT', '/admin/message', { body: message, token });
    expect(await (await call('GET', '/admin/log', { token })).json()).toEqual({
      log: [{ at: expect.any(Number), action: 'message-shown', subject: '' }],
    });
  });
});

describe('routing', () => {
  it('answers 404 for unknown paths', async () => {
    expect((await call('GET', '/nope')).status).toBe(404);
  });
});

describe('stream link extraction', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    capture.urls = [];
    capture.calls = 0;
  });

  function servePages(pages: Record<string, string>) {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const page = pages[String(input)];
      return page === undefined ? new Response('', { status: 404 }) : new Response(page);
    });
  }

  it('finds links on the page and in its embedded player, without a browser', async () => {
    servePages({
      'https://tv.example/live':
        '<script>src: "https://cdn.example/a.m3u8"</script><iframe src="/player"></iframe>',
      'https://tv.example/player': '<video src="https://cdn.example/b.m3u8"></video>',
    });
    env.BROWSER = {} as Fetcher;
    const token = await signIn();
    const response = await call('POST', '/admin/extract', {
      body: { url: 'https://tv.example/live' },
      token,
    });
    expect(await response.json()).toEqual({
      links: [
        { url: 'https://cdn.example/a.m3u8', source: 'page' },
        { url: 'https://cdn.example/b.m3u8', source: 'frame' },
      ],
      pagesScanned: 2,
      browser: 'not-needed',
    });
    expect(capture.calls).toBe(0);
  });

  it('opens the page in a browser when the source holds no link', async () => {
    servePages({ 'https://tv.example/live': '<div id="app"></div>' });
    capture.urls = ['https://site.example/app.js', 'https://cdn.example/live/master.m3u8'];
    env.BROWSER = {} as Fetcher;
    const token = await signIn();
    const response = await call('POST', '/admin/extract', {
      body: { url: 'https://tv.example/live' },
      token,
    });
    expect(await response.json()).toEqual({
      links: [{ url: 'https://cdn.example/live/master.m3u8', source: 'browser' }],
      pagesScanned: 1,
      browser: 'used',
    });
  });

  it('says when no browser is configured', async () => {
    servePages({ 'https://tv.example/live': '<div id="app"></div>' });
    const token = await signIn();
    const response = await call('POST', '/admin/extract', {
      body: { url: 'https://tv.example/live' },
      token,
    });
    expect(await response.json()).toMatchObject({ links: [], browser: 'unavailable' });
  });

  it('rejects addresses that are not https, and pages that fail to load', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 500 }));
    const token = await signIn();
    const insecure = await call('POST', '/admin/extract', {
      body: { url: 'http://a.example' },
      token,
    });
    expect(insecure.status).toBe(400);
    const failing = await call('POST', '/admin/extract', {
      body: { url: 'https://a.example' },
      token,
    });
    expect(failing.status).toBe(502);
  });
});
