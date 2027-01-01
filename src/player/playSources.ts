import type Hls from 'hls.js';
import { isHlsSource } from '../../shared/channels/sources';
import { loadHls } from './loadHls';
import { onPlay } from './onPlay';
import type { PlayerStatus } from './playerStatus';
import { networkRetryDelay, RestartBudget, StallWatch, type SourceRounds } from './recovery';
import { applySound, rememberSound } from './soundChoice';
import { startHls } from './startHls';

const NATIVE_HLS_TYPE = 'application/vnd.apple.mpegurl';
/** A source that has not started playing by then is treated as failed, e.g. an unsupported codec. */
const START_TIMEOUT_MS = 20_000;
/** Video that should be playing but has not moved for this long is restarted. */
const STALL_MS = 15_000;
const WATCH_INTERVAL_MS = 2000;
/** More restarts than this within the window and the source is considered broken. */
const MAX_RESTARTS = 2;
const RESTART_WINDOW_MS = 5 * 60_000;

function hasMediaSource() {
  return 'MediaSource' in window || 'ManagedMediaSource' in window;
}

/** What the player is told as it goes. */
export interface PlaybackEvents {
  onStatus: (status: PlayerStatus) => void;
  /** All have failed: how long until they are worth loading again, or null for never. */
  onRetryIn: (delayMs: number | null) => void;
  /** Why the last source failed. */
  onError: (detail: string) => void;
  onAutoMuted: (isAutoMuted: boolean) => void;
  /** The hls.js instance that plays the current source; null while there is none. */
  onHls: (hls: Hls | null) => void;
  /** Whether hls.js plays the current source, or the browser. */
  onHlsJs: (isHlsJs: boolean) => void;
  /** Whether the current source is a plain audio stream (radio), not HLS. */
  onPlainAudio: (isPlainAudio: boolean) => void;
}

interface PlaybackOptions {
  /** Follows the viewer's sound choice and records it. */
  keepsSound: boolean;
  /** The sources the viewer paused: loading them again must not start the sound. */
  held: { current: readonly string[] | null };
  /** Which of the sources may be tried now; it outlives each loading of the channel. */
  rounds: SourceRounds;
  events: PlaybackEvents;
}

/**
 * Plays the first source that works on the element and keeps it playing: see useHlsPlayer.
 * Answers what stops it and lets everything go.
 */
export function playSources(
  video: HTMLVideoElement,
  sources: readonly string[],
  { keepsSound, held, rounds, events }: PlaybackOptions,
): () => void {
  let hls: Hls | null = null;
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

  const isHeld = () => held.current === sources;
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
      events.onAutoMuted(true);
      video.play().catch(() => undefined);
    });
  };

  const unload = () => {
    clearTimeout(startTimeout);
    clearTimeout(retryTimeout);
    isWaitingForNetwork = false;
    hls?.destroy();
    hls = null;
    events.onHls(null);
    video.removeAttribute('src');
    video.load();
  };

  const loadNextSource = (detail: string) => {
    if (isDisposed) return;
    events.onError(detail);
    unload();
    sourceIndex += 1;
    hasPlayed = false;
    restarts = new RestartBudget(MAX_RESTARTS, RESTART_WINDOW_MS);
    events.onStatus('loading');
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
    events.onStatus('loading');
    void load();
  };

  const refuse = () => {
    const source = sources[sourceIndex];
    if (source !== undefined) rounds.refuse(source);
  };

  /** A source that has played lost the network: try it again rather than drop it. */
  const recoverNetwork = (lost: Hls, detail: string, isRefused: boolean) => {
    if (navigator.onLine === false) {
      // Nothing to retry until the device is back online; the `online` handler resumes.
      isWaitingForNetwork = true;
      events.onStatus('loading');
      return;
    }
    const delay = networkRetryDelay(networkAttempts, isRefused);
    if (delay === null) {
      if (isRefused) refuse();
      loadNextSource(detail);
      return;
    }
    networkAttempts += 1;
    events.onStatus('loading');
    clearTimeout(retryTimeout);
    retryTimeout = setTimeout(() => lost.startLoad(), delay);
  };

  const load = async () => {
    while (sourceIndex < sources.length && !rounds.mayTry(sources[sourceIndex] ?? '')) {
      sourceIndex += 1;
    }
    const source = sources[sourceIndex];
    if (source === undefined) {
      events.onRetryIn(rounds.next());
      events.onStatus('error');
      return;
    }

    // A plain audio stream (radio over Icecast) is the browser's own to play; hls.js is
    // loaded only for HLS playlists.
    const isHls = isHlsSource(source);
    events.onPlainAudio(!isHls);
    let HlsClass: typeof Hls | null;
    try {
      HlsClass = isHls && hasMediaSource() ? await loadHls() : null;
    } catch (error) {
      loadNextSource(error instanceof Error ? error.message : 'Could not load the player');
      return;
    }
    if (isDisposed) return;
    // Paused, it may load as slowly as the browser likes; playing starts the clock.
    if (!isHeld()) watchStart();

    events.onHlsJs(isHls && Boolean(HlsClass?.isSupported()));
    if (!isHls) {
      video.src = source;
    } else if (HlsClass?.isSupported()) {
      hls = startHls(HlsClass, video, source, {
        onProgress: () => (networkAttempts = 0),
        // Attaching the media again leaves it paused.
        onRecovered: play,
        onNetworkLost: (lost, detail, isRefused) => {
          if (hasPlayed) {
            recoverNetwork(lost, detail, isRefused);
            return;
          }
          if (isRefused) refuse();
          loadNextSource(detail);
        },
        onFailed: loadNextSource,
      });
      events.onHls(hls);
    } else if (video.canPlayType(NATIVE_HLS_TYPE)) {
      video.src = source;
    } else {
      events.onRetryIn(rounds.next());
      events.onStatus('error');
      return;
    }
    play();
  };

  const handlePlaying = () => {
    clearTimeout(startTimeout);
    hasPlayed = true;
    const source = sources[sourceIndex];
    if (source !== undefined) rounds.accept(source);
    events.onStatus('playing');
  };
  // Loading resets the element without a pause event, so each one is somebody's doing.
  const handlePause = () => {
    if (!video.ended) held.current = sources;
  };
  const handlePlay = () => {
    held.current = null;
    if (!hasPlayed) watchStart();
  };
  /** Loaded while paused: as good as playing, and the controls wait for the viewer. */
  const handleLoaded = () => {
    if (isHeld()) handlePlaying();
  };
  const handleVolumeChange = () => {
    if (!video.muted) {
      isMutedForAutoplay = false;
      events.onAutoMuted(false);
    }
    if (keepsSound && !isMutedForAutoplay) rememberSound(video);
  };
  const handleNativeError = () => {
    // With hls.js, failures are reported through its own ERROR event instead.
    if (hls || !video.error) return;
    const detail = `media error ${video.error.code}`;
    if (hasPlayed) restart(detail);
    else loadNextSource(detail);
  };
  const handleOnline = () => {
    if (!hasPlayed) return;
    // Back online: retry now instead of waiting out the back-off.
    clearTimeout(retryTimeout);
    networkAttempts = 0;
    if (hls) {
      if (isWaitingForNetwork || video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        isWaitingForNetwork = false;
        hls.startLoad();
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
  const stopPlayListener = onPlay(video, handlePlay);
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
    stopPlayListener();
    video.removeEventListener('loadeddata', handleLoaded);
    video.removeEventListener('volumechange', handleVolumeChange);
    video.removeEventListener('error', handleNativeError);
    window.removeEventListener('online', handleOnline);
    unload();
  };
}
