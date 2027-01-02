import { draftSources, type DraftChannel } from './drafts';
import type { DirectoryStream } from './streamDirectory';

/** Whether the list already has this very link, or the channel with another one. */
export type Listed = 'link' | 'channel' | null;

const plain = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Tells which of the directory's streams are on the list already, by link or by name. */
export function listedStreams(
  drafts: readonly DraftChannel[],
  streams: readonly DirectoryStream[],
): (stream: DirectoryStream) => Listed {
  const links = new Set(drafts.flatMap(draftSources));
  const names = new Set(drafts.flatMap(({ name, nameEn }) => [plain(name), plain(nameEn)]));
  names.delete('');
  // A channel whose other link is ours is ours too, whatever it is called here.
  const channels = new Set(
    streams.filter(({ url }) => links.has(url)).map(({ channel }) => channel),
  );
  channels.delete('');
  return ({ url, channel, title }) => {
    if (links.has(url)) return 'link';
    const isKnown =
      channels.has(channel) ||
      names.has(plain(title)) ||
      names.has(plain(channel.split('.')[0] ?? ''));
    return isKnown ? 'channel' : null;
  };
}
