import { describe, expect, it } from 'vitest';
import { isTvBrowser } from './device';

describe('isTvBrowser', () => {
  it.each([
    [
      'Samsung',
      'Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 Chrome/94 TV Safari/537.36',
    ],
    ['LG', 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/94 Safari/537.36'],
    ['Sony', 'Mozilla/5.0 (Linux; Android 10; BRAVIA 4K VH2) AppleWebKit/537.36 Chrome/120'],
    ['Fire TV', 'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 Silk/120'],
  ])('knows a %s television', (_, userAgent) => {
    expect(isTvBrowser(userAgent)).toBe(true);
  });

  it.each([
    [
      'a computer',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36',
    ],
    [
      'an Android phone',
      'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140 Mobile',
    ],
    [
      'an iPhone',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1',
    ],
    [
      'a Samsung watch or phone on Tizen',
      'Mozilla/5.0 (Linux; Tizen 5.5; SAMSUNG SM-R820) Chrome/63',
    ],
  ])('is not fooled by %s', (_, userAgent) => {
    expect(isTvBrowser(userAgent)).toBe(false);
  });
});
