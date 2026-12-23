import { latestEpisodes, parseEpisodes, type Episode } from './episodes';
import type { Program } from './stationPrograms';

const TIMEOUT_MS = 15_000;
/** Feeds hold years of episodes (over 2 MB), newest first: the start is all that is needed. */
const MAX_CHARS = 60_000;

/** The start of a text file; the rest is not downloaded. */
async function fetchStart(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  while (text.length < MAX_CHARS) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return text;
}

/** A station's newest episodes. A programme that does not answer is left out; if none do, it throws. */
export async function fetchEpisodes(
  programs: readonly Program[],
  signal: AbortSignal,
): Promise<Episode[]> {
  const limit = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]);
  const results = await Promise.allSettled(
    programs.map(async ({ title, feed }) => {
      const url = `https://www.omnycontent.com/d/playlist/${feed}/podcast.rss`;
      return parseEpisodes(await fetchStart(url, limit), title);
    }),
  );
  const answered = results.flatMap((result) =>
    result.status === 'fulfilled' ? [result.value] : [],
  );
  if (answered.length === 0) throw new Error('No programme answered');
  return latestEpisodes(answered);
}
