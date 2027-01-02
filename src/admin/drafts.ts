import { parseChannels } from '../../shared/channels/parseChannels';
import type { Place } from '../../shared/channels/places';
import type {
  CatalogChannel,
  ChannelGroup,
  ChannelLanguage,
  ChannelLimit,
} from '../../shared/channels/types';

/** A channel as it is being edited: sources are free text, one address per line. */
export interface DraftChannel {
  /** Stable identity for the editor row; never saved. */
  key: string;
  id: string;
  name: string;
  /** Empty when the channel has no separate English name. */
  nameEn: string;
  short: string;
  /** Empty when the channel has no logo. */
  logo: string;
  /** Empty when the channel's language is the one its group implies. */
  language: ChannelLanguage | '';
  /** Empty when no place is known. */
  place: Place | '';
  /** Empty when the channel works fully. */
  limits: ChannelLimit[];
  group: ChannelGroup;
  sourcesText: string;
}

export function toDraft(channel: CatalogChannel): DraftChannel {
  const {
    sources,
    nameEn = '',
    logo = '',
    language = '',
    place = '',
    limits = [],
    ...rest
  } = channel;
  return {
    ...rest,
    nameEn,
    logo,
    language,
    place,
    limits,
    key: crypto.randomUUID(),
    sourcesText: sources.join('\n'),
  };
}

export function createEmptyDraft(sourcesText = '', name = ''): DraftChannel {
  return {
    key: crypto.randomUUID(),
    id: '',
    name,
    nameEn: '',
    short: '',
    logo: '',
    language: '',
    place: '',
    limits: [],
    group: 'israel',
    sourcesText,
  };
}

export function draftSources(draft: DraftChannel): string[] {
  return draft.sourcesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

const withSources = (draft: DraftChannel, sources: readonly string[]): DraftChannel => ({
  ...draft,
  sourcesText: [...new Set(sources)].join('\n'),
});

/** Converts drafts to channels, throwing the validator's message when something is wrong. */
export function draftsToChannels(drafts: readonly DraftChannel[]): CatalogChannel[] {
  return parseChannels(
    drafts.map((draft) => ({
      id: draft.id.trim(),
      name: draft.name.trim(),
      ...(draft.nameEn.trim() ? { nameEn: draft.nameEn.trim() } : {}),
      short: draft.short.trim(),
      ...(draft.logo.trim() ? { logo: draft.logo.trim() } : {}),
      ...(draft.language ? { language: draft.language } : {}),
      ...(draft.place ? { place: draft.place } : {}),
      ...(draft.limits.length > 0 ? { limits: draft.limits } : {}),
      group: draft.group,
      sources: draftSources(draft),
    })),
  );
}

/** The draft with `url` as its first link, the one viewers get, without duplicating it. */
export const withPrimarySource = (draft: DraftChannel, url: string) =>
  withSources(draft, [url, ...draftSources(draft)]);

/**
 * The list with one channel at another place of its own group, counted from 0. The rest keep
 * their order, and the other groups their places in the list: viewers see each group apart.
 */
export function placeDraft(drafts: readonly DraftChannel[], key: string, place: number) {
  const moved = drafts.find((draft) => draft.key === key);
  if (!moved) return [...drafts];
  const group = drafts.filter((draft) => draft.group === moved.group && draft !== moved);
  group.splice(Math.max(0, place), 0, moved);
  return drafts.map((draft) => (draft.group === moved.group ? (group.shift() ?? draft) : draft));
}

/**
 * How many things differ from the saved list: each channel edited, added or removed, and one
 * more if the order changed. An edit put back counts for nothing.
 */
export function countChanges(saved: readonly DraftChannel[], current: readonly DraftChannel[]) {
  const before = new Map(saved.map((draft) => [draft.key, draft]));
  const after = new Set(current.map((draft) => draft.key));
  let changes = 0;
  for (const draft of current) {
    const old = before.get(draft.key);
    if (!old || JSON.stringify(old) !== JSON.stringify(draft)) changes += 1;
  }
  for (const draft of saved) if (!after.has(draft.key)) changes += 1;

  const keptOrder = (list: readonly DraftChannel[]) =>
    list.filter((draft) => before.has(draft.key) && after.has(draft.key)).map(({ key }) => key);
  if (keptOrder(saved).join() !== keptOrder(current).join()) changes += 1;
  return changes;
}

/** The draft without one of its links, the others kept in order. */
export const withoutSource = (draft: DraftChannel, url: string) =>
  withSources(
    draft,
    draftSources(draft).filter((source) => source !== url),
  );

/** The draft with a new link in the place of `old`, or after the others when there is no old one. */
export function withSource(draft: DraftChannel, url: string, old: string | null) {
  const others = draftSources(draft).filter((source) => source !== url || source === old);
  return withSources(
    draft,
    old === null ? [...others, url] : others.map((source) => (source === old ? url : source)),
  );
}
