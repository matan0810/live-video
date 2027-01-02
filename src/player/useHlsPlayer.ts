import type Hls from 'hls.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayerStatus } from './playerStatus';
import { isRenewal, type Playable } from './isRenewal';
import { playSources } from './playSources';
import { SourceRounds } from './recovery';
import { nativeLiveWindow, rangePairs, type LiveWindow } from './liveWindow';

export type { LiveWindow } from './liveWindow';

/**
 * Plays the first working HLS source on a <video> element.
 *
 * Sources are tried in order; when one fails before playing, the next is loaded, and only
 * when all of them fail does the status become `error`. A source that has played is kept
 * through network drops (retried with back-off, and at once when the device is back
 * online) and through freezes (restarted), and dropped only when that keeps failing.
 * Uses hls.js for HLS where Media Source Extensions exist and the browser's own player
 * otherwise, and for plain audio streams (radio).
 *
 * A server that refuses (HTTP 401, 403, 429) is not asked again at the same pace: recovery.ts.
 *
 * A channel the viewer paused stays paused through all of that, until they play it.
 *
 * `keepsSound`: the main player follows the viewer's sound choice and records it. Multi-view
 * tiles do not: they are muted and unmuted by which one is heard, not by the viewer's choice.
 *
 * Links that a person's server renews, or that are over, do not stop what plays (isRenewal.ts).
 *
 * `isWaiting`: nothing is loaded until it turns false. A channel with no link says so at once.
 */
export function useHlsPlayer(channel: Playable, { keepsSound = false, isWaiting = false } = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  /** The source playing is a plain audio stream (radio), which keeps no past to rewind to. */
  const isPlainAudioRef = useRef(false);
  /** The sources the viewer paused: loading them again must not start the sound. */
  const pausedSources = useRef<readonly string[] | null>(null);
  const roundsRef = useRef<SourceRounds | null>(null);
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [isAutoMuted, setIsAutoMuted] = useState(false);
  /** Whether hls.js plays the current source (its audio can be processed), or the browser. */
  const [isHlsJs, setIsHlsJs] = useState(false);
  /** Why the last source failed, shown under the error message to help diagnose a channel. */
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  /** All sources failed: how long until they are worth loading again, or null for never. */
  const [retryIn, setRetryIn] = useState<number | null>(null);

  // Reset the status during render when the channel changes, so the previous
  // channel's status is never shown for the new one.
  const [active, setActive] = useState(channel);
  const isKept = status === 'playing' && isRenewal(active, channel);
  if (active.sources !== channel.sources && !isKept) {
    setActive(channel);
    setStatus('loading');
    setErrorDetail(null);
    // The new channel starts with the viewer's own sound; muting for autoplay is decided anew.
    setIsAutoMuted(false);
  }

  const { sources } = active;
  const waits = isWaiting && sources.length > 0;
  const lastRef = useRef(active);

  useEffect(() => {
    const last = lastRef.current;
    lastRef.current = active;
    // Paused, it stays so when its links take the place of others.
    if (pausedSources.current === last.sources && isRenewal(last, active)) {
      pausedSources.current = active.sources;
    }
  }, [active]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || waits) return;
    if (roundsRef.current?.sources !== sources) roundsRef.current = new SourceRounds(sources);

    return playSources(video, sources, {
      keepsSound,
      held: pausedSources,
      rounds: roundsRef.current,
      events: {
        onStatus: setStatus,
        onRetryIn: setRetryIn,
        onError: setErrorDetail,
        onAutoMuted: setIsAutoMuted,
        onHls: (hls) => (hlsRef.current = hls),
        onHlsJs: setIsHlsJs,
        onPlainAudio: (isPlainAudio) => (isPlainAudioRef.current = isPlainAudio),
      },
    });
  }, [sources, attempt, keepsSound, waits]);

  /** Loads the channel again; one that is paused stays so. */
  const reload = useCallback(() => {
    setStatus('loading');
    setIsAutoMuted(false);
    setAttempt((current) => current + 1);
  }, []);

  /** The viewer asks for it again, so it plays, and every source gets its chance. */
  const retry = useCallback(() => {
    roundsRef.current = null;
    pausedSources.current = null;
    reload();
  }, [reload]);

  /** Pauses it even while it has nothing to play: a channel that comes back stays silent. */
  const pause = useCallback(() => {
    pausedSources.current = sources;
    videoRef.current?.pause();
  }, [sources]);

  const unmute = useCallback(() => {
    if (videoRef.current) videoRef.current.muted = false;
  }, []);

  const getLiveWindow = useCallback((): LiveWindow | null => {
    const video = videoRef.current;
    if (!video) return null;

    const hls = hlsRef.current;
    if (hls) {
      const details = hls.latestLevelDetails;
      if (!details?.live) return null;
      return { start: details.fragmentStart, end: hls.liveSyncPosition ?? details.edge };
    }

    return nativeLiveWindow(video.duration, rangePairs(video.seekable), isPlainAudioRef.current);
  }, []);

  return {
    videoRef,
    hlsRef,
    status: waits ? ('waiting' as const) : status,
    errorDetail,
    retryIn,
    retry,
    reload,
    pause,
    isAutoMuted,
    unmute,
    getLiveWindow,
    isHlsJs,
  };
}
