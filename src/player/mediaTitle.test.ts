import { describe, expect, it } from 'vitest';
import { mediaTitle } from './mediaTitle';

const episode = { url: 'u', title: 'Episode', program: 'Show', publishedAt: 0, seconds: null };
const song = { title: 'Song', artist: 'Singer' };

describe('mediaTitle', () => {
  it('names the channel when nothing more is known', () => {
    expect(mediaTitle('Station', null, null)).toEqual({ title: 'Station' });
  });

  it('names the song, its artist and the station', () => {
    expect(mediaTitle('Station', null, song)).toEqual({
      title: 'Song',
      artist: 'Singer · Station',
    });
    expect(mediaTitle('Station', null, { title: 'Talk', artist: null }).artist).toBe('Station');
  });

  it('names a recording over the song on the air', () => {
    expect(mediaTitle('Station', episode, song)).toEqual({
      title: 'Episode',
      artist: 'Show · Station',
    });
  });
});
