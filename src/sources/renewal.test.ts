import { describe, expect, it } from 'vitest';
import { asksOnReturn, nextAskAt, type Outcome } from './renewal';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const gave = (validFor: number): Outcome => ({
  answeredAt: 0,
  expiresAt: validFor,
  failure: null,
  failures: 0,
});
const failed = (failures: number, expiresAt: number | null = null): Outcome => ({
  answeredAt: 0,
  expiresAt,
  failure: 'unreachable',
  failures,
});

describe('asking a server of one’s own again', () => {
  it('is a little before its links end', () => {
    expect(nextAskAt(gave(6 * HOUR))).toBe(6 * HOUR - 5 * MINUTE);
    expect(nextAskAt(gave(10 * MINUTE))).toBe(9 * MINUTE);
  });

  it('is never more than once a minute, however short the links', () => {
    expect(nextAskAt(gave(1000))).toBe(MINUTE);
  });

  it('is further and further apart while it does not answer', () => {
    const waits = [1, 2, 3, 4, 5, 6, 50].map((count) => nextAskAt(failed(count)));
    expect(waits).toEqual([1, 2, 5, 10, 30, 30, 30].map((minutes) => minutes * MINUTE));
  });

  it('is not done with a key that was refused', () => {
    const refused: Outcome = { ...failed(1), failure: 'refused' };
    expect(nextAskAt(refused)).toBeNull();
    expect(asksOnReturn(refused, 9 * HOUR)).toBe(false);
  });

  it('is done on coming back to the tab once the links are over, and not before', () => {
    expect(asksOnReturn(gave(6 * HOUR), HOUR)).toBe(false);
    expect(asksOnReturn(gave(6 * HOUR), 7 * HOUR)).toBe(true);
    // Between tries: with links that still hold it waits its turn, with none it does not.
    expect(asksOnReturn(failed(5, HOUR), 10 * MINUTE)).toBe(false);
    expect(asksOnReturn(failed(5), 10 * MINUTE)).toBe(true);
    expect(asksOnReturn(failed(5), MINUTE / 2)).toBe(false);
  });
});
