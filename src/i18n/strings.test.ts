import { describe, expect, it } from 'vitest';
import { defaultLanguage, isLanguage, LANGUAGES, STRINGS } from './strings';

describe('defaultLanguage', () => {
  it.each([
    [['he-IL', 'en-US'], 'he'],
    [['en-US', 'he'], 'he'],
    [['iw'], 'en'],
    [['en-GB'], 'en'],
    [['ru-RU', 'en-US'], 'ru'],
    [['fr'], 'fr'],
    [['uk', 'fr-CA', 'en'], 'fr'],
    [['ru', 'he'], 'he'],
    [[], 'en'],
  ])('%j → %s', (languages, expected) => {
    expect(defaultLanguage(languages)).toBe(expected);
  });
});

describe('isLanguage', () => {
  it('accepts only supported languages', () => {
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('de')).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });
});

describe('STRINGS', () => {
  it.each(LANGUAGES)('has every text in %s, as many tips and shortcuts', (language) => {
    const strings = STRINGS[language];
    expect(Object.keys(strings).sort()).toEqual(Object.keys(STRINGS.he).sort());
    expect(Object.keys(strings.aboutTips)).toEqual(Object.keys(STRINGS.he.aboutTips));
    expect(strings.shortcuts).toHaveLength(STRINGS.he.shortcuts.length);
  });

  it('leaves no Hebrew in the other languages', () => {
    for (const language of LANGUAGES.filter((id) => id !== 'he')) {
      expect(JSON.stringify(STRINGS[language])).not.toMatch(/[\u05d0-\u05ea]/);
    }
  });

  it('counts in Russian by its three plural forms', () => {
    expect([1, 3, 5, 11, 21].map(STRINGS.ru.channelCount)).toEqual([
      '1 канал',
      '3 канала',
      '5 каналов',
      '11 каналов',
      '21 канал',
    ]);
  });
});
