import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

/** The about window's address, after the site's own. */
export const ABOUT_HASH = '#/about';

const isAbout = () => window.location.hash === ABOUT_HASH;

function listen(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

/**
 * Whether the about window is open, which is what the address says: a link opens it, and Back
 * closes it. The page is never loaded again for it, so what plays goes on.
 */
export function useAboutAddress() {
  const isOpen = useSyncExternalStore(listen, isAbout);
  /** On the way back: a second press meanwhile must not go back again, out of the site. */
  const isLeaving = useRef(false);
  useEffect(() => {
    isLeaving.current = false;
  }, [isOpen]);

  const open = useCallback(() => {
    if (isAbout()) return;
    // Marked as opened from the site, so that closing it is going back.
    window.history.pushState({ isFromSite: true }, '', ABOUT_HASH);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  const close = useCallback(() => {
    if (!isAbout() || isLeaving.current) return;
    const state: unknown = window.history.state;
    if (typeof state === 'object' && state !== null && 'isFromSite' in state) {
      isLeaving.current = true;
      window.history.back();
      return;
    }
    // Opened by a link: there may be nothing of the site to go back to.
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', pathname + search);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  return { isOpen, open, close };
}
