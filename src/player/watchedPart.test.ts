import { describe, expect, it } from 'vitest';
import { secondsToLoadAhead, withWatchedPart } from './watchedPart';

describe('withWatchedPart', () => {
  // A channel that keeps 36 seconds, watched since second 100.
  const stream = { start: 464, end: 500 };

  it('begins where the watching began', () => {
    expect(withWatchedPart(stream, [[100, 510]])).toEqual({ start: 100, end: 500 });
  });

  it('passes over a hair-thin gap, and stops at a real hole', () => {
    expect(
      withWatchedPart(stream, [
        [100, 300],
        [300.2, 510],
      ]).start,
    ).toBe(100);
    expect(
      withWatchedPart(stream, [
        [100, 300],
        [320, 510],
      ]).start,
    ).toBe(320);
  });

  it('is the stream window when nothing earlier is held', () => {
    expect(withWatchedPart(stream, [])).toEqual(stream);
    expect(withWatchedPart(stream, [[480, 510]])).toEqual(stream);
    expect(withWatchedPart(stream, [[100, 300]])).toEqual(stream);
  });

  it('goes back ten minutes at most, but never less than the stream itself keeps', () => {
    expect(withWatchedPart({ start: 1964, end: 2000 }, [[100, 2010]]).start).toBe(1400);
    expect(withWatchedPart({ start: 200, end: 2000 }, [[100, 2010]]).start).toBe(200);
  });
});

describe('secondsToLoadAhead', () => {
  it('loads up to live when the stream keeps little', () => {
    expect(secondsToLoadAhead(0, 36)).toBe(30);
    expect(secondsToLoadAhead(120, 36)).toBe(150);
    expect(secondsToLoadAhead(5000, 36)).toBe(600);
  });

  it('loads as usual when the stream keeps hours', () => {
    expect(secondsToLoadAhead(5000, 7200)).toBe(30);
  });
});
