import { describe, expect, it } from 'vitest';
import { isRenewal } from './isRenewal';

const SITE = 'https://site.example/a';
const [OLD, NEW] = ['https://server.example/old', 'https://server.example/new'];
const before = { id: 'a', sources: [OLD, SITE], given: [OLD] };

describe('links that only took the place of others', () => {
  it('are those of a server, renewed or over', () => {
    expect(isRenewal(before, { id: 'a', sources: [NEW, SITE], given: [NEW] })).toBe(true);
    expect(isRenewal(before, { id: 'a', sources: [SITE] })).toBe(true);
  });

  it('are not a link that somebody set, nor another channel', () => {
    const own = 'https://own.example/a';
    expect(isRenewal(before, { id: 'a', sources: [own, NEW, SITE], given: [NEW] })).toBe(false);
    expect(isRenewal(before, { ...before, id: 'b' })).toBe(false);
  });
});
