import { useId, useState, type FormEvent } from 'react';
import { SOURCE_LIMITS } from '../../shared/limits';
import { parseProviderToken, parseProviderUrl } from '../../shared/userSources';
import { useI18n } from '../i18n/context';
import { useSources } from './context';
import { ProviderStatus } from './ProviderStatus';
import styles from './Sources.module.css';
import { useSave } from './useSave';

/** The address of a server of one's own and the key it asks for. */
export function ProviderForm() {
  const { t } = useI18n();
  const { saved, saveProvider, provider } = useSources();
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
        setAddress(url);
        setTypedKey('');
      },
    );
  };
  const remove = () =>
    save(
      () => saveProvider(null),
      () => {
        setAddress('');
        setTypedKey('');
      },
    );

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.intro}>{t.providerHint}</p>
      <label className={styles.field}>
        <span className={styles.label}>{t.providerAddress}</span>
        <input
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
          {isSaving ? t.saving : t.save}
        </button>
        {saved?.providerUrl && (
          <>
            <button
              type="button"
              className={styles.secondary}
              disabled={isSaving || provider.status === 'loading'}
              onClick={provider.refresh}
            >
              {t.providerRefresh}
            </button>
            <button
              type="button"
              className={styles.secondary}
              disabled={isSaving}
              onClick={() => void remove()}
            >
              {t.remove}
            </button>
          </>
        )}
      </div>
      <ProviderStatus provider={provider} />
    </form>
  );
}
