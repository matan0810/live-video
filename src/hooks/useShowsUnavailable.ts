import { storedBoolean } from './storedValues';
import { useLocalStorage } from './useLocalStorage';

/** Whether channels with no link are listed too, remembered on this device; off by default. */
export function useShowsUnavailable() {
  return useLocalStorage<boolean>('live-video:show-unavailable', false, storedBoolean);
}
