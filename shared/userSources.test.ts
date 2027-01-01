import { describe, expect, it } from 'vitest';
import { SOURCE_LIMITS } from './limits';
import {
  linksFor,
  NO_SOURCES,
  parseOverrides,
  parseProviderToken,
  parseProviderUrl,
  parseUserSources,
  withLink,
} from './userSources';

const LINK = 'https://a.example/live.m3u8';

describe('links by channel', () => {
  it('are kept trimmed and once each', () => {
    expect(parseOverrides({ demo: [` ${LINK} `, LINK] })).toEqual({ demo: [LINK] });
    expect(parseOverrides({})).toEqual({});
  });

  it.each([
    ['a list', [LINK]],
    ['a link outside a list', { demo: LINK }],
    ['an empty list', { demo: [] }],
    ['a link that is not https', { demo: ['http://a.example/live.m3u8'] }],
    ['a script', { demo: ['javascript:alert(1)'] }],
    ['one wrong link among good ones', { demo: [LINK], two: [LINK, 7] }],
    ['a name that is no channel id', { 'Demo Channel': [LINK] }],
    ['a name too long', { ['x'.repeat(SOURCE_LIMITS.channelId + 1)]: [LINK] }],
    ['a link too long', { demo: [`${LINK}?${'x'.repeat(SOURCE_LIMITS.url)}`] }],
    [
      'too many links',
      { demo: Array.from({ length: SOURCE_LIMITS.links + 1 }, (_, n) => `${LINK}?${n}`) },
    ],
    [
      'too many channels',
      Object.fromEntries(
        Array.from({ length: SOURCE_LIMITS.channels + 1 }, (_, n) => [`c${n}`, [LINK]]),
      ),
    ],
  ])('are refused for %s', (_, data) => {
    expect(parseOverrides(data)).toBeNull();
  });

  it('are found for their channel alone, and never for a name every object has', () => {
    const overrides = { demo: [LINK] };
    expect(linksFor(overrides, 'demo')).toEqual([LINK]);
    expect(linksFor(overrides, 'two')).toEqual([]);
    expect(linksFor(overrides, 'constructor')).toEqual([]);
  });

  it('change for one channel, and the others stay', () => {
    const overrides = { demo: [LINK], two: [LINK] };
    expect(withLink(overrides, 'two', `${LINK}?2`)).toEqual({ demo: [LINK], two: [`${LINK}?2`] });
    expect(withLink(overrides, 'two', null)).toEqual({ demo: [LINK] });
    expect(withLink({}, 'two', LINK)).toEqual({ two: [LINK] });
  });
});

describe("a person's server", () => {
  it('has an https address, kept without the slash at its end', () => {
    expect(parseProviderUrl('https://my.example/tv/')).toBe('https://my.example/tv');
    expect(parseProviderUrl(' https://my.example ')).toBe('https://my.example');
  });

  it.each([
    'http://my.example',
    'https://my.example/?key=1',
    'https://my.example/#a',
    'https://me:secret@my.example',
    'my.example',
    7,
  ])('is refused for %s', (url) => {
    expect(parseProviderUrl(url)).toBeNull();
  });

  it('has a key that can stand in a header', () => {
    expect(parseProviderToken(' abc.DEF-123= ')).toBe('abc.DEF-123=');
    for (const wrong of ['', 'two words', 'line\nbreak', 'מפתח', 'x'.repeat(2001), 7]) {
      expect(parseProviderToken(wrong)).toBeNull();
    }
  });
});

describe('what a person set', () => {
  it('may be links, a server or both', () => {
    expect(parseUserSources({ overrides: {} })).toEqual(NO_SOURCES);
    const both = {
      overrides: { demo: [LINK] },
      providerUrl: 'https://my.example',
      providerToken: 'key',
    };
    expect(parseUserSources(both)).toEqual(both);
    expect(parseUserSources({ ...both, providerToken: null })?.providerToken).toBeNull();
  });

  it.each([
    null,
    {},
    { overrides: { demo: ['nothing'] } },
    { overrides: {}, providerUrl: 'http://my.example' },
    { overrides: {}, providerUrl: 'https://my.example', providerToken: 'two words' },
    { overrides: {}, providerToken: 'key with no server' },
    { overrides: {}, providerToken: 'key' },
  ])('is refused when a part of it is wrong (%j)', (data) => {
    expect(parseUserSources(data)).toBeNull();
  });
});
