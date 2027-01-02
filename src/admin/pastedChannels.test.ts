import { describe, expect, it } from 'vitest';
import type { CatalogChannel } from '../../shared/channels/types';
import { draftsToChannels, toDraft } from './drafts';
import { newChannels } from './pastedChannels';

const channel = (id: string): CatalogChannel => ({
  id,
  name: `The ${id}`,
  short: id,
  logo: `logos/${id}.png`,
  language: 'ar',
  group: 'arabic',
  sources: [`https://${id}.example/x.m3u8`],
});

describe('pasted channels', () => {
  it('adds the new ones whole, and leaves one the list has as it is', () => {
    const { added, skipped } = newChannels([toDraft(channel('a'))], [channel('a'), channel('b')]);
    expect(draftsToChannels(added)).toEqual([channel('b')]);
    expect(skipped).toEqual(['The a']);
  });
});
