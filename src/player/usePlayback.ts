import { useEffect, type RefObject } from 'react';
import type { Channel, ChannelGroup } from '../channels';
import { displayName } from '../channels/displayName';
import { isRadio } from '../channels/isRadio';
import { isAppleMobile } from '../device';
import { useI18n } from '../i18n/context';
import { useCounted } from '../usage/useCounted';
import { UNSUPPORTED_FORMAT } from './codecSupport';
import type { PlayerStatus } from './playerStatus';
import { ROUND_MS } from './recovery';
import { useAutoPictureInPicture } from './useAutoPictureInPicture';
import { useAutoRetry } from './useAutoRetry';
import { useDvr } from './useDvr';
import { useHlsPlayer } from './useHlsPlayer';
import { useLoudnessLevelling } from './useLoudnessLevelling';
import { usePlayerMenu } from './usePlayerMenu';
import { useResumePosition } from './useResumePosition';
import { useRetryFeedback } from './useRetryFeedback';
import { useStartOnPlay } from './useStartOnPlay';
import { useStation } from './useStation';

interface PlaybackOptions {
  channel: Channel & { group?: ChannelGroup };
  /** The site just opened: the channel is shown, and `onStart` is told once it is played. */
  isWaiting: boolean;
  onStart: () => void;
  onStatusChange?: (channelId: string, status: PlayerStatus) => void;
  onStep: (offset: 1 | -1) => void;
  resumeMaxAgeMs: number;
}

/**
 * Everything about playing one channel: the stream and its recovery, rewinding, the kept
 * place, the "⋮" menu, a station's song and programmes. The player only draws it.
 */
export function usePlayback({
  channel,
  isWaiting,
  onStart,
  onStatusChange,
  onStep,
  resumeMaxAgeMs,
}: PlaybackOptions): Playback {
  const stream = useHlsPlayer(channel.sources, { keepsSound: true, isWaiting });
  const { videoRef, hlsRef, status, errorDetail, retryIn, reload, pause } = stream;
  useStartOnPlay(videoRef, isWaiting, onStart);
  const { isRetrying, retryWithFeedback } = useRetryFeedback(stream.retry);
  const dvr = useDvr(videoRef, hlsRef, stream.getLiveWindow);
  useResumePosition(channel.id, status, dvr, resumeMaxAgeMs);
  const { language } = useI18n();
  const name = displayName(channel, language);
  const radio = isRadio(channel);
  const station = useStation(videoRef, {
    channel,
    name,
    isOnAir: radio && status === 'playing',
    pause,
    onStep,
  });
  useCounted(radio ? 'radio' : 'tv', status === 'playing');
  useCounted('recording', station.episodes.isActive);
  const menu = usePlayerMenu(videoRef, hlsRef, channel.id, dvr, station.pauseAll);
  useAutoPictureInPicture(videoRef, !radio && status === 'playing');
  // Not on iPhones and iPads: playing on with the screen locked is not sure there once the
  // sound goes through Web Audio, and it cannot be tested from here.
  useLoudnessLevelling(videoRef, !radio && stream.isHlsJs && !isAppleMobile(), channel.id);

  useEffect(() => {
    onStatusChange?.(channel.id, status);
  }, [channel.id, status, onStatusChange]);

  // A channel kept on the list without a working link has nothing to retry.
  const hasNoLink = channel.sources.length === 0;
  const isUnsupportedFormat = errorDetail === UNSUPPORTED_FORMAT;
  // Nothing changes by retrying a channel with no link or one this browser cannot play.
  useAutoRetry(status, reload, hasNoLink || isUnsupportedFormat ? null : retryIn);
  // A channel without sound has nothing to unmute.
  const canUnmute =
    status === 'playing' && stream.isAutoMuted && !channel.limits?.includes('no-sound');

  return {
    videoRef,
    name,
    radio,
    status,
    dvr,
    station,
    menu,
    unmute: canUnmute ? stream.unmute : null,
    problem: {
      hasNoLink,
      isUnsupportedFormat,
      isRefused: retryIn === null || retryIn > ROUND_MS,
      errorDetail,
      onRetry: retryWithFeedback,
      isRetrying,
    },
  };
}

export interface Playback {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** The channel's name in the interface's language. */
  name: string;
  radio: boolean;
  status: PlayerStatus;
  dvr: ReturnType<typeof useDvr>;
  station: ReturnType<typeof useStation>;
  menu: ReturnType<typeof usePlayerMenu>;
  /** Turns on the sound the browser started without; null when there is nothing to turn on. */
  unmute: (() => void) | null;
  /** What the message over a channel that does not play says and offers. */
  problem: {
    hasNoLink: boolean;
    isUnsupportedFormat: boolean;
    /** Every link of it was refused: it is tried again rarely, or no more. */
    isRefused: boolean;
    errorDetail: ReturnType<typeof useHlsPlayer>['errorDetail'];
    onRetry: () => void;
    isRetrying: boolean;
  };
}
