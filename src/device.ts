/** iPhone and iPad (an iPad says it is a Mac, but a Mac has no touch screen). */
export const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const HEVC = 'video/mp4; codecs="hvc1.1.6.L120.90"';
let hevcSupport: boolean | undefined;

/** Whether this browser plays HEVC video (Safari, and Chrome or Edge with hardware for it). */
export function canPlayHevc() {
  hevcSupport ??=
    (typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported(HEVC)) ||
    document.createElement('video').canPlayType(HEVC) !== '';
  return hevcSupport;
}

const TV_BROWSERS =
  /SMART-?TV|Smart TV|Web0S|NetCast|HbbTV|VIDAA|GoogleTV|Google TV|Android TV|BRAVIA|CrKey/i;
/** Fire TV devices are named AFT and a few letters (AFTMM, AFTKA). */
const FIRE_TV = /\bAFT[A-Z0-9]+\b/;

/** Whether the browser is a television's own, by the names televisions give themselves. */
export const isTvBrowser = (userAgent: string) =>
  TV_BROWSERS.test(userAgent) || FIRE_TV.test(userAgent);

/** Read when needed rather than kept, so that a test can say what the device is. */
export const isAndroid = () => /Android/.test(navigator.userAgent);
