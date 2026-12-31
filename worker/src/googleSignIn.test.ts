import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountCode, SIGN_IN_CODE } from '../../shared/account';
import { sha256 } from '../../shared/hash';
import { testDatabase } from '../test/sqlite';
import { CODE_MS, DAY_MS, IDLE_ACCOUNT_MS, SIGN_IN_MS } from '../../shared/limits';
import { cleanUp } from './cleanup';
import type { Env } from './env';
import worker from './index';
import { keyed } from './pepper';

vi.mock('./cloudflareBrowser', () => ({ startCloudflareSession: vi.fn() }));

const API = 'https://api.example';
const SITE = 'https://site.example/live/';
/** What the browser that signs in keeps. */
const SECRET = 'a1'.repeat(32);
const limiter = { limit: async () => ({ success: true }) };
let env: Env;
let db: ReturnType<typeof testDatabase>;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  db = testDatabase();
  env = {
    KV: { get: async () => null } as unknown as Env['KV'],
    DB: db,
    GOOGLE_CLIENT_ID: 'client',
    GOOGLE_CLIENT_SECRET: 'client secret',
    ACCOUNT_PEPPER: 'test-pepper-0123456789abcdef0123456789',
    ALLOWED_ORIGINS: 'https://site.example',
    SITE_URL: SITE,
    LOGIN_LIMITER: limiter,
    REPORT_LIMITER: limiter,
    EXTRACT_LIMITER: limiter,
    NOW_PLAYING_LIMITER: limiter,
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const count = (table: string) => db.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n;
const everything = () =>
  JSON.stringify(
    ['users', 'sessions', 'sign_ins', 'sign_in_codes'].map((table) =>
      db.raw.prepare(`SELECT * FROM ${table}`).all(),
    ),
  );

function call(
  method: string,
  path: string,
  { token = '', body }: { token?: string; body?: unknown } = {},
) {
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const init = { method, headers, body: body === undefined ? undefined : JSON.stringify(body) };
  return worker.fetch(new Request(`${API}${path}`, init), env);
}
const landing = (response: Response) =>
  (response.headers.get('Location') ?? '').replace(`${SITE}#`, '');

/** Google's answer to the code, for whoever signed in there. */
function google(claims: Record<string, unknown>) {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const fetched = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
    Response.json({ id_token: `h.${payload}.s` }),
  );
  vi.stubGlobal('fetch', fetched);
  return fetched;
}

async function start() {
  const response = await call('GET', `/auth/google?device=${await sha256(SECRET)}`);
  return new URL(response.headers.get('Location') ?? '');
}

/** To Google and back; where the person lands on the site. */
async function goRound(changes: Record<string, unknown> = {}) {
  const asked = await start();
  const fetched = google({
    iss: 'https://accounts.google.com',
    aud: 'client',
    exp: Date.now() / 1000 + 3600,
    nonce: asked.searchParams.get('nonce'),
    sub: '1234567890',
    given_name: 'דנה',
    email: 'dana@example.com',
    ...changes,
  });
  const back = `/auth/google/callback?code=c0de&state=${asked.searchParams.get('state')}`;
  const landed = landing(await call('GET', back));
  return { landed, back, fetched, code: landed.replace('/signed-in/', '') };
}
const trade = (code: unknown, secret: unknown = SECRET) =>
  call('POST', '/auth/session', { body: { code, secret } });

async function signIn(changes: Record<string, unknown> = {}) {
  const response = await trade((await goRound(changes)).code);
  expect(response.status).toBe(200);
  return (await response.json()) as { token: string; name: string; code: string };
}

