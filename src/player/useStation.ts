import { useCallback, type RefObject } from 'react';
import type { Channel } from '../channels';
import { programsOf } from '../programs/stationPrograms';
import { useEpisodePlayer } from '../programs/useEpisodePlayer';
import { mediaTitle } from './mediaTitle';
import { useMediaSession } from './useMediaSession';
import { useNowPlaying } from './useNowPlaying';

interface StationOptions {
  channel: Channel;
  /** The channel's name in the interface's language. */
  name: string;
  /** A radio station that plays now: what it plays is asked for. */
  isOnAir: boolean;
  /** Pauses the live channel, which an episode takes over from. */
  pause: () => void;
  onStep: (offset: 1 | -1) => void;
}

/**
 * What is heard besides the live channel itself: a station's song on now and its recorded
 * programmes, and what the system's media controls say of whichever is playing.
 */
export function useStation(
  videoRef: RefObject<HTMLVideoElement | null>,
  { channel, name, isOnAir, pause, onStep }: StationOptions,
) {
  const nowPlaying = useNowPlaying(videoRef, channel.id, isOnAir);
  const episodes = useEpisodePlayer(videoRef, channel.id, pause);
  useMediaSession(episodes.isActive ? episodes.audioRef : videoRef, {
    ...mediaTitle(name, episodes.isActive ? episodes.episode : null, nowPlaying),
    logo: channel.logo,
    onStep,
  });
  const pauseEpisode = episodes.pause;
  const pauseAll = useCallback(() => {
    pause();
    pauseEpisode();
  }, [pause, pauseEpisode]);
  return { nowPlaying, episodes, programs: programsOf(channel.id), pauseAll };
}
