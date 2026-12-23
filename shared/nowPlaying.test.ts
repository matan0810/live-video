import { describe, expect, it } from 'vitest';
import { sampleChannels } from '../tests/fixtures/sampleChannels';
import { cleanTitle, NOW_PLAYING_STATIONS, parseNowPlaying } from './nowPlaying';

describe('NOW_PLAYING_STATIONS', () => {
  it('names stations that are on the list', () => {
    const ids = sampleChannels.map((channel) => channel.id);
    for (const id of Object.keys(NOW_PLAYING_STATIONS)) expect(ids).toContain(id);
  });
});

describe('cleanTitle', () => {
  it('keeps a real title', () => {
    expect(cleanTitle(' Tame Impala &  JENNIE - Dracula ')).toBe('Tame Impala & JENNIE - Dracula');
  });

  // Seen in the real streams.
  it.each(['', '_', 'CDN -  Powered By Multix', '????? ?? - ???? ??? ???', 'UNKNOWN'])(
    'refuses %j',
    (text) => expect(cleanTitle(text)).toBeNull(),
  );
});

describe('parseNowPlaying', () => {
  it('reads the answer, with or without an artist', () => {
    const nowPlaying = { title: 'Gives You Hell', artist: 'The All-American Rejects' };
    expect(parseNowPlaying({ nowPlaying })).toEqual(nowPlaying);
    expect(parseNowPlaying({ nowPlaying: { title: 'Show', artist: null } })?.artist).toBeNull();
  });

  it('refuses anything else', () => {
    expect(parseNowPlaying({ nowPlaying: null })).toBeNull();
    expect(parseNowPlaying({ nowPlaying: { title: 5 } })).toBeNull();
    expect(parseNowPlaying('x')).toBeNull();
  });
});
