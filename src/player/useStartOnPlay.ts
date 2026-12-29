import { useEffect, type RefObject } from 'react';
import { onPlay } from './onPlay';

/**
 * While the site waits for a first press, any way of playing starts it: the button, Space, a
 * click on the picture, the system's media controls. They all play the element, though it has
 * nothing to play yet; a phone allows sound only on an element played within the press itself.
 */
export function useStartOnPlay(
  videoRef: RefObject<HTMLVideoElement | null>,
  isWaiting: boolean,
  onStart: () => void,
) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isWaiting) return;
    return onPlay(video, onStart);
  }, [videoRef, isWaiting, onStart]);
}
