import { describe, expect, it } from 'vitest';
import { asksNotToCount, readCounted } from './counted';

const NOON = Date.parse('2026-12-26T12:00:00Z');

describe('what this device counted today', () => {
  it('is read back, and starts afresh on another day', () => {
    const raw = JSON.stringify({ day: '2026-12-26', uses: ['visit', 'tv'] });
    expect(readCounted(raw, NOON).uses).toEqual(['visit', 'tv']);
    expect(readCounted(raw, NOON + 24 * 60 * 60 * 1000)).toEqual({ day: '2026-12-27', uses: [] });
  });

  it('is nothing when what is saved does not read', () => {
    for (const raw of [null, '{', '[]', '{"day":"2026-12-26"}'])
      expect(readCounted(raw, NOON).uses).toEqual([]);
    expect(readCounted('{"day":"2026-12-26","uses":["kan11","tv"]}', NOON).uses).toEqual(['tv']);
  });
});

it('a browser that asks not to be followed is recognised', () => {
  expect(asksNotToCount({ globalPrivacyControl: true })).toBe(true);
  expect(asksNotToCount({ doNotTrack: '1' })).toBe(true);
  expect(asksNotToCount({ doNotTrack: null })).toBe(false);
});
