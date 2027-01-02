import { isHlsSource } from '../../shared/channels/sources';
import { parseChannels } from '../../shared/channels/parseChannels';
import type { CatalogChannel } from '../../shared/channels/types';
import { isHttpsUrl } from '../../shared/channels/url';

export type AddEntry =
  | { kind: 'stream'; url: string }
  | { kind: 'page'; url: string }
  | { kind: 'name'; name: string }
  /** Whole channels, as the list itself is written. */
  | { kind: 'channels'; channels: CatalogChannel[] }
  /** Meant as channels, but not right: nothing of it is taken. */
  | { kind: 'broken' }
  /** An address viewers' browsers would refuse. */
  | { kind: 'insecure' };

/** A radio station's plain audio, by its ending. */
const AUDIO = /\.(mp3|aac|aacp|m4a|ogg|opus)$/i;
/** "www.example.com/live": an address copied without its beginning. */
const BARE_ADDRESS = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i;

/** One channel or a list of them, held to the same rules as the list itself. */
function readChannels(text: string): AddEntry {
  try {
    const data: unknown = JSON.parse(text);
    const channels = parseChannels(Array.isArray(data) ? data : [data]);
    return channels.length > 0 ? { kind: 'channels', channels } : { kind: 'broken' };
  } catch {
    return { kind: 'broken' };
  }
}

/** What was pasted or typed: a link to a broadcast, a web page that has one, a name, or whole channels. */
export function readAddEntry(text: string): AddEntry | null {
  const entry = text.trim();
  if (!entry) return null;
  if (/^[[{]/.test(entry)) return readChannels(entry);
  const isAddress = /^[a-z][a-z0-9+.-]*:\/\//i.test(entry);
  if (!isAddress && !BARE_ADDRESS.test(entry)) return { kind: 'name', name: entry };
  const url = isAddress ? entry : `https://${entry}`;
  if (!isHttpsUrl(url)) return { kind: 'insecure' };
  const { port, pathname } = new URL(url);
  // A page is hardly ever at a port of its own, while audio servers often are.
  const isStream = isHlsSource(url) || port !== '' || AUDIO.test(pathname);
  return { kind: isStream ? 'stream' : 'page', url };
}
