import type { Language } from '../i18n/strings';
import type { CatalogChannel, ChannelLanguage } from './index';

/** How many channels a language needs for a section of its own; fewer stay together. */
export const MIN_CHANNELS_FOR_LANGUAGE = 3;

/**
 * Splits the "other languages" channels: the languages with a section of their own, in the
 * order they first appear in the list, but the viewer's own language first.
 */
export function sectionLanguages(
  channels: readonly CatalogChannel[],
  viewerLanguage: Language,
): ChannelLanguage[] {
  const counts = new Map<ChannelLanguage, number>();
  for (const { language } of channels) {
    if (language) counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  const large = [...counts].filter(([, count]) => count >= MIN_CHANNELS_FOR_LANGUAGE);
  const languages = large.map(([language]) => language);
  return [
    ...languages.filter((language) => language === viewerLanguage),
    ...languages.filter((language) => language !== viewerLanguage),
  ];
}
