import { describe, expect, it } from 'vitest';
import type { CatalogChannel } from './index';
import { keepLinks } from './keepLinks';

const channel = (id: string, sources: string[]): CatalogChannel => ({
  id,
  name: id,
  short: id,
  group: 'world',
  sources,
});

describe('keepLinks', () => {
  it('keeps the array of links that are the same, in the same order, and takes the rest', () => {
    const before = [channel('a', ['1', '2']), channel('b', ['1', '2']), channel('gone', ['1'])];
    const renamed = { ...channel('a', ['1', '2']), name: 'New' };
    const [a, b, c] = keepLinks([renamed, channel('b', ['2', '1']), channel('c', ['1'])], before);
    expect(a?.sources).toBe(before[0]?.sources);
    expect(a?.name).toBe('New');
    expect(b?.sources).toEqual(['2', '1']);
    expect(c?.sources).toEqual(['1']);
  });
});
