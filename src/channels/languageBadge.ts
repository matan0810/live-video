import {
  GROUP_LANGUAGES,
  type Channel,
  type ChannelGroup,
  type ChannelLanguage,
} from '../../shared/channels/types';

/**
 * A short language tag ("AR", "FR"…) for a channel whose language differs from the one its
 * group mostly speaks, or null when the group, or the section it is shown in, already says it
 * (or nothing is known).
 */
export function languageBadge(
  channel: Channel & { group?: ChannelGroup },
  sectionLanguage?: ChannelLanguage,
): string | null {
  if (!channel.language || !channel.group) return null;
  const said = sectionLanguage ?? GROUP_LANGUAGES[channel.group];
  return channel.language === said ? null : channel.language.toUpperCase();
}
