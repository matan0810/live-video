/** What earlier versions kept in the browser and nothing reads any more. */
const OLD_KEYS = ['live-video:remote-channels', 'live-video:admin-token'];

export function clearOldStorage() {
  try {
    for (const key of OLD_KEYS) localStorage.removeItem(key);
  } catch {
    // No storage, nothing to clear.
  }
}
