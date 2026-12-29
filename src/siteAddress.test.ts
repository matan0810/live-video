import { beforeAll, describe, expect, it, vi } from 'vitest';

let needsLoading: (oldHash: string, newHash: string) => boolean;

beforeAll(async () => {
  vi.stubGlobal('window', new EventTarget());
  ({ needsLoading } = await import('./siteAddress'));
});

describe('needsLoading', () => {
  it.each([
    ['', '#/about'],
    ['#/about', ''],
    ['', '#/admin'],
    ['#/admin', ''],
    ['', '#/admin?add=1'],
  ])('moves from "%s" to "%s" over what plays', (from, to) => {
    expect(needsLoading(from, to)).toBe(false);
  });

  it.each([
    ['#/admin', '#/admin?add=1'],
    ['#/admin?add=1', '#/admin?add=2'],
    ['', '#/signed-in/code'],
    ['', '#/administrator'],
  ])('loads the page from "%s" to "%s"', (from, to) => {
    expect(needsLoading(from, to)).toBe(true);
  });
});
