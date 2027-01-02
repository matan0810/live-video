import { describe, expect, it } from 'vitest';
import fixture from '../../tests/fixtures/channels.json';
import { parseChannels } from '../../shared/channels/parseChannels';
import { toDraft } from './drafts';
import { orderParts } from './orderParts';

const drafts = parseChannels(fixture).map(toDraft);
const parts = orderParts(drafts);

describe('the parts the channels are put in order in', () => {
  it('hold every channel once', () => {
    const keys = parts.flatMap((part) => part.drafts.map(({ key }) => key));
    expect([...keys].sort()).toEqual(drafts.map(({ key }) => key).sort());
  });

  it('are those viewers see: each area and each large language apart', () => {
    const labels = parts.map(({ label }) => label);
    expect(labels).toContain('רדיו · אזוריות · חיפה');
    for (const part of parts.filter(({ id }) => id.startsWith('radio-regional'))) {
      expect(new Set(part.drafts.map(({ place }) => place)).size).toBe(1);
    }
    const french = parts.find(({ id }) => id === 'language-fr');
    expect(french?.drafts.every(({ language }) => language === 'fr')).toBe(true);
  });
});
