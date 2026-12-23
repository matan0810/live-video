import type { Language } from '../i18n/strings';
import type { Channel } from './index';

const HEBREW = /[\u05d0-\u05ea]/;

/**
 * Hebrew shows the channel's own name. Any other language shows its English name, except
 * that a viewer reads a channel in their own language by its own name ("DW Русский").
 */
export function displayName(channel: Channel, language: Language) {
  if (language === 'he' || !channel.nameEn) return channel.name;
  const isOwnLanguage = channel.language === language && !HEBREW.test(channel.name);
  return isOwnLanguage ? channel.name : channel.nameEn;
}
