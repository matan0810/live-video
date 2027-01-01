import type Hls from 'hls.js';
import { UNSUPPORTED_FORMAT } from './codecSupport';
import { isRefusal } from './recovery';
import { WATCHED_MAX_SECONDS } from './watchedPart';

interface HlsEvents {
  /** A piece of the stream arrived. */
  onProgress: () => void;
  /** The picture's decoder was started over, once. */
  onRecovered: () => void;
  /** `isRefused`: the server answered, and refused. */
  onNetworkLost: (hls: Hls, detail: string, isRefused: boolean) => void;
  /** The source cannot be played on. */
  onFailed: (detail: string) => void;
}

/** Plays an HLS address on the element with hls.js, and sorts its fatal errors by what helps. */
export function startHls(
  HlsClass: typeof Hls,
  video: HTMLVideoElement,
  url: string,
  events: HlsEvents,
): Hls {
  // Never fetch more pixels than the player shows: a small player on a phone
  // otherwise downloads full HD it cannot display. Beyond double density the
  // difference is not visible, so very dense phone screens count as double.
  const hls = new HlsClass({
    capLevelToPlayerSize: true,
    maxDevicePixelRatio: 2,
    backBufferLength: WATCHED_MAX_SECONDS,
  });
  let hasTriedMediaRecovery = false;
  hls.on(HlsClass.Events.FRAG_LOADED, () => {
    events.onProgress();
  });
  hls.on(HlsClass.Events.ERROR, (_event, data) => {
    if (!data.fatal) return;
    // A format the browser cannot decode (HEVC in most desktop browsers) comes as a
    // media error, but no recovery helps: move on, and say why.
    if (data.details === HlsClass.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR) {
      events.onFailed(UNSUPPORTED_FORMAT);
      return;
    }
    if (data.type === HlsClass.ErrorTypes.MEDIA_ERROR && !hasTriedMediaRecovery) {
      hasTriedMediaRecovery = true;
      hls.recoverMediaError();
      events.onRecovered();
      return;
    }
    const code = data.response?.code;
    const detail = code ? `${data.details} (HTTP ${code})` : data.details;
    if (data.type === HlsClass.ErrorTypes.NETWORK_ERROR) {
      events.onNetworkLost(hls, detail, isRefusal(code));
    } else events.onFailed(detail);
  });
  hls.loadSource(url);
  hls.attachMedia(video);
  return hls;
}
