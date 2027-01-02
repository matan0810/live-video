import { useEffect, useRef, useState } from 'react';
import type { Report } from '../../shared/reports';
import { ApiError, deleteReport, fetchSavedList, fetchReports, saveChannels } from '../api/client';
import { countChanges, draftsToChannels, toDraft, type DraftChannel } from './drafts';
import { keepUnsavedDrafts, readUnsavedDrafts } from './unsavedDrafts';

/** The Worker's answer when a newer list is saved already. */
const CONFLICT = 409;

export type SaveState = 'clean' | 'dirty' | 'saving' | 'saved';

/**
 * The admin's working copy of the channel list: loaded, edited, saved, or taken back to the
 * saved list, with the viewers' reports that load alongside it.
 */
export function useChannelDrafts(token: string, onSignOut: () => void) {
  const [drafts, setDrafts] = useState<DraftChannel[] | null>(null);
  /** The list as last loaded or saved, and when: what "cancel changes" goes back to. */
  const [saved, setSaved] = useState<{ drafts: DraftChannel[]; base: string | null } | null>(null);
  /** Null until they are known. */
  const [reports, setReports] = useState<Report[] | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('clean');
  const [error, setError] = useState<string | null>(null);
  /** The last save was refused: the list was saved from somewhere else since it was loaded. */
  const [hasConflict, setHasConflict] = useState(false);

  /** An expired or revoked session sends the admin back to the login form. */
  const handleFailure = (caught: unknown) => {
    if (caught instanceof ApiError && caught.status === 401) onSignOut();
    else setError(caught instanceof Error ? caught.message : 'שגיאה לא צפויה');
  };

  useEffect(() => {
    let isCancelled = false;
    const failWith = (message: string) => (caught: unknown) => {
      if (isCancelled) return;
      if (caught instanceof ApiError && caught.status === 401) onSignOut();
      else setError(message);
    };
    // Apart, so that the channels do not wait for the reports, which take longer.
    fetchReports(token)
      .then((loaded) => !isCancelled && setReports(loaded))
      .catch(failWith('הדיווחים לא נטענו. רעננו את הדף.'));
    fetchSavedList({ fresh: true })
      .then(({ channels, savedAt }) => {
        if (isCancelled) return;
        // Edits left when the session ended, or before a refresh, go on from where they were.
        const unsaved = readUnsavedDrafts();
        const loaded = channels.map(toDraft);
        setDrafts(unsaved?.drafts ?? loaded);
        setSaved(
          unsaved
            ? { drafts: unsaved.saved, base: unsaved.base }
            : { drafts: loaded, base: savedAt },
        );
        if (unsaved) setSaveState('dirty');
      })
      .catch(failWith('טעינת הנתונים נכשלה. רעננו את הדף.'));
    return () => {
      isCancelled = true;
    };
  }, [token, onSignOut]);

  const clearError = () => {
    setError(null);
    setHasConflict(false);
  };

  const handleHandled = (handled: readonly Report[]) => {
    // One after another: each answer is the list without that one.
    const run = async () => {
      for (const { id } of handled) setReports(await deleteReport(token, id));
    };
    run().catch(handleFailure);
  };

  const handleChange = (next: DraftChannel[]) => {
    setDrafts(next);
    setSaveState('dirty');
    clearError();
  };

  const isSaving = useRef(false);
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);
  const save = async (base: string | null | undefined) => {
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
    clearError();
    isSaving.current = true;
    try {
      const { savedAt } = await saveChannels(token, channels, base);
      setSaved({ drafts, base: savedAt });
      // Back at the site before the answer came: nothing here is left to forget the edits.
      if (!isMounted.current) keepUnsavedDrafts(null);
      // An edit made meanwhile is not in what was saved: it still waits.
      setSaveState((current) => (current === 'saving' ? 'saved' : current));
    } catch (caught) {
      setSaveState('dirty');
      if (caught instanceof ApiError && caught.status === CONFLICT) setHasConflict(true);
      else handleFailure(caught);
    } finally {
      isSaving.current = false;
    }
  };

  const handleDiscard = () => {
    if (!saved) return;
    setDrafts(saved.drafts);
    setSaveState('clean');
    clearError();
  };

  /** After a conflict: gives the edits up for the list that was saved meanwhile. */
  const loadNewer = async () => {
    try {
      const { channels, savedAt } = await fetchSavedList({ fresh: true });
      const loaded = channels.map(toDraft);
      setDrafts(loaded);
      setSaved({ drafts: loaded, base: savedAt });
      setSaveState('clean');
      clearError();
    } catch (caught) {
      handleFailure(caught);
    }
  };

  const changes = drafts && saved ? countChanges(saved.drafts, drafts) : 0;
  const isWaiting = changes > 0 && (saveState === 'dirty' || saveState === 'saving');
  useEffect(() => {
    if (!drafts || !saved) return;
    keepUnsavedDrafts(isWaiting ? { drafts, saved: saved.drafts, base: saved.base } : null);
  }, [drafts, saved, isWaiting]);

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
    saveState,
    error,
    changes,
    hasConflict,
    handleChange,
    handleHandled,
    handleSave: () => void save(saved?.base),
    handleSaveOver: () => void save(undefined),
    handleLoadNewer: () => void loadNewer(),
    handleDiscard,
  };
}
