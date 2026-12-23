import { useCallback } from 'react';
import { isFolded, withAllFolded, withFoldToggled } from '../channels/foldedSections';
import type { ChannelSection } from '../components/ChannelList';
import { storedStrings } from './storedValues';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEY = 'live-video:collapsed-sections';
const NONE: readonly string[] = [];

/** Which channel-list sections are folded away: the viewer's choice, remembered across visits. */
export function useCollapsedSections() {
  const [stored, setStored] = useLocalStorage<readonly string[]>(STORAGE_KEY, NONE, storedStrings);
  const isCollapsed = useCallback((section: ChannelSection) => isFolded(section, stored), [stored]);
  const toggle = useCallback(
    (section: ChannelSection) => setStored(withFoldToggled(section, stored)),
    [stored, setStored],
  );
  const setAll = useCallback(
    (sections: readonly ChannelSection[], fold: boolean) =>
      setStored(withAllFolded(sections, stored, fold)),
    [stored, setStored],
  );
  return { isCollapsed, toggle, setAll };
}
