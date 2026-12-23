import { describe, expect, it } from 'vitest';
import { isSameTimeline, nativeLiveWindow } from './liveWindow';

describe('isSameTimeline', () => {
  it('accepts a day of rewind and a long pause', () => {
    expect(isSameTimeline({ start: 0, end: 86_400 }, 10)).toBe(true);
    expect(isSameTimeline({ start: 7200, end: 7236 }, 0)).toBe(true);
  });

  it('refuses a window that jumped by years', () => {
    expect(isSameTimeline({ start: 1_796_142_101, end: 1_796_142_201 }, 80)).toBe(false);
  });
});

describe('nativeLiveWindow', () => {
  it('reads the window of a live HLS stream the browser plays itself', () => {
    expect(nativeLiveWindow(Infinity, [[100, 400]], false)).toEqual({ start: 100, end: 400 });
  });

  it('gives a plain audio stream (radio) no window, whatever the browser reports', () => {
    expect(nativeLiveWindow(Infinity, [[0, 300]], true)).toBeNull();
  });

  it('ignores an endless range, as Android Chrome reports for a radio stream', () => {
    expect(nativeLiveWindow(Infinity, [[0, Infinity]], false)).toBeNull();
    expect(nativeLiveWindow(Infinity, [[NaN, 10]], false)).toBeNull();
  });

  it('has no window for a recording or an empty range', () => {
    expect(nativeLiveWindow(600, [[0, 600]], false)).toBeNull();
    expect(nativeLiveWindow(Infinity, [], false)).toBeNull();
  });
});
