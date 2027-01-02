import { describe, expect, it } from 'vitest';
import fixture from '../../tests/fixtures/channels.json';
import { parseChannels } from '../../shared/channels/parseChannels';
import type { CatalogChannel } from '../channels';
import { createMerger } from './mergeSources';

const channel = (id: string, sources: string[] = [`https://site.example/${id}`]) =>
  ({ id, name: id, short: id, group: 'world', sources }) satisfies CatalogChannel;
const OWN = 'https://own.example/a';
const GIVEN = 'https://server.example/a';

describe('a list with links of one’s own', () => {
  it('tries one’s own first, then the server’s, then the site’s, each once', () => {
    const list = [channel('a'), channel('b')];
    const [a, b] = createMerger()(list, { a: [OWN] }, { a: [GIVEN, OWN] });
    expect(a?.sources).toEqual([OWN, GIVEN, 'https://site.example/a']);
    expect(b).toBe(list[1]);
  });

  it('tells apart the links that hold only for a while', () => {
    const merged = createMerger()([channel('a'), channel('b')], { a: [OWN] }, { a: [OWN, GIVEN] });
    expect(merged.map(({ given }) => given)).toEqual([[GIVEN], undefined]);
  });

  it('gives a link to a channel that has none, and invents no channel', () => {
    const merged = createMerger()([channel('a', [])], {}, { a: [GIVEN], unknown: [GIVEN] });
    expect(merged.map(({ id, sources }) => [id, sources])).toEqual([['a', [GIVEN]]]);
  });

  it('says nothing of how the site’s own link works only in part', () => {
    const silent: CatalogChannel = { ...channel('a'), limits: ['no-sound'] };
    expect(createMerger()([silent], {}, {})[0]?.limits).toEqual(['no-sound']);
    expect(createMerger()([silent], { a: [OWN] }, {})[0]?.limits).toBeUndefined();
  });

  it('keeps a channel’s array of links while they are the same, so that it plays on', () => {
    const merge = createMerger();
    const list = [channel('a'), channel('b')];
    const [before] = merge(list, { a: [OWN] }, {});
    const [after, other] = merge(list, { a: [OWN], b: [OWN] }, {});
    expect(after?.sources).toBe(before?.sources);
    expect(other?.sources[0]).toBe(OWN);
    expect(merge(list, {}, {})[0]?.sources).toEqual(['https://site.example/a']);
  });

  it('is the full list itself when nothing was set', () => {
    const list = parseChannels(fixture);
    const merged = createMerger()(list, {}, {});
    expect(merged).toEqual(list);
    expect(merged.every(({ sources }, at) => sources === list[at]?.sources)).toBe(true);
  });
});
