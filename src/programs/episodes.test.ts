import { describe, expect, it } from 'vitest';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';
import { isRadio } from '../channels/isRadio';
import { latestEpisodes, parseEpisodes, type Episode } from './episodes';
import { programsOf, STATION_PROGRAMS } from './stationPrograms';

const item = (title: string, day: number, extra = '<itunes:duration>4532</itunes:duration>') => `
    <item>
      <title>${title}</title>
      <pubDate>Tue, ${day} Dec 2026 03:00:00 +0000</pubDate>
      ${extra}
      <enclosure url="https://traffic.example/${day}.mp3?a=1&amp;b=2" length="1" type="audio/mpeg" />
    </item>`;

describe('parseEpisodes', () => {
  it('reads an episode', () => {
    expect(parseEpisodes(`<rss><channel>${item('עם מוקי', 22)}`, '1+1')).toEqual([
      {
        url: 'https://traffic.example/22.mp3?a=1&b=2',
        title: 'עם מוקי',
        program: '1+1',
        publishedAt: Date.UTC(2026, 11, 22, 3),
        seconds: 4532,
      },
    ]);
  });

  it('leaves out an episode cut in the middle: only the start of a feed is read', () => {
    const xml = item('a', 22) + item('b', 21).slice(0, 80);
    expect(parseEpisodes(xml, 'p').map(({ title }) => title)).toEqual(['a']);
  });

  it('leaves out one with no recording, or one that is not https', () => {
    expect(parseEpisodes(item('a', 22).replace('https:', 'http:'), 'p')).toEqual([]);
    expect(parseEpisodes(item('a', 22).replace(/<enclosure.*>/, ''), 'p')).toEqual([]);
  });

  it('reads a length written as a clock, and does without one', () => {
    const seconds = (text: string) => parseEpisodes(item('a', 22, text), 'p')[0]?.seconds;
    expect(seconds('<itunes:duration>1:02:03</itunes:duration>')).toBe(3723);
    expect(seconds('<itunes:duration>long</itunes:duration>')).toBeNull();
    expect(seconds('')).toBeNull();
  });
});

describe('latestEpisodes', () => {
  const episode = (program: string, publishedAt: number): Episode => ({
    url: `https://a.example/${program}${publishedAt}`,
    title: 't',
    program,
    publishedAt,
    seconds: null,
  });

  it('merges the programmes, newest first', () => {
    const merged = latestEpisodes([[episode('a', 3), episode('a', 1)], [episode('b', 2)]]);
    expect(merged.map(({ publishedAt }) => publishedAt)).toEqual([3, 2, 1]);
  });
});

describe('STATION_PROGRAMS', () => {
  it('belongs to radio stations on the list', () => {
    const stations = sampleChannels.filter(isRadio).map((channel) => channel.id);
    for (const id of Object.keys(STATION_PROGRAMS)) expect(stations).toContain(id);
  });

  it('gives nothing for a station without programmes', () => {
    expect(programsOf('radio-lbc')).toEqual([]);
    expect(programsOf('constructor')).toEqual([]);
  });
});
