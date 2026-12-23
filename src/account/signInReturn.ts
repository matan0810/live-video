import { ADMIN_HASH } from '../adminHash';
import { readSignInReturn } from './account';

/** Survives the way to Google and back, in this tab only. */
const PLACE_KEY = 'live-video:sign-in-from';

/** Before leaving for Google: where to come back to (the admin area keeps its links). */
export function rememberPlace() {
  try {
    sessionStorage.setItem(PLACE_KEY, window.location.hash);
  } catch {
    // Without storage, signing in simply returns to the site itself.
  }
}

function takePlace() {
  try {
    const place = sessionStorage.getItem(PLACE_KEY) ?? '';
    sessionStorage.removeItem(PLACE_KEY);
    return place.startsWith(ADMIN_HASH) ? place : '';
  } catch {
    return '';
  }
}

/**
 * On loading: what came back from Google, if anything. Takes it off the address, so neither
 * a reload nor a shared link carries it, and puts back where the viewer was.
 */
export function takeSignInReturn() {
  const returned = readSignInReturn(window.location.hash);
  if (returned) {
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', pathname + search + takePlace());
  }
  return returned;
}
