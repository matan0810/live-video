// Control characters and characters that reorder or hide text have no place in shown text.
const UNSAFE_CHARACTERS = /[\p{Cc}\u200B-\u200F\u202A-\u202E\u2066-\u2069]/gu;

/** Text from outside without unsafe characters, trimmed. */
export const withoutUnsafeCharacters = (text: string) =>
  text.replace(UNSAFE_CHARACTERS, ' ').trim();
