/** What was open last: the only saved things that a fresh start leaves behind. */
const LAST_OPEN = ['live-video:active-channel', 'live-video:multi-view'];

/**
 * Opens the start page anew. What was open last is forgotten, since it may be what broke, and
 * would open again; favourites, channels of one's own and settings stay.
 */
export function startOver() {
  try {
    for (const key of LAST_OPEN) localStorage.removeItem(key);
  } catch {
    // Without storage nothing was remembered.
  }
  window.location.assign(import.meta.env.BASE_URL);
}
