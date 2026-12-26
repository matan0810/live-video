import { useEffect, useRef, useState } from 'react';
import type { Report } from '../../shared/reports';
import { ApiError, fetchSavedList, fetchReports, saveChannels } from '../api/client';
import type { SaveState } from './ChannelEditor';
import { countChanges, draftsToChannels, toDraft, type DraftChannel } from './drafts';

/**
 * The admin's working copy of the channel list: loaded, edited, saved, or taken back to the
 * saved list, with the viewers' reports that load alongside it.
 */
export function useChannelDrafts(token: string, onSignOut: () => void) {
  const [drafts, setDrafts] = useState<DraftChannel[] | null>(null);
  /** The list as last loaded or saved: what "cancel changes" goes back to. */
  const [saved, setSaved] = useState<DraftChannel[] | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [saveState, setSaveState] = useState<SaveState>('clean');
  const [error, setError] = useState<string | null>(null);

  /** An expired or revoked session sends the admin back to the login form. */
  const handleFailure = (caught: unknown) => {
    if (caught instanceof ApiError && caught.status === 401) onSignOut();
    else setError(caught instanceof Error ? caught.message : 'שגיאה לא צפויה');
  };

  useEffect(() => {
    let isCancelled = false;
    Promise.all([fetchSavedList({ fresh: true }), fetchReports(token)])
      .then(([{ channels }, loadedReports]) => {
        if (isCancelled) return;
        const loaded = channels.map(toDraft);
        setDrafts(loaded);
        setSaved(loaded);
        setReports(loadedReports);
      })
      .catch((caught: unknown) => {
        if (isCancelled) return;
        if (caught instanceof ApiError && caught.status === 401) onSignOut();
        else setError('טעינת הנתונים נכשלה. רעננו את הדף.');
      });
    return () => {
      isCancelled = true;
    };
  }, [token, onSignOut]);

  const handleChange = (next: DraftChannel[]) => {
    setDrafts(next);
    setSaveState('dirty');
    setError(null);
  };

  const isSaving = useRef(false);
  const handleSave = async () => {
    // One at a time: two on their way together could arrive in the wrong order.
    if (!drafts || isSaving.current) return;
    let channels;
    try {
      channels = draftsToChannels(drafts);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'רשימת הערוצים לא תקינה');
      return;
    }
    setSaveState('saving');
    setError(null);
    isSaving.current = true;
    try {
      await saveChannels(token, channels);
      setSaved(drafts);
      // An edit made meanwhile is not in what was saved: it still waits.
      setSaveState((current) => (current === 'saving' ? 'saved' : current));
    } catch (caught) {
      setSaveState('dirty');
      handleFailure(caught);
    } finally {
      isSaving.current = false;
    }
  };

  const handleDiscard = () => {
    if (!saved) return;
    setDrafts(saved);
    setSaveState('clean');
    setError(null);
  };

  // Leaving with unsaved changes (a refresh, the back button) asks first.
  useEffect(() => {
    if (saveState !== 'dirty') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  return {
    drafts,
    reports,
    setReports,
    saveState,
    error,
    changes: drafts && saved ? countChanges(saved, drafts) : 0,
    handleChange,
    handleSave: () => void handleSave(),
    handleDiscard,
    handleFailure,
  };
}
