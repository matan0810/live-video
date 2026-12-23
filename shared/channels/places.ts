/** Parts of Israel, for regional radio, in the order the list shows them. */
export const AREAS = ['center', 'jerusalem', 'haifa', 'north', 'south'] as const;

export type Area = (typeof AREAS)[number];

/** Countries a channel may be tagged with, as ISO 3166-1 codes. */
export const COUNTRIES = [
  'AE',
  'AR',
  'AU',
  'BR',
  'CA',
  'CG',
  'CH',
  'CN',
  'CZ',
  'DE',
  'EG',
  'ES',
  'NL',
  'FR',
  'GB',
  'IL',
  'IN',
  'IR',
  'IT',
  'JO',
  'JP',
  'KR',
  'LB',
  'MX',
  'QA',
  'RU',
  'SA',
  'SG',
  'TR',
  'UA',
  'US',
] as const;

export type Country = (typeof COUNTRIES)[number];

/**
 * Where a channel belongs, so it can be found by place: a part of Israel for a local station,
 * else a country: the one it broadcasts from or, when it is made for one other country (the
 * Persian channels), that one.
 */
export type Place = Area | Country;

export const PLACES: readonly Place[] = [...AREAS, ...COUNTRIES];

export function isPlace(value: unknown): value is Place {
  return PLACES.some((place) => place === value);
}

export function isArea(place: Place): place is Area {
  return AREAS.some((area) => area === place);
}
