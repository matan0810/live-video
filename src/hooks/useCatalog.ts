import { useCallback, useEffect, useRef, useState } from 'react';
import { parseSavedList, type SavedList } from '../../shared/channels/savedList';
import { fetchPublishedList, fetchSavedList } from '../api/client';
import { refreshList } from '../channels/refreshList';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEY = 'live-video:channel-list';
/** Where versions up to 2.19 kept a list; cleared so it does not stay behind for good. */
const OLD_STORAGE_KEY = 'live-video:remote-channels';

function storedList(stored: unknown): SavedList | null {
  const list = parseSavedList(stored);
  return list && list.channels.length > 0 ? list : null;
}

/**
 * The channel list: at once the one from the last visit, kept in this browser, and then what
 * the Worker has now (see refreshList). `channels` is null until there is a list to show.
 */
export function useCatalog() {
  const [list, setList] = useLocalStorage<SavedList | null>(STORAGE_KEY, null, storedList);
  const latest = useRef(list);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    try {
      localStorage.removeItem(OLD_STORAGE_KEY);
    } catch {
      // No storage, nothing to clear.
    }
    const sources = { saved: fetchSavedList, published: fetchPublishedList };
    void refreshList(latest.current, sources, (next) => {
      if (isCancelled) return;
      latest.current = next;
      setList(next);
    }).then((hasList) => {
      if (!isCancelled) setHasFailed(!hasList);
    });
    return () => {
      isCancelled = true;
    };
  }, [attempt, setList]);

  const retry = useCallback(() => {
    setHasFailed(false);
    setAttempt((count) => count + 1);
  }, []);

  return { channels: list?.channels ?? null, hasFailed, retry };
}
