/**
 * Checks that every stream viewers are offered answers with a live HLS playlist they can
 * actually watch (sound, quality, a format browsers play, a server that allows the site),
 * or for a radio station's plain audio stream, with audio:
 * the list in the Worker's storage.
 *
 * Usage: API_URL=https://… [STATUS_FILE=status.json] node scripts/check-links.ts
 * Prints a Markdown report (in Hebrew, for the owner) and exits with code 1 when a channel
 * cannot be watched. With STATUS_FILE it also writes the results as JSON (shared/linkStatus.ts),
 * which the workflow stores for the admin area's status board.
 */
import { writeFile } from 'node:fs/promises';
import { isHlsSource, resolveStreamUrl } from '../shared/channels/sources.ts';
import type { LinkStatus } from '../shared/linkStatus.ts';
import { findStreamProblems, isAudioContentType } from '../shared/streamProblems.ts';
import { formatReport, LIMITATIONS, needsAttention, type SourceResult } from './linkReport.ts';
import { fetchSavedList } from './savedList.ts';
import { acknowledgeLimits } from '../shared/linkStatus.ts';

/** What was checked, as the report names it. */
const LIST_NAME = 'רשימת הערוצים';
const TIMEOUT_MS = 15_000;
const HLS_SIGNATURE = '#EXTM3U';
const SITE_ORIGIN = 'https://matan0810.github.io';
/** Hosts that refuse anyone outside Israel, where the check runs; a failure there says nothing. */
const ISRAEL_ONLY_HOSTS = new Set([
  'kancdn.medonecdn.net',
  // Radio Tel Aviv 102 and Hamesh 99.5: their CDN refuses addresses outside Israel.
  '102.livecdn.biz',
  '995.livecdn.biz',
]);
// Some CDNs refuse requests that do not look like they come from a browser.
const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/** The error's code or kind, never its message, which names the stream's host. */
function failureReason(error: unknown) {
  if (!(error instanceof Error)) return 'failed';
  const { cause } = error;
  if (cause instanceof Error && 'code' in cause) return String(cause.code);
  return error.name;
}

async function checkSource(url: string): Promise<SourceResult> {
  const down = (detail: string): SourceResult => ({
    url,
    state: URL.canParse(url) && ISRAEL_ONLY_HOSTS.has(new URL(url).hostname) ? 'abroad' : 'down',
    detail,
    problems: [],
  });
  try {
    const response = await fetch(await resolveStreamUrl(url), {
      headers: { 'User-Agent': USER_AGENT, Origin: SITE_ORIGIN },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return down(`HTTP ${response.status}`);

    // A radio station's plain audio stream never ends: its headers are enough, and the
    // browser plays it without CORS, so the site's origin is not checked.
    if (!isHlsSource(url)) {
      const type = response.headers.get('Content-Type') ?? '';
      await response.body?.cancel();
      return isAudioContentType(type)
        ? { url, state: 'ok', detail: 'OK', problems: [] }
        : down(`not an audio stream (${type || 'no type'})`);
    }

    const body = await response.text();
    if (!body.trimStart().startsWith(HLS_SIGNATURE)) return down('not an HLS playlist');
    const allowed = response.headers.get('Access-Control-Allow-Origin');
    const problems = findStreamProblems(body, allowed, SITE_ORIGIN);
    const isSevere = problems.some((problem) => !LIMITATIONS.includes(problem));
    const state = isSevere ? 'problems' : problems.length > 0 ? 'limited' : 'ok';
    return { url, state, detail: 'OK', problems };
  } catch (error) {
    return down(failureReason(error));
  }
}

const { channels } = await fetchSavedList().catch((error: unknown) => {
  // On the report too: the workflow opens an issue with what is printed here.
  console.log(`לא ניתן לקרוא את רשימת הערוצים מהשרת, ולכן לא נבדק דבר: ${String(error)}`);
  process.exit(1);
});
const results = await Promise.all(
  channels.map(async (channel) => ({
    name: channel.name,
    id: channel.id,
    sources: (await Promise.all(channel.sources.map(checkSource))).map((source) =>
      acknowledgeLimits(source, channel.limits),
    ),
  })),
);

console.log(formatReport(results, LIST_NAME));
if (process.env.STATUS_FILE) {
  const status: LinkStatus = {
    checkedAt: new Date().toISOString(),
    from: LIST_NAME,
    channels: results,
  };
  await writeFile(process.env.STATUS_FILE, JSON.stringify(status));
}
process.exitCode = needsAttention(results) ? 1 : 0;
