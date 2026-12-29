import { useState, type FormEvent, type RefObject } from 'react';
import { IDLE_YEARS } from '../../shared/limits';
import { ApiError } from '../api/client';
import { useI18n } from '../i18n/context';
import styles from './DeleteAccount.module.css';
import { isWordTyped } from './isWordTyped';

interface DeleteAccountFormProps {
  cancelRef: RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onDelete: () => Promise<void>;
}

type State = 'asking' | 'deleting' | 'failed' | 'signed-out';

/** What deleting takes and what it leaves; the red button waits for the word. */
export function DeleteAccountForm({ cancelRef, onCancel, onDelete }: DeleteAccountFormProps) {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<State>('asking');
  const isReady =
    isWordTyped(typed, t.deleteWord) && state !== 'deleting' && state !== 'signed-out';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isReady) return;
    setState('deleting');
    try {
      await onDelete();
    } catch (error) {
      setState(error instanceof ApiError && error.status === 401 ? 'signed-out' : 'failed');
    }
  };

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
      <p className={styles.text}>{t.deleteAccountIntro}</p>
      <ul className={styles.list}>
        <li>{t.deleteAccountGoes}</li>
        <li>{t.deleteAccountStays}</li>
      </ul>
      <p className={styles.note}>{t.accountIdle(IDLE_YEARS)}</p>
      <label className={styles.field}>
        {t.deleteTypeWord(t.deleteWord)}
        <input
          className={styles.input}
          value={typed}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(event) => setTyped(event.target.value)}
        />
      </label>
      {(state === 'failed' || state === 'signed-out') && (
        <p className={styles.error} role="alert">
          {state === 'failed' ? t.deleteAccountFailed : t.deleteAccountSignedOut}
        </p>
      )}
      <div className={styles.choices}>
        <button ref={cancelRef} type="button" className={styles.cancel} onClick={onCancel}>
          {t.cancel}
        </button>
        <button type="submit" className={styles.delete} disabled={!isReady}>
          {t.deleteAccount}
        </button>
      </div>
    </form>
  );
}
