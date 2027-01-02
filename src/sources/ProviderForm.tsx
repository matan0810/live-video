import { useId, useState, type FormEvent } from 'react';
import { SOURCE_LIMITS } from '../../shared/limits';
import { parseProviderToken, parseProviderUrl } from '../../shared/userSources';
import { useI18n } from '../i18n/context';
import { useSources } from './context';
import styles from './Sources.module.css';
import { useSave } from './useSave';

/** A press asked for the fields, so they are ready to type in. */
const focusOnce = (input: HTMLInputElement | null) => input?.focus();

interface ProviderFormProps {
  onSaved: () => void;
  /** Given when there is a server already, to go back to. */
  onCancel?: () => void;
}

/** The address of a server of one's own and the key it asks for. */
export function ProviderForm({ onSaved, onCancel }: ProviderFormProps) {
  const { t } = useI18n();
  const { saved, saveProvider } = useSources();
  const [address, setAddress] = useState(saved?.providerUrl ?? '');
  /** What is typed now: the key that is kept is never shown. */
  const [typedKey, setTypedKey] = useState('');
  const { isSaving, error, setError, save } = useSave();
  const errorId = useId();

  const url = parseProviderUrl(address);
  // A key is for the server it was given for, and never sent to another.
  const keptKey =
    url && saved?.providerUrl && new URL(url).origin === new URL(saved.providerUrl).origin
      ? saved.providerToken
      : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const token = typedKey.trim() ? parseProviderToken(typedKey) : keptKey;
    if (!url || !token) {
      setError(url ? t.providerKeyInvalid : t.providerAddressInvalid);
      return;
    }
    void save(
      () => saveProvider({ url, token }),
      () => {
        setTypedKey('');
        onSaved();
      },
    );
  };
  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label className={styles.field}>
        <span className={styles.label}>{t.providerAddress}</span>
        <input
          ref={onCancel ? focusOnce : undefined}
          className={styles.input}
          type="url"
          dir="ltr"
          inputMode="url"
          autoComplete="off"
          placeholder="https://"
          maxLength={SOURCE_LIMITS.url}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          aria-describedby={error ? errorId : undefined}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>{t.providerKey}</span>
        <input
          className={styles.input}
          type="password"
          dir={typedKey ? 'ltr' : undefined}
          autoComplete="off"
          placeholder={keptKey ? t.providerKeyKept : undefined}
          maxLength={SOURCE_LIMITS.token}
          value={typedKey}
          onChange={(event) => setTypedKey(event.target.value)}
          aria-describedby={error ? errorId : undefined}
        />
      </label>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="submit" className={styles.primary} disabled={isSaving}>
          {isSaving ? t.saving : onCancel ? t.save : t.providerConnect}
        </button>
        {onCancel && (
          <button type="button" className={styles.secondary} disabled={isSaving} onClick={onCancel}>
            {t.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
