import { isAndroid } from '../device';
import { Video } from '@videojs/react/video';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import type { Channel, ChannelGroup } from '../channels';
import { logoUrl } from '../channels/logoUrl';
import { useLogoTint } from '../hooks/useLogoTint';
import { ChannelBadge } from './ChannelBadge';
import { ChannelStart } from './ChannelStart';
import { ChannelGuide, type GuideChannels } from './ChannelGuide';
import { PlayerCaption } from './PlayerCaption';
import { PlayerControls } from './PlayerControls';
import { PlayerFrame } from './PlayerFrame';
import { PlayerGestures } from './PlayerGestures';
import { PlayerNotices } from './PlayerNotices';
import { PlayerStatusOverlay } from './PlayerStatusOverlay';
import { RadioStage } from './RadioStage';
import { SkipIndicator } from './SkipIndicator';
import type { OwnLinkOpener } from '../sources/ownLinkOpener';
import { RecentPrograms } from '../programs/RecentPrograms';
import { useFullscreen } from './useFullscreen';
import type { PlayerStatus } from './playerStatus';
import { usePlayback } from './usePlayback';
import { usePlayerControls } from './usePlayerControls';
import { usePlayerKeys } from './usePlayerKeys';
import { useChannelGuide } from './useChannelGuide';
import styles from './Player.module.css';

interface PlayerProps {
  channel: Channel & { group?: ChannelGroup };
  /** The site just opened: nothing plays until the viewer presses play. */
  isWaiting: boolean;
  onStart: () => void;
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
  /** The window of a link of one's own; null for whoever cannot set one. */
  ownLink: OwnLinkOpener | null;
}

/** The logo's own colour, for the light around the picture. */
const hueStyle = (hue: number) => ({ '--channel-hue': hue }) as CSSProperties;

export function Player({
  channel,
  isWaiting,
  onStart,
  onStatusChange,
  actions,
  guide,
  isListHidden,
  neighbours,
  onStep,
  isTheaterMode,
  onToggleTheater,
  resumeMaxAgeMs,
  ownLink,
}: PlayerProps) {
  const playback = usePlayback({
    channel,
    isWaiting,
    onStart,
    onStatusChange,
    onStep,
    resumeMaxAgeMs,
  });
  const { videoRef, name, radio, status, dvr, station, menu } = playback;
  const hue = useLogoTint(channel.logo ? logoUrl(channel.logo) : null) ?? null;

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
        <Video
          key={radio ? 'radio' : 'tv'}
          ref={videoRef}
          className={styles.video}
          playsInline
          // Leaving full screen for the home screen, Android would shrink the whole browser
          // window, its message on leaving full screen over a picture cut short.
          disablePictureInPicture={fullscreen.isFullscreen && isAndroid()}
        />
        {status === 'waiting' && (
          <ChannelStart {...{ channel, name, videoRef }} startsFocused={isListHidden} />
        )}
        {radio && status !== 'waiting' && (
          <RadioStage
            channel={channel}
            name={name}
            status={status}
            nowPlaying={station.nowPlaying}
          />
        )}
        {/* Afresh for each channel: it listens to the element, which radio replaces. */}
        <SkipIndicator key={channel.id} videoRef={videoRef} />

        <PlayerStatusOverlay
          status={status}
          name={name}
          {...playback.problem}
          showsLoading={!radio}
          ownLink={ownLink}
        />

        {isImmersive && !radio && <ChannelBadge channel={channel} name={name} />}

        <PlayerNotices hasSleepStopped={menu.sleep.hasStopped} onUnmute={playback.unmute} />

        {status !== 'waiting' && (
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
        )}

        <PlayerGestures canSkip={dvr.canRewind} />
      </PlayerFrame>

      <PlayerCaption channel={channel} name={name} actions={actions} />
      {station.programs.length > 0 && !isListHidden && (
        <RecentPrograms key={channel.id} programs={station.programs} player={station.episodes} />
      )}
    </div>
  );
}
