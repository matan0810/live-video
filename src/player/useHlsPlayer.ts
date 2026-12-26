import { applySound, rememberSound } from './soundChoice';
import type Hls from 'hls.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isHlsSource, resolveStreamUrl } from '../../shared/channels/sources';
import { UNSUPPORTED_FORMAT } from './codecSupport';
import { nativeLiveWindow, rangePairs, type LiveWindow } from './liveWindow';
import { WATCHED_MAX_SECONDS } from './watchedPart';
import { networkRetryDelay, RestartBudget, StallWatch } from './recovery';

export type PlayerStatus = 'loading' | 'playing' | 'error';

export type { LiveWindow } from './liveWindow';

const NATIVE_HLS_TYPE = 'application/vnd.apple.mpegurl';
/** A source that has not started playing by then is treated as failed, e.g. an unsupported codec. */
const START_TIMEOUT_MS = 20_000;
/** Video that should be playing but has not moved for this long is restarted. */
const STALL_MS = 15_000;
const WATCH_INTERVAL_MS = 2000;
/** More restarts than this within the window and the source is considered broken. */
const MAX_RESTARTS = 2;
const RESTART_WINDOW_MS = 5 * 60_000;

// hls.js is most of the site's weight; it loads after the page shows, and only once.
let hlsModule: Promise<typeof Hls> | null = null;
function loadHls() {
  hlsModule ??= import('hls.js')
    .then((module) => module.default)
    .catch((error: unknown) => {
      // The network dropped while it loaded: the next attempt asks again.
      hlsModule = null;
      throw error;
    });
  return hlsModule;
}

function hasMediaSource() {
  return 'MediaSource' in window || 'ManagedMediaSource' in window;
}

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
 * A channel the viewer paused stays paused through all of that, until they play it.
 *
 * `keepsSound`: the main player follows the viewer's sound choice and records it. Multi-view
 * tiles do not: they are muted and unmuted by which one is heard, not by the viewer's choice.
 */
