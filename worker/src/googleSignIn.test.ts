import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from './env';
import worker from './index';

vi.mock('./cloudflareBrowser', () => ({ startCloudflareSession: vi.fn() }));

const API = 'https://api.example';
const SITE = 'https://site.example/live/';
const limiter = { limit: async () => ({ success: true }) };
let env: Env;

beforeEach(() => {
  env = {
    KV: { get: async () => null } as unknown as Env['KV'],
    ADMIN_PASSWORD: 'a password',
    GOOGLE_CLIENT_ID: 'client',
    GOOGLE_CLIENT_SECRET: 'client secret',
    ADMIN_EMAILS: 'Owner@example.com, second@example.com',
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
  vi.useRealTimers();
});

const get = (path: string, cookie = '') =>
  worker.fetch(new Request(`${API}${path}`, { headers: { Cookie: cookie } }), env);

/** Starts signing in; what Google would be told, and the cookie the browser would keep. */
async function start() {
  const response = await get('/auth/google/start');
  const asked = new URL(response.headers.get('Location') ?? '');
  const cookie = response.headers.get('Set-Cookie') ?? '';
  return { asked, setCookie: cookie, cookie: cookie.split(';')[0] ?? '' };
}

/** Google's answer to the code, for whoever signed in there. */
function google(claims: Record<string, unknown>) {
  const payload = btoa(JSON.stringify(claims)).replace(/=+$/, '');
  const fetched = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
    Response.json({ id_token: `h.${payload}.s` }),
  );
  vi.stubGlobal('fetch', fetched);
  return fetched;
}

/** The whole way round; where the admin lands on the site. */
async function signIn(changes: Record<string, unknown> = {}) {
  const { asked, cookie } = await start();
  const fetched = google({
    iss: 'https://accounts.google.com',
    aud: 'client',
    exp: Date.now() / 1000 + 3600,
    nonce: asked.searchParams.get('nonce'),
    email: 'owner@example.com',
    email_verified: true,
    ...changes,
  });
  const state = asked.searchParams.get('state');
  const response = await get(`/auth/google/callback?code=c0de&state=${state}`, cookie);
  return { landed: response.headers.get('Location') ?? '', response, fetched };
}

const codeOf = (landed: string) => decodeURIComponent(landed.replace(`${SITE}#/admin?signin=`, ''));
const trade = (code: unknown) =>
  worker.fetch(
    new Request(`${API}/admin/session`, { method: 'POST', body: JSON.stringify({ code }) }),
    env,
  );
const openAdmin = async (token: string) => {
  const headers = { Authorization: `Bearer ${token}` };
  return (await worker.fetch(new Request(`${API}/admin/link-status`, { headers }), env)).status;
};
async function session() {
  const { landed } = await signIn();
  return ((await (await trade(codeOf(landed))).json()) as { token: string }).token;
}

describe('signing in with Google', () => {
  it('sends the admin to Google, tied to this browser', async () => {
    const { asked, setCookie } = await start();
    expect(asked.origin + asked.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(Object.fromEntries(asked.searchParams)).toMatchObject({
      client_id: 'client',
      redirect_uri: `${API}/auth/google/callback`,
      scope: 'openid email',
      code_challenge_method: 'S256',
    });
    expect(setCookie).toMatch(/^__Host-signin=.+Secure; HttpOnly; SameSite=Lax$/);
  });

  it('gives an admin a session that opens the admin API', async () => {
    const { landed, response, fetched } = await signIn();
    expect(landed.startsWith(`${SITE}#/admin?signin=`)).toBe(true);
    expect(response.headers.get('Set-Cookie')).toContain('Max-Age=0');
    expect(String(fetched.mock.calls[0]?.[1].body)).toContain('code_verifier=');
    expect(await openAdmin(await session())).toBe(200);
  });

  it('refuses anyone who is not on the list', async () => {
    const { landed } = await signIn({ email: 'someone@example.com' });
    expect(landed).toBe(`${SITE}#/admin?problem=not-allowed`);
  });

  it.each([
    ['another issuer', { iss: 'https://evil.example' }],
    ['a token for another site', { aud: 'other' }],
    ['an expired token', { exp: 1 }],
    ['a replayed token', { nonce: 'old' }],
    ['an address Google has not verified', { email_verified: false }],
    ['no address', { email: undefined }],
  ])('refuses %s', async (_name, claims) => {
    expect((await signIn(claims)).landed).toBe(`${SITE}#/admin?problem=failed`);
  });

  it('refuses an answer this browser did not ask for, without asking Google', async () => {
    const fetched = google({});
    const { cookie } = await start();
    for (const kept of ['', cookie]) {
      const response = await get('/auth/google/callback?code=c0de&state=forged', kept);
      expect(response.headers.get('Location')).toBe(`${SITE}#/admin?problem=failed`);
    }
    expect(fetched).not.toHaveBeenCalled();
  });

  it('says when the admin backed out, Google is down, or it is not set up', async () => {
    const { asked, cookie } = await start();
    const state = asked.searchParams.get('state');
    const backedOut = await get(`/auth/google/callback?error=access_denied&state=${state}`, cookie);
    expect(backedOut.headers.get('Location')).toBe(`${SITE}#/admin?problem=cancelled`);
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('down')));
    const down = await get(`/auth/google/callback?code=c&state=${state}`, cookie);
    expect(down.headers.get('Location')).toBe(`${SITE}#/admin?problem=failed`);
    env.ADMIN_EMAILS = '';
    const off = await get('/auth/google/start');
    expect(off.headers.get('Location')).toBe(`${SITE}#/admin?problem=not-set-up`);
  });
});

describe('Google sessions', () => {
  it('trades a code only within its minute, and only a real one', async () => {
    const code = codeOf((await signIn()).landed);
    for (const forged of [`${code}0`, '9999999999999.ab.cd', '', null, 5]) {
      expect((await trade(forged)).status).toBe(401);
    }
    vi.useFakeTimers({ now: Date.now() + 61_000 });
    expect((await trade(code)).status).toBe(401);
  });

  it('never takes a code for a session, or a session for a code', async () => {
    expect(await openAdmin(codeOf((await signIn()).landed))).toBe(401);
    expect((await trade(await session())).status).toBe(401);
  });

  it('ends when the admin leaves the list, and not when the password changes', async () => {
    const token = await session();
    env.ADMIN_PASSWORD = 'another password';
    expect(await openAdmin(token)).toBe(200);
    env.ADMIN_EMAILS = 'second@example.com';
    expect(await openAdmin(token)).toBe(401);
  });

  it('ends after thirty days, and with a new client secret', async () => {
    const token = await session();
    env.GOOGLE_CLIENT_SECRET = 'new secret';
    expect(await openAdmin(token)).toBe(401);
    env.GOOGLE_CLIENT_SECRET = 'client secret';
    vi.useFakeTimers({ now: Date.now() + 31 * 86_400_000 });
    expect(await openAdmin(token)).toBe(401);
  });
});
