import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchProvided, parseProvided } from './provider';

const NOW = Date.parse('2027-01-01T12:00:00Z');
const LATER = '2027-01-01T18:00:00Z';
const overrides = { demo: ['https://a.example/live.m3u8'] };

describe('what a server gives', () => {
  it('is links by channel and until when they hold', () => {
    const given = { overrides, expiresAt: Date.parse(LATER) };
    expect(parseProvided({ expiresAt: LATER, overrides }, NOW)).toEqual(given);
    expect(parseProvided({ expiresAt: '2027-01-01T20:00:00.5+02:00', overrides }, NOW)).toEqual({
      ...given,
      expiresAt: given.expiresAt + 500,
    });
  });

  it.each([
    null,
    [],
    { overrides },
    { expiresAt: LATER },
    { expiresAt: 'tomorrow', overrides },
    { expiresAt: '2027-01-01T18:00:00', overrides },
    { expiresAt: '2027-13-45T18:00:00Z', overrides },
    { expiresAt: Date.parse(LATER), overrides },
    { expiresAt: '2027-01-01T11:59:59Z', overrides },
    { expiresAt: LATER, overrides: { demo: ['http://a.example/live.m3u8'] } },
    { expiresAt: LATER, overrides, channels: [] },
  ])('is nothing when it is in any other form, or over (%j)', (data) => {
    expect(parseProvided(data, NOW)).toBeNull();
  });
});

describe('asking a server', () => {
  afterEach(() => vi.unstubAllGlobals());

  const answering = (answer: () => Response | Promise<Response>) => {
    const fetched = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
      answer(),
    );
    vi.stubGlobal('fetch', fetched);
    return fetched;
  };
  const good = () =>
    Response.json({ expiresAt: new Date(Date.now() + 60_000).toISOString(), overrides });

  it('sends the key to it alone, and nothing else of the site', async () => {
    const fetched = answering(good);
    expect((await fetchProvided('https://my.example/tv', 'key')).overrides).toEqual(overrides);
    const [url, init] = fetched.mock.calls[0] ?? [];
    expect(url).toBe('https://my.example/tv/overrides');
    expect(init).toMatchObject({
      headers: { Authorization: 'Bearer key' },
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    });
    await fetchProvided('https://my.example', null);
    expect(fetched.mock.calls[1]?.[1].headers).toEqual({});
  });

  it.each([
    ['refused', () => new Response('', { status: 401 })],
    ['refused', () => new Response('', { status: 403 })],
    ['unreachable', () => new Response('', { status: 500 })],
    ['unreachable', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['malformed', () => new Response('<html>')],
    ['malformed', () => Response.json({ overrides })],
    ['malformed', () => new Response(`"${'x'.repeat(1_000_001)}"`)],
  ])('says when it is %s', async (failure, answer) => {
    answering(answer);
    await expect(fetchProvided('https://my.example', 'key')).rejects.toMatchObject({ failure });
  });
});
