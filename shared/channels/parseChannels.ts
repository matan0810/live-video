import {
  CHANNEL_GROUPS,
  CHANNEL_LANGUAGES,
  CHANNEL_LIMITS,
  type CatalogChannel,
  type ChannelGroup,
  type ChannelLanguage,
  type ChannelLimit,
} from './types.ts';
import { isRecord } from '../isRecord.ts';
import { isPlace } from './places.ts';
import { isStreamSource } from './sources.ts';
import { isHttpsUrl } from './url.ts';

/** The fields a channel of the list may have. */
export const CHANNEL_FIELDS = [
  'id',
  'name',
  'nameEn',
  'short',
  'logo',
  'language',
  'place',
  'limits',
  'group',
  'sources',
] as const satisfies readonly (keyof CatalogChannel)[];

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LOCAL_LOGO_PATTERN = /^logos\/[a-z0-9-]+\.(svg|png|jpg|webp)$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isChannelLanguage(value: unknown): value is ChannelLanguage {
  return CHANNEL_LANGUAGES.some((language) => language === value);
}

function isChannelGroup(value: unknown): value is ChannelGroup {
  return CHANNEL_GROUPS.some((group) => group === value);
}

function isChannelLimit(value: unknown): value is ChannelLimit {
  return CHANNEL_LIMITS.some((limit) => limit === value);
}

/** A non-empty list of known tags, each once. */
function isLimitList(value: unknown): value is ChannelLimit[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(isChannelLimit) &&
    new Set(value).size === value.length
  );
}

function parseChannel(value: unknown, position: number): CatalogChannel {
  const fail = (reason: string): never => {
    throw new Error(`Channel #${position + 1}: ${reason}`);
  };

  if (!isRecord(value)) return fail('must be an object');
  const { id, name, nameEn, short, logo, language, place, limits, group, sources } = value;

  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    return fail('"id" must contain only lowercase letters, digits and dashes');
  }
  if (!isNonEmptyString(name)) return fail(`"name" is required (id: ${id})`);
  if (!isNonEmptyString(short)) return fail(`"short" is required (id: ${id})`);
  if (!isChannelGroup(group)) {
    return fail(`"group" must be one of: ${CHANNEL_GROUPS.join(', ')} (id: ${id})`);
  }
  // An empty list is allowed: an important channel with no working link right now stays
  // listed, shown as unavailable, until a link is added.
  if (!Array.isArray(sources)) {
    return fail(`"sources" must be a list (id: ${id})`);
  }
  if (!sources.every(isStreamSource)) {
    return fail(`every source must be an https URL or a mako: path (id: ${id})`);
  }

  if (nameEn !== undefined && !isNonEmptyString(nameEn)) {
    return fail(`"nameEn" must be a non-empty string when given (id: ${id})`);
  }

  const isValidLogo =
    logo === undefined ||
    (typeof logo === 'string' && (LOCAL_LOGO_PATTERN.test(logo) || isHttpsUrl(logo)));
  if (!isValidLogo) return fail(`"logo" must be logos/<file> or an https URL (id: ${id})`);

  if (language !== undefined && !isChannelLanguage(language)) {
    return fail(`"language" must be one of: ${CHANNEL_LANGUAGES.join(', ')} (id: ${id})`);
  }

  if (place !== undefined && !isPlace(place)) {
    return fail(`"place" must be a known area or country code (id: ${id})`);
  }

  if (limits !== undefined && !isLimitList(limits)) {
    return fail(`"limits" must list some of: ${CHANNEL_LIMITS.join(', ')}, once each (id: ${id})`);
  }

  return {
    id,
    name,
    ...(nameEn === undefined ? {} : { nameEn }),
    short,
    ...(logo === undefined ? {} : { logo }),
    ...(language === undefined ? {} : { language }),
    ...(place === undefined ? {} : { place }),
    ...(limits === undefined ? {} : { limits }),
    group,
    sources,
  };
}

/**
 * Validates raw channel data (from the Worker, the published copy or storage)
 * and returns it as typed channels. Throws a descriptive error on the first problem.
 */
export function parseChannels(data: unknown): CatalogChannel[] {
  if (!Array.isArray(data)) throw new Error('Channel list must be an array');

  const channels = data.map(parseChannel);
  const seen = new Set<string>();
  for (const { id } of channels) {
    if (seen.has(id)) throw new Error(`Duplicate channel id: ${id}`);
    seen.add(id);
  }
  return channels;
}