describe('signing in with Google', () => {
  it('asks Google for a name only, with PKCE', async () => {
    const asked = await start();
    expect(asked.origin + asked.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(Object.fromEntries(asked.searchParams)).toMatchObject({
      client_id: 'client',
      redirect_uri: `${API}/auth/google/callback`,
      scope: 'openid profile',
      code_challenge_method: 'S256',
    });
  });

  it('opens a session, and keeps no name, address, Google id or token in clear', async () => {
    const { code, fetched } = await goRound();
    expect(code).toMatch(SIGN_IN_CODE);
    expect(String(fetched.mock.calls[0]?.[1].body)).toContain('code_verifier=');
    expect(everything()).not.toContain(code.split('.')[0]);
    const opened = (await (await trade(code)).json()) as { token: string };
    expect(opened).toMatchObject({ name: 'דנה', isAdmin: false });
    expect(everything()).not.toMatch(/דנה|dana|1234567890/);
    expect(everything()).not.toContain(opened.token);
  });

  it('gives the same account to the same Google id, and another to another', async () => {
    const first = await signIn();
    expect((await signIn()).code).toBe(first.code);
    expect((await signIn({ sub: '999' })).code).not.toBe(first.code);
    expect(count('users')).toBe(2);
  });

  it('takes a code once, in time, and only in the browser that began', async () => {
    const { code } = await goRound();
    expect((await trade(code, 'b2'.repeat(32))).status).toBe(401);
    expect((await trade(code)).status).toBe(200);
    expect((await trade(code)).status).toBe(401);
    const late = await goRound();
    db.raw.prepare('UPDATE sign_in_codes SET created_at = ?').run(Date.now() - CODE_MS - 1);
    expect((await trade(late.code)).status).toBe(401);
    for (const bad of [undefined, 7, '', 'short']) expect((await trade(bad)).status).toBe(400);
    expect((await trade(code, 'short')).status).toBe(400);
  });

  it('shows no name when the name sealed in the code was changed', async () => {
    const [mine] = (await goRound()).code.split('.');
    const [, other] = (await goRound({ given_name: 'נועם' })).code.split('.');
    expect(await (await trade(`${mine}.${other}`)).json()).toMatchObject({ name: '' });
  });

  it.each([
    ['another issuer', { iss: 'https://evil.example' }],
    ['a token for another site', { aud: 'other' }],
    ['an expired token', { exp: 1 }],
    ['a replayed token', { nonce: 'old' }],
    ['no identifier', { sub: undefined }],
  ])('refuses %s', async (_what, changes) => {
    expect((await goRound(changes)).landed).toBe('/signed-in?error=failed');
    expect(count('users')).toBe(0);
  });

  it('refuses a state it did not give, one used already and one too old', async () => {
    const { back } = await goRound();
    expect(landing(await call('GET', back))).toBe('/signed-in?error=failed');
    const forged = await call('GET', '/auth/google/callback?code=c&state=forged');
    expect(landing(forged)).toBe('/signed-in?error=failed');
    const state = (await start()).searchParams.get('state');
    db.raw.prepare('UPDATE sign_ins SET created_at = ?').run(Date.now() - SIGN_IN_MS - 1);
    const late = await call('GET', `/auth/google/callback?code=c&state=${state}`);
    expect(landing(late)).toBe('/signed-in?error=failed');
  });

  it('says so when the person backs out, or Google does not answer', async () => {
    const cancelled = (await start()).searchParams.get('state');
    const back = `/auth/google/callback?error=access_denied&state=${cancelled}`;
    expect(landing(await call('GET', back))).toBe('/signed-in?error=cancelled');
    const state = (await start()).searchParams.get('state');
    vi.stubGlobal('fetch', () => Promise.reject(new Error('down')));
    const failed = await call('GET', `/auth/google/callback?code=c&state=${state}`);
    expect(landing(failed)).toBe('/signed-in?error=failed');
  });

  it('does not start without a browser secret, past the limit or before it is set up', async () => {
    expect(landing(await call('GET', '/auth/google'))).toBe('/signed-in?error=failed');
    const path = `/auth/google?device=${await sha256(SECRET)}`;
    env.LOGIN_LIMITER = { limit: async () => ({ success: false }) };
    expect(landing(await call('GET', path))).toBe('/signed-in?error=failed');
    for (const missing of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'ACCOUNT_PEPPER']) {
      const off = { ...env, [missing]: 'ACCOUNT_PEPPER' === missing ? 'too-short' : '' };
      const response = await worker.fetch(new Request(`${API}${path}`), off);
      expect(landing(response), missing).toBe('/signed-in?error=unavailable');
    }
    expect(count('sign_ins')).toBe(0);
  });
});

