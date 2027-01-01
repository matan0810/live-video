import { describe, expect, it } from 'vitest';
import fixture from '../../tests/fixtures/channels.json';
import { parseChannels } from '../../shared/channels/parseChannels';
import { channelsToLink, linkedChannels } from './ownLinkLists';

const CHANNELS = parseChannels(fixture);
const LINK = 'https://own.example/live.m3u8';
const [first, second] = CHANNELS;

describe('the channels with a link of one’s own', () => {
  it('are in the order of the site’s list, and then those it no longer has', () => {
    const own = { gone: [LINK], [second?.id ?? '']: [LINK], [first?.id ?? '']: [LINK] };
    expect(linkedChannels(own, CHANNELS)).toEqual([
      { id: first?.id, channel: first, link: LINK },
      { id: second?.id, channel: second, link: LINK },
      { id: 'gone', channel: null, link: LINK },
    ]);
    expect(linkedChannels({}, CHANNELS)).toEqual([]);
  });

  it('are not offered again, and every other one is, as TV or radio', () => {
    const own = { [first?.id ?? '']: [LINK] };
    const offered = [
      ...channelsToLink(own, CHANNELS, 'tv'),
      ...channelsToLink(own, CHANNELS, 'radio'),
    ];
    expect(offered).toHaveLength(CHANNELS.length - 1);
    expect(offered).not.toContain(first);
    expect(channelsToLink(own, CHANNELS, 'radio').length).toBeGreaterThan(0);
  });
});
