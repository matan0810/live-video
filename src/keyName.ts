/** Names used for a television remote's keys, whatever its browser calls them. */
const REMOTE_KEYS: Record<string, string> = {
  GoBack: 'Back',
  BrowserBack: 'Back',
  XF86Back: 'Back',
  ChannelUp: 'ChannelUp',
  ChannelDown: 'ChannelDown',
  XF86RaiseChannel: 'ChannelUp',
  XF86LowerChannel: 'ChannelDown',
};

/** Televisions that name no key at all still send its number: Samsung's, then LG's. */
const REMOTE_KEY_CODES: Record<number, string> = {
  10009: 'Back',
  461: 'Back',
  427: 'ChannelUp',
  428: 'ChannelDown',
};

/**
 * Which key was pressed: the physical key (`code`, the same on every keyboard layout), or a
 * remote's key by its usual name. Remotes often send no `code`, only `key` or a number.
 */
export function keyName({ code, key, keyCode }: { code: string; key: string; keyCode: number }) {
  const remote = REMOTE_KEYS[key] ?? REMOTE_KEY_CODES[keyCode];
  if (remote) return remote;
  if (code) return code;
  return /^\d$/.test(key) ? `Digit${key}` : key;
}
