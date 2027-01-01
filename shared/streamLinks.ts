import { isHttpsUrl } from './channels/url';

/** Where a stream link was found, from the cheapest method to the last resort. */
export const LINK_SOURCES = ['page', 'frame', 'browser', 'directory', 'bookmark'] as const;
export type LinkSource = (typeof LINK_SOURCES)[number];

export interface FoundLink {
  url: string;
  source: LinkSource;
}

/** At most this many links are reported, so a huge page cannot produce a huge answer. */
export const MAX_STREAM_LINKS = 20;

const M3U8_PATTERN = /https?:\/\/[^\s"'<>`()\\]+?\.m3u8(?:\?[^\s"'<>`()\\]*)?/gi;
const RELATIVE_M3U8_PATTERN =
  /(?:src|href|file|url|source)\s*[=:]\s*["']([^"'<>\s]+?\.m3u8[^"'<>\s]*)["']/gi;
const IFRAME_PATTERN = /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;

/** Pages often hide addresses in JavaScript strings, as "https:\/\/..." or "/". */
function unescapeJs(text: string) {
  return text
    .replace(/\\u002[fF]/g, '/')
    .replace(/\\u0026/g, '&')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&');
}

function resolve(link: string, baseUrl: string) {
  try {
    return new URL(link, baseUrl).toString();
  } catch {
    return null;
  }
}

/** Finds HLS (.m3u8) addresses in a web page, absolute or relative to `baseUrl`. https only. */
export function findStreamLinks(html: string, baseUrl: string): string[] {
  const text = unescapeJs(html);
  const found = [
    ...[...text.matchAll(M3U8_PATTERN)].map((match) => match[0]),
    ...[...text.matchAll(RELATIVE_M3U8_PATTERN)].flatMap((match) =>
      match[1] ? [resolve(match[1], baseUrl)] : [],
    ),
  ];
  const links = found.filter((link): link is string => link !== null && isHttpsUrl(link));
  return [...new Set(links)].slice(0, MAX_STREAM_LINKS);
}

/** Finds embedded players (iframes) on a page, whose own pages may hold the stream. */
export function findIframes(html: string, baseUrl: string): string[] {
  const frames = [...html.matchAll(IFRAME_PATTERN)].flatMap((match) =>
    match[1] ? [resolve(unescapeJs(match[1]), baseUrl)] : [],
  );
  return [...new Set(frames.filter((frame): frame is string => isHttpsUrl(frame)))];
}

const STREAM_REQUEST_PATTERN = /\.m3u8(?:[?#]|$)/i;

/** Whether a URL a player requested is an HLS playlist. */
function isStreamRequest(url: string): boolean {
  if (!isHttpsUrl(url)) return false;
  try {
    return STREAM_REQUEST_PATTERN.test(new URL(url).pathname + new URL(url).search);
  } catch {
    return false;
  }
}

/** One numbered server of a delivery network: it may be gone tomorrow, its network's name stays. */
const NUMBERED_EDGE = /^n-\d+-\d+\.il\.cdn-redge\.media$/i;

function stableHost({ hostname, pathname }: URL) {
  if (!NUMBERED_EDGE.test(hostname)) return hostname;
  return pathname.includes('/oil/kancdn-live/') ? 'kancdn.medonecdn.net' : 'r.il.cdn-redge.media';
}

/**
 * The HLS playlist behind an address a player requested, or null when there is none. Some
 * players ask for DASH (`/livedash/…/live.livx?indexMode…`), which the site does not play;
 * the same server offers the same stream as HLS at an address made from it.
 */
export function normalizeStreamUrl(url: string): string | null {
  if (isStreamRequest(url)) return url;
  if (!isHttpsUrl(url)) return null;
  const address = new URL(url);
  const query = address.searchParams;
  const isIndex =
    /^\/live(dash|hls)\/.*\/live\.livx$/.test(address.pathname) && query.has('indexMode');
  // Those of one track carry its pieces, not the stream.
  if (!isIndex || ['audio', 'video'].includes(query.get('type') ?? '')) return null;
  const path = address.pathname.replace('/livedash/', '/livehls/');
  return `https://${stableHost(address)}${path}/playlist.m3u8`;
}

const TOKEN_PARAMS =
  /^(token|tkn|hdnea|hdnts|hdntl|exp|expires|expiry|e|st|signature|sig|policy|key-pair-id|auth|hash|md5|wmsauthsign)$/i;
const TOKEN_IN_PATH = /(hdnea|hdntl|hdnts|token)=/i;

/**
 * Whether a link carries a short-lived token (signed URLs from Akamai, CloudFront, Wowza…).
 * Such a link plays now but stops working later, so it is a poor channel source.
 */
export function isTemporaryLink(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (TOKEN_IN_PATH.test(parsed.pathname)) return true;
    return [...parsed.searchParams.keys()].some((key) => TOKEN_PARAMS.test(key));
  } catch {
    return false;
  }
}
