import { ADMIN_HASH } from './adminHash';

/** The about window's address, after the site's own. */
export const ABOUT_HASH = '#/about';

export const isAboutOpen = () => window.location.hash === ABOUT_HASH;

const isAdminHash = (hash: string) => hash === ADMIN_HASH || hash.startsWith(`${ADMIN_HASH}?`);

/** Whether the address is the admin area's (plus a query, from the bookmark). */
export const isAdminOpen = () => isAdminHash(window.location.hash);

/** For useSyncExternalStore: tells of every move within the page. */
export function onAddressChange(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

const tell = () => window.dispatchEvent(new PopStateEvent('popstate'));

/** On the way back: a second press meanwhile must not go back again, out of the site. */
let isLeaving = false;
onAddressChange(() => (isLeaving = false));

/** Opens a part of the site over what is open, without loading the page: what plays goes on. */
export function openOver(hash: string) {
  if (window.location.hash === hash) return;
  // Marked as opened from the site, so that closing it is going back.
  window.history.pushState({ isFromSite: true }, '', hash);
  tell();
}

/** Closes what `openOver`, or a link, opened: back to the site itself. */
export function closeOver() {
  if (window.location.hash === '' || isLeaving) return;
  const state: unknown = window.history.state;
  if (typeof state === 'object' && state !== null && 'isFromSite' in state) {
    isLeaving = true;
    window.history.back();
    return;
  }
  // Opened by a link: there may be nothing of the site to go back to.
  const { pathname, search } = window.location;
  window.history.replaceState(null, '', pathname + search);
  tell();
}

/**
 * Whether a move needs the page loaded again: to an address that is none of the site's, or with
 * new links from the bookmark to an admin area that is open already and has read its own.
 */
export function needsLoading(oldHash: string, newHash: string) {
  if (isAdminHash(newHash)) return isAdminHash(oldHash) && newHash !== ADMIN_HASH;
  return !['', ABOUT_HASH].includes(newHash);
}
