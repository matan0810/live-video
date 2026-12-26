import type Hls from 'hls.js';
import { isRecord } from '../../shared/isRecord';

/**
 * The address to ask for after a script did not load, from the browser's own error message.
 * Many browsers remember that a script failed and never fetch that address again, so the
 * same file is asked for with something added. Null when the message names no script here.
 */
export function freshAddress(error: unknown, origin: string, attempt: number): string | null {
  const found =
    error instanceof Error ? /https?:\/\/\S+?\.js(?=\?|\s|$)/.exec(error.message) : null;
  if (!found || new URL(found[0]).origin !== origin) return null;
  return `${found[0]}?again=${attempt}`;
}

function isHlsModule(module: unknown): module is { default: typeof Hls } {
  return (
    isRecord(module) && typeof module.default === 'function' && 'isSupported' in module.default
  );
}

let loading: Promise<typeof Hls> | null = null;
/** What the last failure said, naming the file to ask for. */
let failure: unknown = null;
let failures = 0;

async function load(): Promise<typeof Hls> {
  const address = freshAddress(failure, window.location.origin, failures);
  if (!address) return (await import('hls.js')).default;
  const module: unknown = await import(/* @vite-ignore */ address);
  if (!isHlsModule(module)) throw new Error('Not the player library');
  return module.default;
}

/**
 * hls.js is most of the site's weight: it loads after the page shows, and only once. When the
 * network drops on the way, the next call asks for it again.
 */
export function loadHls(): Promise<typeof Hls> {
  loading ??= load().catch((error: unknown) => {
    loading = null;
    failure = error;
    failures += 1;
    throw error;
  });
  return loading;
}
