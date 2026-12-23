import { KV_KEYS, type Env } from './env';
import { parseChannels } from '../../shared/channels/parseChannels';
import { cleanTitle, NOW_PLAYING_STATIONS, type NowPlaying } from '../../shared/nowPlaying';
import { xmlText } from '../../shared/xmlText';

const TIMEOUT_MS = 6000;
/** A feed that has not been written for this long no longer says what is on. */
const FEED_STALE_MS = 10 * 60_000;
/** A song listed longer than this has ended: a talk station leaves its last song in place. */
const SONG_MAX_MS = 8 * 60_000;
/** How far into a stream its text may start; a larger number is not believed. */
const MAX_TEXT_OFFSET = 64 * 1024;
/** The text's length is one byte, counted in sixteens. */
const LENGTH_UNIT = 16;

/** Army Radio's file for Galgalatz and Galei Tzahal: the song on now, and when it started. */
export function parseFeed(xml: string, now: number): NowPlaying | null {
  const current = /<Current>([\s\S]*?)<\/Current>/.exec(xml)?.[1];
  if (!current) return null;
  const updated = xmlText(xml, 'updated');
  // The start is Israel time without saying so; the file's own time carries the offset.
  const offset = /[+-]\d\d:\d\d$/.exec(updated)?.[0] ?? '';
  const startedAt = Date.parse(xmlText(current, 'startTime') + offset);
  const isStale = !(now - Date.parse(updated) < FEED_STALE_MS);
  if (isStale || !(now - startedAt < SONG_MAX_MS)) return null;
  const title = cleanTitle(xmlText(current, 'titleName'));
  return title ? { title, artist: cleanTitle(xmlText(current, 'artistName')) } : null;
}

async function readFeed(feed: string) {
  const response = await fetch(
    `https://glzxml.blob.core.windows.net/dalet/${feed}-onair/onair.xml`,
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  return response.ok ? parseFeed(await response.text(), Date.now()) : null;
}

/** The line of text an Icecast stream carries: "StreamTitle='…';". */
export function parseStreamText(bytes: Uint8Array): NowPlaying | null {
  const text = new TextDecoder().decode(bytes);
  const title = cleanTitle(/StreamTitle='([\s\S]*?)';/.exec(text)?.[1] ?? '');
  return title ? { title, artist: null } : null;
}

/** Reads a stream just up to its first line of text, and hangs up. */
async function readStream(url: string): Promise<NowPlaying | null> {
  const response = await fetch(url, {
    headers: { 'Icy-MetaData': '1' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const reader = response.body?.getReader();
  if (!reader) return null;
  try {
    const offset = Number(response.headers.get('icy-metaint'));
    if (!response.ok || !(offset > 0 && offset <= MAX_TEXT_OFFSET)) return null;
    let skipped = 0;
    let length: number | null = null;
    const text: number[] = [];
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return null;
      let start = Math.min(offset - skipped, value.length);
      skipped += start;
      if (length === null && start < value.length) {
        length = (value[start] ?? 0) * LENGTH_UNIT;
        start += 1;
      }
      if (length === null) continue;
      text.push(...value.subarray(start, start + length - text.length));
      if (text.length >= length) return parseStreamText(Uint8Array.from(text));
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

/** A station's first link in the channel list. */
async function savedSource(stationId: string, env: Pick<Env, 'KV'>): Promise<string | undefined> {
  const channels = parseChannels(await env.KV.get(KV_KEYS.channels, 'json'));
  return channels.find((channel) => channel.id === stationId)?.sources[0];
}

/** What a listed station plays now; null when it does not say, or cannot be reached. */
export async function readNowPlaying(
  stationId: string,
  env: Pick<Env, 'KV'>,
): Promise<NowPlaying | null> {
  const station = Object.hasOwn(NOW_PLAYING_STATIONS, stationId)
    ? NOW_PLAYING_STATIONS[stationId]
    : undefined;
  if (!station) return null;
  try {
    if (station.from === 'feed') return await readFeed(station.feed);
    const url = await savedSource(stationId, env);
    return url ? await readStream(url) : null;
  } catch {
    // A station that does not answer simply has no title for now.
    return null;
  }
}
