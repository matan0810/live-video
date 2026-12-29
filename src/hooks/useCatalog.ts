import { useCallback, useEffect, useRef, useState } from 'react';
import { parseSavedList, type SavedList } from '../../shared/channels/savedList';
import { fetchPublishedList, fetchSavedList } from '../api/client';
import { refreshList } from '../channels/refreshList';
import { useIsAdminOpen } from './useAddress';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEY = 'live-video:channel-list';

function storedList(stored: unknown): SavedList | null {
  const list = parseSavedList(stored);
  return list && list.channels.length > 0 ? list : null;
}

/**
 * The channel list: at once the one from the last visit, kept in this browser, and then what
 * the Worker has now (see refreshList), and again on the way back from the admin area, where it
 * may have been changed. `channels` is null until there is a list to show.
 */
export function useCatalog() {
  const [list, setList] = useLocalStorage<SavedList | null>(STORAGE_KEY, null, storedList);
  const latest = useRef(list);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isAdminOpen = useIsAdminOpen();
  const isFirst = useRef(true);

  useEffect(() => {
    if (isAdminOpen) return;
    let isCancelled = false;
    // Only the first may take the browser's one-minute copy.
    const fresh = !isFirst.current;
    isFirst.current = false;
    const sources = { saved: () => fetchSavedList({ fresh }), published: fetchPublishedList };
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
  }, [attempt, isAdminOpen, setList]);

  const retry = useCallback(() => {
    setHasFailed(false);
    setAttempt((count) => count + 1);
  }, []);

  return { channels: list?.channels ?? null, hasFailed, retry };
}
