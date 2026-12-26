import { Video } from '@videojs/react/video';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Channel, ChannelGroup } from '../channels';
import { isRadio } from '../channels/isRadio';
import { isAppleMobile } from '../device';
import { logoUrl } from '../channels/logoUrl';
import { useLogoTint } from '../hooks/useLogoTint';
import { displayName } from '../channels/displayName';
import { useI18n } from '../i18n/context';
import { UNSUPPORTED_FORMAT } from './codecSupport';
import { ChannelBadge } from './ChannelBadge';
import { ChannelGuide, type GuideChannels } from './ChannelGuide';
import { PlayerCaption } from './PlayerCaption';
import { PlayerControls } from './PlayerControls';
import { PlayerFrame } from './PlayerFrame';
import { PlayerGestures } from './PlayerGestures';
import { PlayerNotices } from './PlayerNotices';
import { PlayerStatusOverlay } from './PlayerStatusOverlay';
import { RadioStage } from './RadioStage';
import { SkipIndicator } from './SkipIndicator';
import { RecentPrograms } from '../programs/RecentPrograms';
import { useAutoRetry } from './useAutoRetry';
import { useDvr } from './useDvr';
import { useFullscreen } from './useFullscreen';
import type { PlayerStatus } from './playerStatus';
import { useHlsPlayer } from './useHlsPlayer';
import { useAutoPictureInPicture } from './useAutoPictureInPicture';
import { useLoudnessLevelling } from './useLoudnessLevelling';
import { usePlayerMenu } from './usePlayerMenu';
import { useResumePosition } from './useResumePosition';
import { usePlayerControls } from './usePlayerControls';
import { usePlayerKeys } from './usePlayerKeys';
import { useStation } from './useStation';
import { useRetryFeedback } from './useRetryFeedback';
import { useChannelGuide } from './useChannelGuide';
import styles from './Player.module.css';

interface PlayerProps {
  channel: Channel & { group?: ChannelGroup };
  onStatusChange?: (channelId: string, status: PlayerStatus) => void;
  /** Extra buttons rendered at the end of the bar under the video. */
  actions?: ReactNode;
  /** What the channel guide lists, in full screen and wherever `isListHidden`. */
  guide: GuideChannels;
  /** Theatre and TV mode: the channel list is not on the page. */
  isListHidden: boolean;
  /** The channels on either side of this one. */
  neighbours: { previous: Channel | null; next: Channel | null };
  /** Switches to the next (1) or previous (-1) channel, from the system's media controls. */
  onStep: (offset: 1 | -1) => void;
  isTheaterMode: boolean;
  onToggleTheater: () => void;
  /** How old a kept place in a live stream may be (the viewer's setting); zero: none is kept. */
  resumeMaxAgeMs: number;
}

/** The logo's own colour, for the light around the picture. */
const hueStyle = (hue: number) => ({ '--channel-hue': hue }) as CSSProperties;

