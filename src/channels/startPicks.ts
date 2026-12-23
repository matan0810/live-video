import type { ChannelSection } from '../components/ChannelList';
import type { Language } from '../i18n/strings';
import { GROUP_LANGUAGES, type Channel } from './index';

export const START_PICKS = 4;

/**
 * The channels offered in the middle of the page before anything plays: the viewer's
 * favourites, then the leading channels in their language, then the list from its top. Only
 * channels that have a link.
 */
export function startPicks(
  sections: readonly ChannelSection[],
  language: Language,
  unavailableIds: ReadonlySet<string>,
): Channel[] {
  const isOwnLanguage = (section: ChannelSection) => {
    const group = section.channels[0]?.group;
    return (section.language ?? (group && GROUP_LANGUAGES[group])) === language;
  };
  const favorites = sections.filter((section) => section.id === 'favorites');
  const ordered = [...favorites, ...sections.filter(isOwnLanguage), ...sections];
  const channels = new Set<Channel>(ordered.flatMap((section) => section.channels));
  return [...channels]
    .filter((channel) => channel.sources.length > 0 && !unavailableIds.has(channel.id))
    .slice(0, START_PICKS);
}
