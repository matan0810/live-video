import { useLayoutEffect, type RefObject } from 'react';

const isInPicture = (media: EventTarget) => document.pictureInPictureElement === media;

/**
 * While `isCovered`, what is inside the element plays only in picture in picture: a sound with
 * nothing to see or stop it by is a fault. The rest pauses, also what starts or leaves its small
 * window meanwhile, and plays on from there when the cover goes.
 */
export function useQuietUnder(rootRef: RefObject<HTMLElement | null>, isCovered: boolean) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !isCovered) return;
    const stopped = new Set<HTMLMediaElement>();
    const stop = (media: EventTarget | null) => {
      // One that is paused already is the viewer's doing, and stays so.
      if (!(media instanceof HTMLMediaElement) || media.paused || isInPicture(media)) return;
      stopped.add(media);
      media.pause();
    };
    root.querySelectorAll<HTMLMediaElement>('video, audio').forEach(stop);
    const handle = ({ target }: Event) => stop(target);
    // Captured: media events do not bubble.
    root.addEventListener('play', handle, true);
    root.addEventListener('leavepictureinpicture', handle, true);
    return () => {
      root.removeEventListener('play', handle, true);
      root.removeEventListener('leavepictureinpicture', handle, true);
      for (const media of stopped) void media.play().catch(() => undefined);
    };
  }, [rootRef, isCovered]);
}
