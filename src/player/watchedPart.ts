import type { LiveWindow } from './liveWindow';

/**
 * Most channels keep only a minute for going back. What the viewer already watched is still
 * in the browser's memory, so they can go back over that too, from the moment they opened
 * the channel. The browser may let go of it earlier, in a high quality.
 */
export const WATCHED_MAX_SECONDS = 600;
/** How far ahead the player loads by itself (hls.js's own default). */
export const DEFAULT_AHEAD_SECONDS = 30;
/** Pieces of the broadcast this close together play as one. */
const MAX_GAP_SECONDS = 0.5;

/** The stream's window, begun earlier where memory holds what came before it, with no hole. */
export function withWatchedPart(
  stream: LiveWindow,
  buffered: readonly (readonly [number, number])[],
): LiveWindow {
  let start = stream.start;
  for (const [from, to] of [...buffered].reverse()) {
    if (from < start && to >= start - MAX_GAP_SECONDS) start = from;
  }
  const earliest = Math.max(start, stream.end - WATCHED_MAX_SECONDS);
  return { start: Math.min(stream.start, earliest), end: stream.end };
}

/**
 * How far ahead to load for a viewer this far behind live. In a stream that keeps little,
 * everything up to live must be loaded now: by the time they get there it would be gone.
 */
export function secondsToLoadAhead(behindLive: number, streamSeconds: number): number {
  if (streamSeconds >= WATCHED_MAX_SECONDS) return DEFAULT_AHEAD_SECONDS;
  return Math.min(WATCHED_MAX_SECONDS, Math.max(0, behindLive) + DEFAULT_AHEAD_SECONDS);
}
