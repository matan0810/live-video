import { describe, expect, it } from 'vitest';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';
import { shownChannels } from './shownChannels';

const ids = (channels: readonly { id: string }[]) => channels.map(({ id }) => id);
const withoutLink = ids(sampleChannels.filter(({ sources }) => sources.length === 0));

describe('shownChannels', () => {
  it('leaves out the channels with no link, and keeps the order of the rest', () => {
    expect(withoutLink.length).toBeGreaterThan(0);
    expect(ids(shownChannels(sampleChannels, false, null))).toEqual(
      ids(sampleChannels).filter((id) => !withoutLink.includes(id)),
    );
  });

  it('shows them all when asked', () => {
    expect(shownChannels(sampleChannels, true, null)).toEqual(sampleChannels);
  });

  it('keeps one that is open, as a shared link opens it', () => {
    const shown = ids(shownChannels(sampleChannels, false, 'sky-news'));
    expect(shown.filter((id) => withoutLink.includes(id))).toEqual(['sky-news']);
  });
});
