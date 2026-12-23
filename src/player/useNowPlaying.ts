import { useEffect, useState, type RefObject } from 'react';
import { hasNowPlaying, type NowPlaying } from '../../shared/nowPlaying';
import { API_URL, fetchNowPlaying } from '../api/client';

const REFRESH_MS = 20_000;

/** The song or programme a station says is on, while it plays; null when it does not say. */
export function useNowPlaying(
  videoRef: RefObject<HTMLVideoElement | null>,
  stationId: string,
  isPlaying: boolean,
): NowPlaying | null {
  const [latest, setLatest] = useState<{ stationId: string; value: NowPlaying | null } | null>(
    null,
  );
  const isAsked = isPlaying && API_URL !== null && hasNowPlaying(stationId);

  useEffect(() => {
    if (!isAsked) return;
    let isCurrent = true;
    const refresh = async () => {
      if (videoRef.current?.paused) return;
      // Without an answer the last title would soon be wrong, so none is shown.
      const value = await fetchNowPlaying(stationId).catch(() => null);
      if (isCurrent) setLatest({ stationId, value });
    };
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [isAsked, stationId, videoRef]);

  return isAsked && latest?.stationId === stationId ? latest.value : null;
}
