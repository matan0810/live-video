import type { ChannelGroup } from '../../shared/channels/types';

/** Regional radio is listed under a heading for each area. */
export const isListedByArea = (group: ChannelGroup) => group === 'radio-regional';

/** A language with enough of these channels gets a heading of its own. */
export const isListedByLanguage = (group: ChannelGroup) => group === 'languages';
