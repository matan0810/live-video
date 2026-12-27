/**
 * Runs when the element starts to play; answers what stops listening. The browser tells of a
 * play a moment after it, so one that was paused again in between is no play at all: a sleep
 * timer that stops a channel just as it reconnects must not look undone by the viewer.
 */
export function onPlay(media: HTMLMediaElement, run: () => void): () => void {
  const handle = () => {
    if (!media.paused) run();
  };
  media.addEventListener('play', handle);
  return () => media.removeEventListener('play', handle);
}
