/**
 * Whether a source is an HLS playlist (played by hls.js) rather than a plain audio stream
 * (an Icecast MP3 or AAC stream, played by the browser itself). Decided by the address:
 * HLS playlists end in `.m3u8`.
 */
export function isHlsSource(source: string): boolean {
  if (!URL.canParse(source)) return false;
  return new URL(source).pathname.toLowerCase().endsWith('.m3u8');
}
