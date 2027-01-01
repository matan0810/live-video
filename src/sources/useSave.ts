import { useState } from 'react';
import { ApiError } from '../api/client';
import { useI18n } from '../i18n/context';
import type { Strings } from '../i18n/strings';

function describeFailure(error: unknown, t: Strings) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 401) return t.sourcesSignedOut;
  return status === 429 ? t.sourcesTooMany : t.sourcesSaveFailed;
}

/** Saving from one of the windows: that it is under way, and why it did not work. */
export function useSave() {
  const { t } = useI18n();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (action: () => Promise<void>, onSaved: () => void) => {
    setIsSaving(true);
    setError(null);
    try {
      await action();
      onSaved();
    } catch (caught) {
      setError(describeFailure(caught, t));
    } finally {
      setIsSaving(false);
    }
  };
  return { isSaving, error, setError, save };
}
