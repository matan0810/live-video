import { useCallback, useEffect, useState, type RefObject } from 'react';
import type Hls from 'hls.js';
import { isSameTimeline, rangePairs, type LiveWindow } from './liveWindow';
import { secondsToLoadAhead, withWatchedPart } from './watchedPart';

/** Streams with a shorter seekable window than this are treated as live-only. */
const MIN_REWIND_WINDOW_SECONDS = 60;
/** Being this close to the live edge still counts as watching live. */
const LIVE_TOLERANCE_SECONDS = 15;
const POLL_INTERVAL_MS = 1000;

interface DvrState {
  canRewind: boolean;
  secondsBehindLive: number;
  /** How far back the viewer can go, measured from the live edge. */
  windowSeconds: number;
  /** How much of that the stream itself keeps, so it is there on a later visit too. */
  streamSeconds: number;
}

const INITIAL_STATE: DvrState = {
  canRewind: false,
  secondsBehindLive: 0,
  windowSeconds: 0,
  streamSeconds: 0,
};

function isSameState(a: DvrState, b: DvrState) {
  return (
    a.canRewind === b.canRewind &&
    a.secondsBehindLive === b.secondsBehindLive &&
    a.windowSeconds === b.windowSeconds &&
    a.streamSeconds === b.streamSeconds
  );
}

/**
 * Rewind ("DVR") support for live streams: over what the playlist keeps, and with hls.js also
 * over what was already watched (watchedPart.ts).
 * Reports whether rewinding is possible and how far behind live playback is,
 * and exposes relative seeking plus a jump back to the live edge.
 */
export function useDvr(
  videoRef: RefObject<HTMLVideoElement | null>,
  hlsRef: RefObject<Hls | null>,
  getStreamWindow: () => LiveWindow | null,
) {
  const [state, setState] = useState(INITIAL_STATE);

  const getLiveWindow = useCallback((): LiveWindow | null => {
    const stream = getStreamWindow();
    const video = videoRef.current;
    if (!stream || !video || !hlsRef.current) return stream;
    return withWatchedPart(stream, rangePairs(video.buffered));
  }, [videoRef, hlsRef, getStreamWindow]);

  useEffect(() => {
    const update = () => {
      const video = videoRef.current;
      const stream = getStreamWindow();
      const liveWindow = getLiveWindow();
      const next: DvrState =
        video && stream && liveWindow && isSameTimeline(stream, video.currentTime)
          ? {
              canRewind: liveWindow.end - liveWindow.start >= MIN_REWIND_WINDOW_SECONDS,
              secondsBehindLive: Math.max(0, Math.round(liveWindow.end - video.currentTime)),
              windowSeconds: Math.floor(liveWindow.end - liveWindow.start),
              streamSeconds: Math.floor(stream.end - stream.start),
            }
          : INITIAL_STATE;
      if (hlsRef.current) {
        hlsRef.current.config.maxBufferLength = secondsToLoadAhead(
          next.secondsBehindLive,
          next.streamSeconds,
        );
      }
      setState((current) => (isSameState(current, next) ? current : next));
    };

    const interval = setInterval(update, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [videoRef, hlsRef, getStreamWindow, getLiveWindow]);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current;
      const liveWindow = getLiveWindow();
      if (!video || !liveWindow) return;
      const target = video.currentTime + deltaSeconds;
      video.currentTime = Math.min(liveWindow.end, Math.max(liveWindow.start, target));
    },
    [videoRef, getLiveWindow],
  );

  /** Moves to a point `seconds` behind the live edge, as a timeline does. */
  const seekBehind = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      const liveWindow = getLiveWindow();
      if (!video || !liveWindow) return;
      const target = liveWindow.end - seconds;
      video.currentTime = Math.min(liveWindow.end, Math.max(liveWindow.start, target));
      setState((current) => ({ ...current, secondsBehindLive: Math.max(0, Math.round(seconds)) }));
    },
    [videoRef, getLiveWindow],
  );

  const goLive = useCallback(() => {
    const video = videoRef.current;
    const liveWindow = getLiveWindow();
    if (!video || !liveWindow) return;
    video.currentTime = liveWindow.end;
    void video.play().catch(() => undefined);
  }, [videoRef, getLiveWindow]);

  return {
    ...state,
    /** Only a stream that keeps its past can bring a returning viewer back to their place. */
    canResume: state.streamSeconds >= MIN_REWIND_WINDOW_SECONDS,
    isLive: state.secondsBehindLive <= LIVE_TOLERANCE_SECONDS,
    seekBy,
    seekBehind,
    goLive,
  };
}
