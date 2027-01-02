import { RADIO_GROUPS } from '../../shared/channels/types';
import { areaParts } from '../channels/areaParts';
import { buildSections } from '../channels/buildSections';
import { STRINGS } from '../i18n/strings';
import type { DraftChannel } from './drafts';

export interface OrderPart {
  id: string;
  label: string;
  drafts: DraftChannel[];
}

/**
 * The list as viewers see it in Hebrew: each section, and each area of regional radio, with the
 * channels whose order among themselves counts. Made by the site's own code, so that the two
 * cannot differ.
 */
export function orderParts(drafts: readonly DraftChannel[]): OrderPart[] {
  const t = STRINGS.he;
  const byKey = new Map(drafts.map((draft) => [draft.key, draft]));
  const channels = drafts.map(({ key, name, short, group, place, language }) => ({
    id: key,
    name,
    short,
    group,
    sources: [],
    ...(place ? { place } : {}),
    ...(language ? { language } : {}),
  }));
  const draftsOf = (listed: readonly { id: string }[]) =>
    listed.flatMap(({ id }) => byKey.get(id) ?? []);

  return buildSections(channels, [], [], t, 'he').flatMap((section): OrderPart[] => {
    const isRadio = RADIO_GROUPS.some((group) => group === section.id);
    const title = isRadio ? `רדיו · ${section.title}` : section.title;
    if (!section.isByArea) {
      return [{ id: section.id, label: title, drafts: draftsOf(section.channels) }];
    }
    return areaParts(section.channels).map(({ area, channels: listed }) => ({
      id: `${section.id}-${area ?? 'none'}`,
      label: `${title} · ${area ? t.areas[area] : t.noArea}`,
      drafts: draftsOf(listed),
    }));
  });
}
