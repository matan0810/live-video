import { isHttpsUrl } from '../../shared/channels/url';
import { xmlAttribute, xmlText } from '../../shared/xmlText';

export interface Episode {
  /** The recording's address, which is also its identity. */
  url: string;
  title: string;
  program: string;
  publishedAt: number;
  /** Null when the feed does not say. */
  seconds: number | null;
}

/** Per programme, so a daily one does not push the weekly ones out. */
const EPISODES_PER_PROGRAM = 4;
const EPISODES_SHOWN = 10;

/** "3600", "59:30" or "1:02:03", as feeds write a length. */
function readSeconds(text: string): number | null {
  if (!/^\d+(:\d{1,2}){0,2}$/.test(text)) return null;
  return text.split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

function readEpisode(item: string, program: string): Episode | null {
  const url = xmlAttribute(item, 'enclosure', 'url');
  const title = xmlText(item, 'title');
  const publishedAt = Date.parse(xmlText(item, 'pubDate'));
  if (!isHttpsUrl(url) || !title || Number.isNaN(publishedAt)) return null;
  return {
    url,
    title,
    program,
    publishedAt,
    seconds: readSeconds(xmlText(item, 'itunes:duration')),
  };
}

/** The newest episodes in the start of a feed; one cut in the middle is left out. */
export function parseEpisodes(xml: string, program: string): Episode[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items
    .flatMap((item) => readEpisode(item, program) ?? [])
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, EPISODES_PER_PROGRAM);
}

/** One list out of all the station's programmes, newest first. */
export function latestEpisodes(perProgram: readonly (readonly Episode[])[]): Episode[] {
  return perProgram
    .flat()
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, EPISODES_SHOWN);
}
