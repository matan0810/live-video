import { isRecord } from '../../shared/isRecord';

/** What the directory knows to be wrong with a stream. */
export type DirectoryLimit = 'geo-blocked' | 'not-24-7';

/** Its labels, as it writes them; any other is passed over. */
const LIMITS: readonly (readonly [string, DirectoryLimit])[] = [
  ['Geo-blocked', 'geo-blocked'],
  ['Not 24/7', 'not-24-7'],
];

/** A stream listed by the community-maintained iptv-org directory. */
export interface DirectoryStream {
  channel: string;
  title: string;
  quality: string;
  url: string;
  limits: DirectoryLimit[];
}

const DIRECTORY_URL = 'https://iptv-org.github.io/api/streams.json';
export const MAX_RESULTS = 30;

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

/** Reads the directory defensively: its format is outside this project's control. */
export function parseDirectory(data: unknown): DirectoryStream[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((entry: unknown) => {
    if (!isRecord(entry)) return [];
    const { channel, title, quality, url, labels } = entry;
    const given: unknown[] = Array.isArray(labels) ? labels : [];
    if (typeof url !== 'string' || !url.startsWith('https://')) return [];
    return [
      {
        channel: text(channel),
        title: text(title),
        quality: text(quality),
        url,
        limits: LIMITS.flatMap(([label, limit]) => (given.includes(label) ? [limit] : [])),
      },
    ];
  });
}

/** The country in a directory id ("Kan11.il"), as the browser's list of countries knows it. */
export function countryOf(channel: string): string | null {
  const code = /\.([a-z]{2})$/.exec(channel)?.[1]?.toUpperCase();
  if (!code) return null;
  return code === 'UK' ? 'GB' : code;
}

/** Those with no known limit come first, so that the cut leaves out the weaker ones. */
export function searchDirectory(streams: readonly DirectoryStream[], query: string) {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return [];
  return streams
    .filter((stream) => `${stream.channel} ${stream.title}`.toLowerCase().includes(needle))
    .sort((a, b) => a.limits.length - b.limits.length)
    .slice(0, MAX_RESULTS);
}

let loading: Promise<DirectoryStream[]> | null = null;

/** The directory is large, so it is downloaded once per visit, on the first search. */
export function fetchDirectory(): Promise<DirectoryStream[]> {
  loading ??= fetch(DIRECTORY_URL)
    .then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return parseDirectory(await response.json());
    })
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}
