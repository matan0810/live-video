import { DEFAULT_LIST_LAYOUT, LIST_LAYOUT_KEY, parseListLayout } from '../listLayout';
import { useLocalStorage } from './useLocalStorage';

/** The channel list's layout, remembered on this device. */
export function useListLayout() {
  return useLocalStorage(LIST_LAYOUT_KEY, DEFAULT_LIST_LAYOUT, parseListLayout);
}
