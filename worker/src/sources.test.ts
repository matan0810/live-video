import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BODY_BYTES, IDLE_ACCOUNT_MS } from '../../shared/limits';
import { NO_SOURCES } from '../../shared/userSources';
import { signedIn } from '../test/account';
import { testDatabase } from '../test/sqlite';
import { cleanUp } from './cleanup';
import type { Env } from './env';
import worker from './index';
import { sealFor, unsealFor } from './seal';

vi.mock('./cloudflareBrowser', () => ({ startCloudflareSession: vi.fn() }));

const MINE = {
  overrides: { demo: ['https://a.example/live.m3u8'] },
  providerUrl: 'https://my.example/tv',
  providerToken: 'a-key-of-mine',
};
let env: Env;
let db: ReturnType<typeof testDatabase>;
let isLimited: boolean;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  db = testDatabase();
  isLimited = false;
  env = {
    DB: db,
    ACCOUNT_PEPPER: 'test-pepper-0123456789abcdef0123456789',
    ALLOWED_ORIGINS: 'https://site.example',
    SOURCES_LIMITER: { limit: async () => ({ success: !isLimited }) },
  } as unknown as Env;
});

function call(method: string, token: string, body?: unknown, path = '/me/sources') {
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const init = { method, headers, body: body === undefined ? undefined : JSON.stringify(body) };
  return worker.fetch(new Request(`https://api.example${path}`, init), env);
}
const read = async (token: string) => (await call('GET', token)).json();
const rows = () => db.raw.prepare('SELECT * FROM user_sources').all();

describe("a person's own sources", () => {
  it('are refused without a valid session', async () => {
    for (const token of ['', 'x'.repeat(43)]) {
      expect((await call('GET', token)).status).toBe(401);
      expect((await call('PUT', token, MINE)).status).toBe(401);
    }
    expect(rows()).toEqual([]);
  });

  it('are none at first, then what was saved, for them alone', async () => {
    const [me, other] = [await signedIn(env, '1'), await signedIn(env, '2')];
    expect(await read(me.token)).toEqual(NO_SOURCES);
    const saved = await call('PUT', me.token, MINE);
    expect(saved.status).toBe(200);
    expect(saved.headers.get('Cache-Control')).toBe('no-store');
    expect(await saved.json()).toEqual(MINE);
    expect(await read(me.token)).toEqual(MINE);
    expect(await read(other.token)).toEqual(NO_SOURCES);
  });

  it('are replaced whole by the next save, and leave no row when nothing is left', async () => {
    const { token } = await signedIn(env, '1');
    await call('PUT', token, MINE);
    await call('PUT', token, { overrides: MINE.overrides });
    expect(await read(token)).toEqual({ ...NO_SOURCES, overrides: MINE.overrides });
    await call('PUT', token, { overrides: {} });
    expect(rows()).toEqual([]);
  });

  it('are refused when wrong or too large, and what was saved stays', async () => {
    const { token } = await signedIn(env, '1');
    await call('PUT', token, MINE);
    for (const wrong of [
      {},
      { overrides: { demo: ['http://a.example/live.m3u8'] } },
      { ...MINE, providerUrl: 'http://my.example' },
      { ...MINE, providerUrl: null },
      { ...MINE, user: 'someone' },
    ]) {
      expect((await call('PUT', token, wrong)).status, JSON.stringify(wrong)).toBe(400);
    }
    const large = { overrides: {}, providerToken: 'x'.repeat(BODY_BYTES.sources) };
    expect((await call('PUT', token, large)).status).toBe(413);
    expect(await read(token)).toEqual(MINE);
  });

  it('are not saved past the limit of a minute', async () => {
    const { token } = await signedIn(env, '1');
    isLimited = true;
    expect((await call('PUT', token, MINE)).status).toBe(429);
    expect(rows()).toEqual([]);
  });

  it('go with the account, when it is deleted and when it is idle', async () => {
    const [me, other] = [await signedIn(env, '1'), await signedIn(env, '2')];
    await call('PUT', me.token, MINE);
    await call('PUT', other.token, MINE);
    expect((await call('DELETE', me.token, undefined, '/me')).status).toBe(204);
    expect(rows()).toHaveLength(1);
    await cleanUp(env, Date.now() + IDLE_ACCOUNT_MS + 60_000);
    expect(rows()).toEqual([]);
  });
});

describe("the key of a person's server", () => {
  it('is never in the database in clear, nor the same twice', async () => {
    const { token } = await signedIn(env, '1');
    await call('PUT', token, MINE);
    const [before] = rows();
    await call('PUT', token, MINE);
    const [after] = rows();
    expect(JSON.stringify([before, after])).not.toContain(MINE.providerToken);
    expect(after?.provider_token).not.toBe(before?.provider_token);
  });

  it('opens for its owner only, and not once changed', async () => {
    const sealed = await sealFor(env, 'me', 'key');
    expect(await unsealFor(env, 'me', sealed)).toBe('key');
    expect(await unsealFor(env, 'other', sealed)).toBeNull();
    expect(await unsealFor(env, 'me', `A${sealed.slice(1)}B`)).toBeNull();
    expect(await unsealFor(env, 'me', 'nothing')).toBeNull();
  });

  it('that cannot be opened is asked for again, and the rest stays', async () => {
    const { token } = await signedIn(env, '1');
    await call('PUT', token, MINE);
    db.raw.prepare('UPDATE user_sources SET provider_token = ?').run('broken');
    expect(await read(token)).toEqual({ ...MINE, providerToken: null });
  });
});
