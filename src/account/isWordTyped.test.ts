import { describe, expect, it } from 'vitest';
import { LANGUAGES, STRINGS } from '../i18n/strings';
import { isWordTyped } from './isWordTyped';

describe('isWordTyped', () => {
  it.each(LANGUAGES)('takes the word of %s as a phone would type it', (language) => {
    const word = STRINGS[language].deleteWord;
    const capital = word.charAt(0).toUpperCase() + word.slice(1);
    expect(isWordTyped(word, word)).toBe(true);
    expect(isWordTyped(` ${capital} `, word)).toBe(true);
    expect(isWordTyped(word.slice(0, -1), word)).toBe(false);
    expect(isWordTyped('', word)).toBe(false);
  });
});
