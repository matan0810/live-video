import { expect, it, vi } from 'vitest';
import { onPlay } from './onPlay';

it('tells of a play, but not of one that was paused before it was told', () => {
  const media = Object.assign(new EventTarget(), { paused: false }) as unknown as HTMLMediaElement;
  const run = vi.fn();
  const stop = onPlay(media, run);
  media.dispatchEvent(new Event('play'));
  expect(run).toHaveBeenCalledTimes(1);
  Object.assign(media, { paused: true });
  media.dispatchEvent(new Event('play'));
  expect(run).toHaveBeenCalledTimes(1);
  Object.assign(media, { paused: false });
  stop();
  media.dispatchEvent(new Event('play'));
  expect(run).toHaveBeenCalledTimes(1);
});
