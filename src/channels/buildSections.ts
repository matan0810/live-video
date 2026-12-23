import type { ChannelSection } from '../components/ChannelList';
import type { Language, Strings } from '../i18n/strings';
import { areaParts } from './areaParts';
import { CHANNEL_GROUPS, type CatalogChannel, type Channel } from './index';
import { isRadio } from './isRadio';
import { sectionLanguages } from './languageSections';

/**
 * Groups channels for display: favourites first, then the user's own (channels, then
 * stations: each shows in its own tab), then the catalog. A language with enough channels
 * among the "other languages" gets a section of its own, folded until opened unless it is the
 * viewer's language.
 */
export function buildSections(
  catalogChannels: readonly CatalogChannel[],
  customChannels: readonly Channel[],
  favoriteIds: readonly string[],
  t: Strings,
  language: Language,
): ChannelSection[] {
  const allChannels = [...customChannels, ...catalogChannels];
  const isFavorite = (channel: Channel) => favoriteIds.includes(channel.id);
  const favorites = favoriteIds.flatMap(
    (id) => allChannels.find((channel) => channel.id === id) ?? [],
  );
  // Counted with the favourites, so starring a channel never breaks up its section.
  const ownSections = sectionLanguages(
    catalogChannels.filter((channel) => channel.group === 'languages'),
    language,
  );

  const catalogSections = CHANNEL_GROUPS.flatMap((group): ChannelSection[] => {
    const channels = catalogChannels.filter(
      (channel) => channel.group === group && !isFavorite(channel),
    );
    if (group === 'radio-regional') {
      const byArea = areaParts(channels).flatMap((part) => part.channels);
      return [{ id: group, title: t.groups[group], channels: byArea, isByArea: true }];
    }
    if (group === 'parliaments') {
      return [{ id: group, title: t.groups[group], channels, startsFolded: true }];
    }
    if (group !== 'languages') return [{ id: group, title: t.groups[group], channels }];
    return [
      ...ownSections.map((code) => ({
        id: `language-${code}`,
        title: t.languageTitles[code],
        channels: channels.filter((channel) => channel.language === code),
        language: code,
        startsFolded: code !== language,
      })),
      {
        id: group,
        title: t.groups[group],
        channels: channels.filter(
          (channel) => !channel.language || !ownSections.includes(channel.language),
        ),
      },
    ];
  });

  const sections: ChannelSection[] = [
    { id: 'favorites', title: t.favorites, channels: favorites },
    {
      id: 'custom',
      title: t.myChannels,
      channels: customChannels.filter((channel) => !isFavorite(channel) && !isRadio(channel)),
    },
    {
      id: 'custom-radio',
      title: t.myStations,
      channels: customChannels.filter((channel) => !isFavorite(channel) && isRadio(channel)),
    },
    ...catalogSections,
  ];
  return sections.filter((section) => section.channels.length > 0);
}
