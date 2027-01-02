import { describe, expect, it } from 'vitest';
import { countryOf, parseDirectory, searchDirectory } from './streamDirectory';

const raw = [
  {
    channel: 'Kan11.il',
    title: 'Kan 11',
    quality: '720p',
    url: 'https://a.example/kan.m3u8',
    labels: ['Geo-blocked', 'x', 3],
  },
  { channel: null, title: 'BBC News', url: 'https://a.example/bbc.m3u8', labels: 'Not 24/7' },
  { channel: 'Old.tv', title: 'Insecure', url: 'http://a.example/old.m3u8' },
  { title: 'No address' },
  'garbage',
];

describe('parseDirectory', () => {
  it('keeps https streams and fills missing text with empty strings', () => {
    expect(parseDirectory(raw)).toEqual([
      {
        channel: 'Kan11.il',
        title: 'Kan 11',
        quality: '720p',
        url: 'https://a.example/kan.m3u8',
        limits: ['geo-blocked'],
      },
      {
        channel: '',
        title: 'BBC News',
        quality: '',
        url: 'https://a.example/bbc.m3u8',
        limits: [],
      },
    ]);
  });

  it('returns nothing for unexpected data', () => {
    expect(parseDirectory({ streams: raw })).toEqual([]);
  });
});

describe('searchDirectory', () => {
  const streams = parseDirectory(raw);

  it('matches channel id or title, ignoring case', () => {
    expect(searchDirectory(streams, 'kan11')).toHaveLength(1);
    expect(searchDirectory(streams, ' bbc ')).toHaveLength(1);
  });

  it('puts the streams with no known limit first', () => {
    expect(searchDirectory(streams, 'n').map(({ title }) => title)).toEqual(['BBC News', 'Kan 11']);
  });

  it('returns nothing for an empty query', () => {
    expect(searchDirectory(streams, '  ')).toEqual([]);
  });
});

describe('countryOf', () => {
  it('reads the country from the id, and nothing from one without', () => {
    expect(countryOf('Kan11.il')).toBe('IL');
    expect(countryOf('BBCNews.uk')).toBe('GB');
    expect(countryOf('World.int')).toBeNull();
    expect(countryOf('')).toBeNull();
  });
});
