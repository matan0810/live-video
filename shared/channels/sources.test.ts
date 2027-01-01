import { describe, expect, it } from 'vitest';
import { isHlsSource } from './sources';

describe('isHlsSource', () => {
  it.each([
    ['https://a.example/live/playlist.m3u8', true],
    ['https://a.example/radio/one/live.livx/playlist.m3u8?renditions&fmp4', true],
    ['https://a.example/LIVE.M3U8', true],
    ['https://a.example/radio/one/icecast.audio', false],
    ['https://radio.example/live.mp3', false],
    ['https://a.example/m3u8/stream', false],
    ['https://a.example/x.mp3?file=.m3u8', false],
    ['not an address', false],
  ])('%s → %s', (value, expected) => {
    expect(isHlsSource(value)).toBe(expected);
  });
});
