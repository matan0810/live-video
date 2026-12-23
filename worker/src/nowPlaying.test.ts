import { afterEach, describe, expect, it, vi } from 'vitest';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';
import type { Env } from './env';
import { parseFeed, readNowPlaying } from './nowPlaying';

// As Army Radio's file really looks.
const feed = `<?xml version="1.0" encoding="UTF-8"?>
<BroadcastMonitor>
  <updated>2026-12-23T14:35:50.847+02:00</updated>
  <stationName>גלגלצ</stationName>
  <Current>
    <startTime>2026-12-23T14:35:08.287</startTime>
    <titleName>Gives You Hell</titleName>
    <artistName>The All-American Rejects</artistName>
  </Current>
  <Next><titleName>Later</titleName></Next>
</BroadcastMonitor>`;
const at = (time: string) => Date.parse(`2026-12-23T${time}+02:00`);

describe('parseFeed', () => {
  it('reads the song on now', () => {
    expect(parseFeed(feed, at('14:36:00'))).toEqual({
      title: 'Gives You Hell',
      artist: 'The All-American Rejects',
    });
  });

  it('says nothing once the song must have ended, or the file is old', () => {
    expect(parseFeed(feed, at('14:44:00'))).toBeNull();
    expect(parseFeed(feed, at('15:30:00'))).toBeNull();
  });

  it('says nothing without a current song: never the next one', () => {
    expect(
      parseFeed(feed.replace(/<Current>[\s\S]*<\/Current>/, '<Current />'), at('14:36:00')),
    ).toBeNull();
    expect(parseFeed('not xml', at('14:36:00'))).toBeNull();
  });
});

/** An Icecast stream: `offset` bytes of sound, the text's length, the text; in small pieces. */
function icecast(line: string, { offset = 40, piece = 7 } = {}) {
  const text = new TextEncoder().encode(line);
  const units = Math.ceil(text.length / 16);
  const bytes = new Uint8Array(offset + 1 + units * 16 + 5000).fill(200);
  bytes[offset] = units;
  bytes.fill(0, offset + 1, offset + 1 + units * 16);
  bytes.set(text, offset + 1);
  let position = 0;
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.enqueue(bytes.slice(position, position + piece));
      position += piece;
      if (position >= bytes.length) controller.close();
    },
    cancel,
  });
  return { response: new Response(body, { headers: { 'icy-metaint': String(offset) } }), cancel };
}

const env = { KV: { get: async () => sampleChannels } as unknown as Env['KV'] };

describe('readNowPlaying', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([1, 7, 41, 500])('finds the title in a stream cut every %i bytes', async (piece) => {
    const { response } = icecast("StreamTitle='שלום - Song';", { piece });
    vi.stubGlobal('fetch', async () => response);
    expect(await readNowPlaying('radio-lbc', env)).toEqual({ title: 'שלום - Song', artist: null });
  });

  it('hangs up on the stream once it has the title', async () => {
    const { response, cancel } = icecast("StreamTitle='Song';", { piece: 60 });
    vi.stubGlobal('fetch', async () => response);
    await readNowPlaying('radio-lbc', env);
    expect(cancel).toHaveBeenCalled();
  });

  it('never fetches for a station that is not listed', async () => {
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    expect(await readNowPlaying('radio-kan-bet', env)).toBeNull();
    expect(await readNowPlaying('constructor', env)).toBeNull();
    expect(fetched).not.toHaveBeenCalled();
  });

  it('listens to the link the list has now', async () => {
    const fetched = vi.fn<(url: string) => Promise<Response>>(
      async () => icecast("StreamTitle='Song';").response,
    );
    vi.stubGlobal('fetch', fetched);
    await readNowPlaying('radio-lbc', env);
    const link = sampleChannels.find(({ id }) => id === 'radio-lbc')?.sources[0];
    expect(fetched.mock.calls[0]?.[0]).toBe(link);
  });

  it('is null when the station does not answer', async () => {
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('down')));
    expect(await readNowPlaying('radio-galgalatz', env)).toBeNull();
  });
});
