import { isHlsSource } from '../../shared/channels/sources';
import { isHttpsUrl } from '../../shared/channels/url';

export type AddEntry =
  | { kind: 'stream'; url: string }
  | { kind: 'page'; url: string }
  | { kind: 'name'; name: string }
  /** An address viewers' browsers would refuse. */
  | { kind: 'insecure' };

/** A radio station's plain audio, by its ending. */
const AUDIO = /\.(mp3|aac|aacp|m4a|ogg|opus)$/i;
/** "www.example.com/live": an address copied without its beginning. */
const BARE_ADDRESS = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i;

/** What was pasted or typed: a link to a broadcast, a web page that has one, or a name. */
export function readAddEntry(text: string): AddEntry | null {
  const entry = text.trim();
  if (!entry) return null;
  const isAddress = /^[a-z][a-z0-9+.-]*:\/\//i.test(entry);
  if (!isAddress && !BARE_ADDRESS.test(entry)) return { kind: 'name', name: entry };
  const url = isAddress ? entry : `https://${entry}`;
  if (!isHttpsUrl(url)) return { kind: 'insecure' };
  const { port, pathname } = new URL(url);
  // A page is hardly ever at a port of its own, while audio servers often are.
  const isStream = isHlsSource(url) || port !== '' || AUDIO.test(pathname);
  return { kind: isStream ? 'stream' : 'page', url };
}
