import { withoutUnsafeCharacters } from './cleanText.ts';
import { isRecord } from './isRecord.ts';

/** What a radio station says it is playing right now. */
export interface NowPlaying {
  title: string;
  /** Null when the station gives one line of text, not a song and its artist. */
  artist: string | null;
}

/**
 * The stations that say what they play, and where: `feed`, the broadcaster's own file (named
 * here); `stream`, a line inside the audio stream itself. Most stations send nothing, or an
 * advertisement for their streaming company, so this is a list and not a guess.
 */
export const NOW_PLAYING_STATIONS: Readonly<
  Record<string, { from: 'feed'; feed: string } | { from: 'stream' }>
> = {
  'radio-galgalatz': { from: 'feed', feed: 'glglz' },
  'radio-galei-zahal': { from: 'feed', feed: 'glz' },
  'radio-kol-rega': { from: 'stream' },
  'radio-lbc': { from: 'stream' },
  'radio-lbc-news': { from: 'stream' },
  'radio-dlf': { from: 'stream' },
  'radio-wnyc': { from: 'stream' },
};

export const hasNowPlaying = (stationId: string) => Object.hasOwn(NOW_PLAYING_STATIONS, stationId);

const MAX_LENGTH = 120;
/** Texts that name no song: the streaming company, or letters lost on the way ("???? ??"). */
const NOT_A_TITLE = /powered by|^cdn\b|\?{2}|\uFFFD|^unknown$/i;

/** A title fit to show, or null when it is empty or says nothing. */
export function cleanTitle(text: string): string | null {
  const title = withoutUnsafeCharacters(text).replace(/\s+/g, ' ').slice(0, MAX_LENGTH).trim();
  return /[\p{L}\p{N}]/u.test(title) && !NOT_A_TITLE.test(title) ? title : null;
}

/** The Worker's answer, checked; null when nothing is known. */
export function parseNowPlaying(data: unknown): NowPlaying | null {
  if (!isRecord(data) || !isRecord(data.nowPlaying)) return null;
  const { title, artist } = data.nowPlaying;
  const shown = typeof title === 'string' ? cleanTitle(title) : null;
  if (!shown) return null;
  return { title: shown, artist: typeof artist === 'string' ? cleanTitle(artist) : null };
}
