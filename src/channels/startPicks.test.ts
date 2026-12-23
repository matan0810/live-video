import { describe, expect, it } from 'vitest';
import type { Language } from '../i18n/strings';
import { STRINGS } from '../i18n/strings';
import { buildSections } from './buildSections';
import { sectionsOfKind, type ChannelKind } from './channelKinds';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';
import { START_PICKS, startPicks } from './startPicks';

function picks(
  language: Language,
  {
    favorites = [],
    unavailable = [],
    kind = 'tv',
  }: {
    favorites?: string[];
    unavailable?: string[];
    kind?: ChannelKind;
  } = {},
) {
  const sections = buildSections(sampleChannels, [], favorites, STRINGS[language], language);
  return startPicks(sectionsOfKind(sections, kind), language, new Set(unavailable)).map(
    (channel) => channel.id,
  );
}
const channel = (id: string) => sampleChannels.find((entry) => entry.id === id);

describe('startPicks (a full list)', () => {
  it('offers playable Israeli channels to a Hebrew viewer', () => {
    const ids = picks('he');
    expect(ids).toHaveLength(START_PICKS);
    for (const id of ids) {
      expect(channel(id)?.group).toBe('israel');
      expect(channel(id)?.sources.length).toBeGreaterThan(0);
    }
  });

  it('offers channels in the interface language first', () => {
    expect(channel(picks('fr')[0] ?? '')?.language).toBe('fr');
    expect(channel(picks('ru')[0] ?? '')?.language).toBe('ru');
    expect(channel(picks('en')[0] ?? '')?.group).toBe('world');
  });

  it('puts favourites first, each once', () => {
    const ids = picks('he', { favorites: ['bbc-news'] });
    expect(ids[0]).toBe('bbc-news');
    expect(new Set(ids).size).toBe(START_PICKS);
  });

  it('leaves out a channel that failed in this visit', () => {
    const [first = ''] = picks('he');
    expect(picks('he', { unavailable: [first] })).not.toContain(first);
  });

  it('offers stations on the radio tab', () => {
    for (const id of picks('he', { kind: 'radio' })) {
      expect(channel(id)?.group).toMatch(/^radio-/);
    }
  });
});
