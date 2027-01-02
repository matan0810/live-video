import { describe, expect, it } from 'vitest';
import { readAddEntry } from './addEntry';

const kindOf = (text: string) => readAddEntry(text)?.kind;

describe('what was entered to add a channel', () => {
  it('is a broadcast when its address can be nothing else', () => {
    for (const url of [
      'https://a.example/live/index.m3u8?x=1',
      'https://a.example/radio.mp3',
      'https://a.example:8443/;',
    ]) {
      expect(readAddEntry(` ${url} `)).toEqual({ kind: 'stream', url });
    }
  });

  it('is a page for any other address, also one without its beginning', () => {
    expect(kindOf('https://www.a.example/live')).toBe('page');
    expect(readAddEntry('www.a.example/live')).toEqual({
      kind: 'page',
      url: 'https://www.a.example/live',
    });
  });

  it('is a name otherwise', () => {
    expect(readAddEntry(' Kan 11 ')).toEqual({ kind: 'name', name: 'Kan 11' });
    expect(kindOf('כאן 11')).toBe('name');
  });

  it('is refused when viewers could not open it, and nothing when empty', () => {
    expect(kindOf('http://a.example/x.m3u8')).toBe('insecure');
    expect(readAddEntry('  ')).toBeNull();
  });

  it('is whole channels when written as the list is, one or several', () => {
    const channel = {
      id: 'a-tv',
      name: 'A TV',
      short: 'A',
      group: 'arabic',
      sources: ['https://a.example/x.m3u8'],
    };
    expect(readAddEntry(JSON.stringify([channel]))).toEqual({
      kind: 'channels',
      channels: [channel],
    });
    expect(kindOf(JSON.stringify(channel))).toBe('channels');
  });

  it('takes nothing of channels that are not right', () => {
    const insecure =
      '[{"id":"a","name":"A","short":"A","group":"arabic","sources":["http://a.example"]}]';
    for (const text of [insecure, '[]', '{"id":', '[1]']) expect(kindOf(text)).toBe('broken');
  });
});
