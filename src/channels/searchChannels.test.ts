import { describe, expect, it } from 'vitest';
import type { Channel } from './index';
import { filterSections, matchesChannel, normalizeForSearch } from './searchChannels';

const channel = (id: string, name: string, nameEn?: string, short = id): Channel => ({
  id,
  name,
  short,
  sources: [],
  ...(nameEn ? { nameEn } : {}),
});
const kan = channel('kan11', 'כאן 11', 'Kan 11', '11');
const cnn = channel('cnn-international', 'CNN International', undefined, 'CNN');

describe('normalizeForSearch', () => {
  it('ignores case, spaces, accents and Hebrew vowel marks', () => {
    expect(normalizeForSearch('Kan 11')).toBe('kan11');
    expect(normalizeForSearch('Français')).toBe('francais');
    expect(normalizeForSearch('עַרוּץ')).toBe('ערוץ');
  });
});

describe('matchesChannel', () => {
  it('finds a channel by its Hebrew or English name, short label or id', () => {
    expect(matchesChannel(kan, 'כאן', 'he')).toBe(true);
    expect(matchesChannel(kan, 'kan11', 'he')).toBe(true);
    expect(matchesChannel(cnn, 'cnn', 'he')).toBe(true);
    expect(matchesChannel(cnn, 'international', 'he')).toBe(true);
    expect(matchesChannel(cnn, 'כאן', 'he')).toBe(false);
  });
});

describe('search by place and language', () => {
  const iran = { ...channel('iran-international', 'Iran International'), place: 'IR' as const };
  const persian = { ...iran, language: 'fa' as const };

  it('finds a channel by its country, area or language, from the start of the word', () => {
    expect(matchesChannel(iran, 'איראן', 'he')).toBe(true);
    expect(matchesChannel(persian, 'פרסית', 'he')).toBe(true);
    expect(matchesChannel(persian, 'персид', 'ru')).toBe(true);
    expect(matchesChannel({ ...kan, place: 'north' }, 'צפון', 'he')).toBe(true);
    expect(matchesChannel({ ...cnn, place: 'US' }, 'ארה"ב', 'he')).toBe(true);
    expect(matchesChannel({ ...kan, place: 'US' }, 'צות', 'he')).toBe(false);
  });

  it('takes a query of one or two letters as a name only', () => {
    expect(matchesChannel({ ...kan, place: 'RU' }, 'רו', 'he')).toBe(false);
  });
});

describe('filterSections', () => {
  // A favourite is listed only under favourites (the page builds the sections that way).
  const sections = [
    { id: 'favorites', channels: [cnn] },
    { id: 'israel', channels: [kan] },
  ];

  it('keeps matching channels, favourites included, and drops empty sections', () => {
    expect(filterSections(sections, 'cnn', 'he')).toEqual([{ id: 'favorites', channels: [cnn] }]);
    expect(filterSections(sections, 'כאן', 'he')).toEqual([{ id: 'israel', channels: [kan] }]);
  });

  it('leaves everything as it is without a query', () => {
    expect(filterSections(sections, '  ', 'he')).toEqual(sections);
  });
});