export function useHlsPlayer(sources: readonly string[], { keepsSound = false } = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  /** The source playing is a plain audio stream (radio), which keeps no past to rewind to. */
  const isPlainAudioRef = useRef(false);
  /** The sources the viewer paused: loading them again must not start the sound. */
  const pausedSources = useRef<readonly string[] | null>(null);
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [isAutoMuted, setIsAutoMuted] = useState(false);
  /** Whether hls.js plays the current source (its audio can be processed), or the browser. */
  const [isHlsJs, setIsHlsJs] = useState(false);
  /** Why the last source failed, shown under the error message to help diagnose a channel. */
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  // Reset the status during render when the channel changes, so the previous
  // channel's status is never shown for the new one.
  const [activeSources, setActiveSources] = useState(sources);
  if (activeSources !== sources) {
    setActiveSources(sources);
    setStatus('loading');
    setErrorDetail(null);
    // The new channel starts with the viewer's own sound; muting for autoplay is decided anew.
    setIsAutoMuted(false);
  }

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let sourceIndex = 0;
    let isDisposed = false;
    let hasPlayed = false;
    let networkAttempts = 0;
    let startTimeout: ReturnType<typeof setTimeout> | undefined;
    let retryTimeout: ReturnType<typeof setTimeout> | undefined;
    let isWaitingForNetwork = false;
    const stallWatch = new StallWatch(STALL_MS);
    let restarts = new RestartBudget(MAX_RESTARTS, RESTART_WINDOW_MS);
    // Muted by the browser's autoplay rule, not by the viewer: not their choice to keep.
    let isMutedForAutoplay = false;
    if (keepsSound) applySound(video);

    const isHeld = () => pausedSources.current === sources;
    const watchStart = () => {
      clearTimeout(startTimeout);
      startTimeout = setTimeout(() => loadNextSource('did not start in time'), START_TIMEOUT_MS);
    };

    const play = () => {
      if (isHeld()) return;
      video.play().catch((error: unknown) => {
        const isAutoplayBlocked = error instanceof DOMException && error.name === 'NotAllowedError';
        if (isDisposed || !isAutoplayBlocked) return;
        // Browsers only allow autoplay without a user gesture when muted.
        isMutedForAutoplay = true;
        video.muted = true;
        setIsAutoMuted(true);
        video.play().catch(() => undefined);
      });
    };

    const unload = () => {
      clearTimeout(startTimeout);
      clearTimeout(retryTimeout);
      isWaitingForNetwork = false;
      hlsRef.current?.destroy();
      hlsRef.current = null;
      video.removeAttribute('src');
      video.load();
    };

    const loadNextSource = (detail: string) => {
      if (isDisposed) return;
      setErrorDetail(detail);
      unload();
      sourceIndex += 1;
      hasPlayed = false;
      restarts = new RestartBudget(MAX_RESTARTS, RESTART_WINDOW_MS);
      setStatus('loading');
      void load();
    };

    /** Loads the same source again from scratch, or gives up on it when that keeps happening. */
    const restart = (detail: string) => {
      if (isDisposed) return;
      if (!restarts.take(Date.now())) {
        loadNextSource(detail);
        return;
      }
      unload();
      // Until it plays again, the start timeout watches it, not the stall watch.
      hasPlayed = false;
      setStatus('loading');
      void load();
    };

    /** A source that has played lost the network: try it again rather than drop it. */
    const recoverNetwork = (hls: Hls, detail: string) => {
      if (navigator.onLine === false) {
        // Nothing to retry until the device is back online; the `online` handler resumes.
        isWaitingForNetwork = true;
        setStatus('loading');
        return;
      }
      const delay = networkRetryDelay(networkAttempts);
      if (delay === null) {
        loadNextSource(detail);
        return;
      }
      networkAttempts += 1;
      setStatus('loading');
      clearTimeout(retryTimeout);
      retryTimeout = setTimeout(() => hls.startLoad(), delay);
    };

    const load = async () => {
      const source = sources[sourceIndex];
      if (source === undefined) {
        setStatus('error');
        return;
      }

      // A plain audio stream (radio over Icecast) is the browser's own to play; hls.js is
      // loaded only for HLS playlists.
      const isHls = isHlsSource(source);
      isPlainAudioRef.current = !isHls;
      let url: string;
      let HlsClass: typeof Hls | null = null;
      try {
        [url, HlsClass] = await Promise.all([
          resolveStreamUrl(source),
          isHls && hasMediaSource() ? loadHls() : null,
        ]);
      } catch (error) {
        loadNextSource(error instanceof Error ? error.message : 'Could not resolve the stream');
        return;
      }
      if (isDisposed) return;
      // Paused, it may load as slowly as the browser likes; playing starts the clock.
      if (!isHeld()) watchStart();

      setIsHlsJs(isHls && Boolean(HlsClass?.isSupported()));
      if (!isHls) {
        video.src = url;
      } else if (HlsClass?.isSupported()) {
        // Never fetch more pixels than the player shows: a small player on a phone
        // otherwise downloads full HD it cannot display. Beyond double density the
        // difference is not visible, so very dense phone screens count as double.
        const hls = new HlsClass({
          capLevelToPlayerSize: true,
          maxDevicePixelRatio: 2,
          backBufferLength: WATCHED_MAX_SECONDS,
        });
        let hasTriedMediaRecovery = false;
        hls.on(HlsClass.Events.FRAG_LOADED, () => {
          networkAttempts = 0;
        });
        hls.on(HlsClass.Events.ERROR, (_event, data) => {
          if (!data.fatal || !HlsClass) return;
          // A format the browser cannot decode (HEVC in most desktop browsers) comes as a
          // media error, but no recovery helps: move on, and say why.
          if (data.details === HlsClass.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR) {
            loadNextSource(UNSUPPORTED_FORMAT);
            return;
          }
          if (data.type === HlsClass.ErrorTypes.MEDIA_ERROR && !hasTriedMediaRecovery) {
            hasTriedMediaRecovery = true;
            hls.recoverMediaError();
            // Attaching the media again leaves it paused.
            play();
            return;
          }
          const code = data.response?.code;
          const detail = code ? `${data.details} (HTTP ${code})` : data.details;
          if (hasPlayed && data.type === HlsClass.ErrorTypes.NETWORK_ERROR) {
            recoverNetwork(hls, detail);
          } else {
            loadNextSource(detail);
          }
        });
        hls.loadSource(url);
        hls.attachMedia(video);
        hlsRef.current = hls;
      } else if (video.canPlayType(NATIVE_HLS_TYPE)) {
        video.src = url;
      } else {
        setStatus('error');
        return;
      }
      play();
    };

    const handlePlaying = () => {
      clearTimeout(startTimeout);
      hasPlayed = true;
      setStatus('playing');
    };
    // Loading resets the element without a pause event, so each one is somebody's doing.
    const handlePause = () => {
      if (!video.ended) pausedSources.current = sources;
    };
    const handlePlay = () => {
      pausedSources.current = null;
      if (!hasPlayed) watchStart();
    };
    /** Loaded while paused: as good as playing, and the controls wait for the viewer. */
    const handleLoaded = () => {
      if (isHeld()) handlePlaying();
    };
    const handleVolumeChange = () => {
      if (!video.muted) {
        isMutedForAutoplay = false;
        setIsAutoMuted(false);
      }
      if (keepsSound && !isMutedForAutoplay) rememberSound(video);
    };
    const handleNativeError = () => {
      // With hls.js, failures are reported through its own ERROR event instead.
      if (hlsRef.current || !video.error) return;
      const detail = `media error ${video.error.code}`;
      if (hasPlayed) restart(detail);
      else loadNextSource(detail);
    };
    const handleOnline = () => {
      if (!hasPlayed) return;
      // Back online: retry now instead of waiting out the back-off.
      clearTimeout(retryTimeout);
      networkAttempts = 0;
      if (hlsRef.current) {
        if (isWaitingForNetwork || video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
          isWaitingForNetwork = false;
          hlsRef.current.startLoad();
        }
      } else if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        restart('network lost');
      }
    };

    const watch = setInterval(() => {
      const shouldBeMoving = hasPlayed && !video.paused && !video.ended && !isWaitingForNetwork;
      if (stallWatch.isStalled(Date.now(), video.currentTime, shouldBeMoving)) {
        restart('stopped moving');
      }
    }, WATCH_INTERVAL_MS);

    video.addEventListener('playing', handlePlaying);
    video.addEventListener('pause', handlePause);
    video.addEventListener('play', handlePlay);
    video.addEventListener('loadeddata', handleLoaded);
    video.addEventListener('volumechange', handleVolumeChange);
    video.addEventListener('error', handleNativeError);
    window.addEventListener('online', handleOnline);
    void load();

    return () => {
      isDisposed = true;
      clearInterval(watch);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('loadeddata', handleLoaded);
      video.removeEventListener('volumechange', handleVolumeChange);
      video.removeEventListener('error', handleNativeError);
      window.removeEventListener('online', handleOnline);
      unload();
    };
  }, [sources, attempt, keepsSound]);

  /** Loads the channel again; one that is paused stays so. */
  const reload = useCallback(() => {
    setStatus('loading');
    setIsAutoMuted(false);
    setAttempt((current) => current + 1);
  }, []);

  /** The viewer asks for it again, so it plays. */
  const retry = useCallback(() => {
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
    status,
    errorDetail,
    retry,
    reload,
    pause,
    isAutoMuted,
    unmute,
    getLiveWindow,
    isHlsJs,
  };
}
