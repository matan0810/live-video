import { isArea, type Country, type Place } from '../../shared/channels/places';
import type { ChannelLanguage } from '../../shared/channels/types';
import { STRINGS, type Language } from '../i18n/strings';

/** Everyday names the browser's own list of countries does not use. */
const EVERYDAY_NAMES: Partial<Record<Country, readonly string[]>> = {
  AE: ['אמירויות', 'דובאי', 'UAE'],
  GB: ['בריטניה', 'אנגליה', 'UK', 'Britain', 'England', 'Англия', 'Angleterre'],
  TR: ['תורכיה', 'Turkey'],
  US: ['ארה"ב', 'ארה״ב', 'אמריקה', 'USA', 'America', 'США', 'Америка'],
};

/** One reader per language and kind: making them is slow, and search asks on every key. */
const readers = new Map<string, Intl.DisplayNames>();

function reader(language: Language, type: 'region' | 'language') {
  const key = `${language} ${type}`;
  const known = readers.get(key);
  if (known) return known;
  const made = new Intl.DisplayNames([language], { type });
  readers.set(key, made);
  return made;
}

export function placeName(place: Place, language: Language): string {
  if (isArea(place)) return STRINGS[language].areas[place];
  return reader(language, 'region').of(place) ?? place;
}

/** Every name a viewer may look a place up by. */
export function placeSearchNames(place: Place, language: Language): string[] {
  return [placeName(place, language), ...(isArea(place) ? [] : (EVERYDAY_NAMES[place] ?? []))];
}

/** A broadcast language's name, in the interface language. */
export function languageName(code: ChannelLanguage, language: Language): string {
  return reader(language, 'language').of(code) ?? code;
}
