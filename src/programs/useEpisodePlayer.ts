import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Episode } from './episodes';

export type EpisodePlayer = ReturnType<typeof useEpisodePlayer>;

/**
 * The recording being heard. It and the live broadcast never sound together: starting one
 * pauses the other. Changing station ends it.
 */
export function useEpisodePlayer(
  videoRef: RefObject<HTMLVideoElement | null>,
  stationId: string,
  pauseLive: () => void,
) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [chosen, setChosen] = useState<{ stationId: string; episode: Episode } | null>(null);
  const [isActive, setIsActive] = useState(false);
  const episode = chosen?.stationId === stationId ? chosen.episode : null;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !episode) return;
    const yieldToLive = () => {
      audioRef.current?.pause();
      setIsActive(false);
    };
    video.addEventListener('play', yieldToLive);
    return () => video.removeEventListener('play', yieldToLive);
  }, [videoRef, episode]);

  const choose = useCallback(
    (next: Episode) => {
      pauseLive();
      setChosen({ stationId, episode: next });
    },
    [pauseLive, stationId],
  );
  const handlePlay = useCallback(() => {
    pauseLive();
    setIsActive(true);
  }, [pauseLive]);
  const pause = useCallback(() => audioRef.current?.pause(), []);

  return {
    audioRef,
    episode,
    /** The recording, not the broadcast, is what the system's media buttons control. */
    isActive: isActive && episode !== null,
    choose,
    handlePlay,
    pause,
  };
}