describe('an account', () => {
  const me = async (token: string) => (await call('GET', '/me', { token })).status;

  it('refuses every call without a valid session', async () => {
    for (const method of ['GET', 'DELETE']) {
      expect((await call(method, '/me')).status).toBe(401);
      expect((await call(method, '/me', { token: 'x'.repeat(43) })).status).toBe(401);
    }
    const { token } = await signIn();
    db.raw.prepare('UPDATE sessions SET expires_at = ?').run(Date.now() - 1);
    expect(await me(token)).toBe(401);
  });

  it('is an admin while its code is on the list, asked anew each time', async () => {
    const { token, code } = await signIn();
    const openAdmin = async () => (await call('GET', '/admin/link-status', { token })).status;
    expect(await openAdmin()).toBe(403);
    env.ADMIN_USERS = `0000-0000-0000, ${code.toUpperCase()}`;
    expect(await openAdmin()).toBe(200);
    expect(await (await call('GET', '/me', { token })).json()).toEqual({ code, isAdmin: true });
    env.ADMIN_USERS = '';
    expect(await openAdmin()).toBe(403);
  });

  it('signs out one session, and stays', async () => {
    const [here, phone] = [await signIn(), await signIn()];
    expect((await call('DELETE', '/auth/session', { token: here.token })).status).toBe(204);
    expect(await me(here.token)).toBe(401);
    expect(await me(phone.token)).toBe(200);
  });

  it('is deleted with every session of it, and only it', async () => {
    const [mine, phone, other] = [await signIn(), await signIn(), await signIn({ sub: '999' })];
    await goRound();
    expect((await call('DELETE', '/me', { token: mine.token })).status).toBe(204);
    expect(await me(phone.token)).toBe(401);
    expect(await me(other.token)).toBe(200);
    expect([count('users'), count('sessions'), count('sign_in_codes')]).toEqual([1, 1, 0]);
  });

  it('leaves nothing behind: every table that refers to an account is emptied with it', () => {
    const tables = db.raw
      .prepare("SELECT name FROM sqlite_master WHERE sql LIKE '%REFERENCES users%'")
      .all()
      .map((row) => String(row.name));
    expect(tables.length).toBeGreaterThan(0);
    const code = readFileSync(new URL('./me.ts', import.meta.url), 'utf8');
    for (const table of tables) expect(code, table).toContain(`DELETE FROM ${table} `);
  });
});

describe('the schedule', () => {
  it('deletes what has had its time, and nothing else', async () => {
    const { token } = await signIn();
    await start();
    await goRound();
    const now = Date.now();
    await cleanUp(env, now);
    expect([count('users'), count('sessions'), count('sign_ins')]).toEqual([1, 1, 1]);
    await cleanUp(env, now + SIGN_IN_MS + 1000);
    expect([count('sign_ins'), count('sign_in_codes'), count('users')]).toEqual([0, 0, 1]);
    // Used yesterday, by then: the account stays; left alone for 8 years: it goes.
    db.raw.prepare('UPDATE users SET last_seen_at = 0').run();
    expect((await call('GET', '/me', { token })).status).toBe(200);
    await cleanUp(env, now + IDLE_ACCOUNT_MS - 60_000);
    expect(count('users')).toBe(1);
    await cleanUp(env, now + IDLE_ACCOUNT_MS + 60_000);
    expect(count('users')).toBe(0);
  });

  it('keeps an admin, idle or not, and forgets everyone else idle for 8 years', async () => {
    expect(IDLE_ACCOUNT_MS).toBe(2922 * DAY_MS);
    await signIn();
    await signIn({ sub: '999' });
    const admin = await keyed(env, 'google:999');
    env.ADMIN_USERS = `0000-0000-0000, ${accountCode(admin).toUpperCase()}`;
    await cleanUp(env, Date.now() + IDLE_ACCOUNT_MS + 60_000);
    expect(db.raw.prepare('SELECT id FROM users').all()).toMatchObject([{ id: admin }]);
  });

  it('keys an account by the secret, so it cannot be found by trying Google ids', async () => {
    await signIn();
    const id = db.raw.prepare('SELECT id FROM users').get()?.id;
    expect(id).toBe(await keyed(env, 'google:1234567890'));
    expect(id).not.toBe(await sha256('google:1234567890'));
  });
});