export function Player({
  channel,
  onStatusChange,
  actions,
  guide,
  isListHidden,
  neighbours,
  onStep,
  isTheaterMode,
  onToggleTheater,
  resumeMaxAgeMs,
}: PlayerProps) {
  const {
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
  } = useHlsPlayer(channel.sources, { keepsSound: true });
  const { isRetrying, retryWithFeedback } = useRetryFeedback(retry);
  const dvr = useDvr(videoRef, hlsRef, getLiveWindow);
  useResumePosition(channel.id, status, dvr, resumeMaxAgeMs);
  const { language } = useI18n();
  const name = displayName(channel, language);
  const radio = isRadio(channel);
  const hue = useLogoTint(channel.logo ? logoUrl(channel.logo) : null) ?? null;
  const { nowPlaying, episodes, programs, pauseAll } = useStation(videoRef, {
    channel,
    name,
    isOnAir: radio && status === 'playing',
    pause,
    onStep,
  });
  const menu = usePlayerMenu(videoRef, hlsRef, channel.id, dvr, pauseAll);
  useAutoPictureInPicture(videoRef, !radio && status === 'playing');
  // Not on iPhones and iPads: playing on with the screen locked is not sure there once the
  // sound goes through Web Audio, and it cannot be tested from here.
  useLoudnessLevelling(videoRef, !radio && isHlsJs && !isAppleMobile(), channel.id);

  const frameRef = useRef<HTMLDivElement>(null);
  const controls = usePlayerControls(videoRef);
  const fullscreen = useFullscreen(frameRef, videoRef);
  const isImmersive = fullscreen.isFullscreen || isListHidden;
  const channelGuide = useChannelGuide(isImmersive);

  usePlayerKeys({
    toggleFullscreen: fullscreen.toggle,
    toggleMute: controls.toggleMute,
    togglePlay: controls.togglePlay,
    togglePictureInPicture: radio ? null : controls.togglePictureInPicture,
    seekBy: dvr.canRewind ? dvr.seekBy : null,
  });

  useEffect(() => {
    onStatusChange?.(channel.id, status);
  }, [channel.id, status, onStatusChange]);

  // A channel kept on the list without a working link has nothing to retry.
  const hasNoLink = channel.sources.length === 0;
  const isUnsupportedFormat = errorDetail === UNSUPPORTED_FORMAT;

  // Nothing changes by retrying a channel with no link or one this browser cannot play.
  useAutoRetry(status, reload, !hasNoLink && !isUnsupportedFormat);
  // A channel without sound has nothing to unmute.
  const canUnmute = status === 'playing' && isAutoMuted && !channel.limits?.includes('no-sound');

  return (
    <div
      className={styles.player}
      data-tinted={hue !== null}
      style={hue === null ? undefined : hueStyle(hue)}
    >
      <PlayerFrame
        frameRef={frameRef}
        isImmersive={isImmersive}
        guide={
          channelGuide.isOpen && (
            <ChannelGuide
              {...guide}
              activeChannelId={channel.id}
              onClose={channelGuide.close}
              onFullscreen={fullscreen.isFullscreen ? null : fullscreen.toggle}
            />
          )
        }
      >
        {/* Radio gets an element of its own: one routed through Web Audio for levelling
            (TV) must never play a stream from another site directly, or it would be silent. */}
        <Video key={radio ? 'radio' : 'tv'} ref={videoRef} className={styles.video} playsInline />
        {radio && (
          <RadioStage channel={channel} name={name} status={status} nowPlaying={nowPlaying} />
        )}
        {/* Afresh for each channel: it listens to the element, which radio replaces. */}
        <SkipIndicator key={channel.id} videoRef={videoRef} />

        <PlayerStatusOverlay
          status={status}
          name={name}
          hasNoLink={hasNoLink}
          isUnsupportedFormat={isUnsupportedFormat}
          errorDetail={errorDetail}
          onRetry={retryWithFeedback}
          isRetrying={isRetrying}
          showsLoading={!radio}
        />

        {isImmersive && !radio && <ChannelBadge channel={channel} name={name} />}

        <PlayerNotices
          hasSleepStopped={menu.sleep.hasStopped}
          onUnmute={canUnmute ? unmute : null}
        />

        <PlayerControls
          dvr={dvr}
          isFullscreen={fullscreen.isFullscreen}
          onToggleFullscreen={fullscreen.toggle}
          onTogglePictureInPicture={controls.togglePictureInPicture}
          onStep={onStep}
          neighbours={neighbours}
          onToggleGuide={isImmersive ? channelGuide.toggle : null}
          isTheaterMode={isTheaterMode}
          onToggleTheater={onToggleTheater}
          menu={menu.settings}
          sleepMinutesLeft={menu.sleep.minutesLeft}
          hasPicture={!radio}
          isPlayable={status !== 'error'}
        />

        <PlayerGestures canSkip={dvr.canRewind} />
      </PlayerFrame>

      <PlayerCaption channel={channel} name={name} actions={actions} />
      {programs.length > 0 && !isListHidden && (
        <RecentPrograms key={channel.id} programs={programs} player={episodes} />
      )}
    </div>
  );
}
