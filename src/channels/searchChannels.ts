import type { Language } from '../i18n/strings';
import type { Channel } from './index';
import { languageName, placeSearchNames } from './placeNames';

/** Shorter than this, a query is no place: "us" would bring up half the list. */
const MIN_PLACE_QUERY = 3;

/** Lower case, no accents or Hebrew vowel marks, no spaces: "Kan 11" matches "kan11". */
export function normalizeForSearch(text: string): string {
  return text.normalize('NFKD').replace(/[̀-֑ͯ-ׇ]/g, '').toLowerCase().replace(/\s+/g, '');
}

/**
 * Whether the channel's name (in either language), short label or id holds the query, or its
 * country, area or language begins with it.
 */
export function matchesChannel(channel: Channel, query: string, language: Language): boolean {
  const wanted = normalizeForSearch(query);
  if (!wanted) return true;
  const isNamed = [channel.name, channel.nameEn, channel.short, channel.id].some(
    (text) => text !== undefined && normalizeForSearch(text).includes(wanted),
  );
  if (isNamed || wanted.length < MIN_PLACE_QUERY) return isNamed;
  return [
    ...(channel.place ? placeSearchNames(channel.place, language) : []),
    ...(channel.language ? [languageName(channel.language, language)] : []),
  ].some((text) => normalizeForSearch(text).startsWith(wanted));
}

interface Section {
  id: string;
  channels: readonly Channel[];
}

/**
 * The sections with only the channels that match, empty ones dropped. (A favourite is
 * listed only under favourites, so nothing shows twice.)
 */
export function filterSections<T extends Section>(
  sections: readonly T[],
  query: string,
  language: Language,
): T[] {
  if (!normalizeForSearch(query)) return [...sections];
  return sections
    .map((section) => ({
      ...section,
      channels: section.channels.filter((channel) => matchesChannel(channel, query, language)),
    }))
    .filter((section) => section.channels.length > 0);
}
