import { isRecord } from '../../shared/isRecord';
/** A stream listed by the community-maintained iptv-org directory. */
export interface DirectoryStream {
  channel: string;
  title: string;
  quality: string;
  url: string;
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
    const { channel, title, quality, url } = entry;
    if (typeof url !== 'string' || !url.startsWith('https://')) return [];
    return [{ channel: text(channel), title: text(title), quality: text(quality), url }];
  });
}

export function searchDirectory(streams: readonly DirectoryStream[], query: string) {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return [];
  return streams
    .filter((stream) => `${stream.channel} ${stream.title}`.toLowerCase().includes(needle))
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
