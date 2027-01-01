import { useId, useState, type FormEvent } from 'react';
import { SOURCE_LIMITS } from '../../shared/limits';
import { linksFor, parseSourceUrl } from '../../shared/userSources';
import { useI18n } from '../i18n/context';
import { useSources } from './context';
import styles from './Sources.module.css';
import { useSave } from './useSave';

/** A link of one's own for a channel: put in, changed or taken off. */
export function OwnLinkForm({ channelId, onDone }: { channelId: string; onDone: () => void }) {
  const { t } = useI18n();
  const { own, saveLink } = useSources();
  const current = linksFor(own, channelId)[0] ?? '';
  const [link, setLink] = useState(current);
  const { isSaving, error, setError, save } = useSave();
  const errorId = useId();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const url = parseSourceUrl(link);
    if (!url) {
      setError(t.ownLinkInvalid);
      return;
    }
    void save(() => saveLink(channelId, url), onDone);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.intro}>{t.ownLinkIntro}</p>
      <label className={styles.field}>
        <span className={styles.label}>{t.ownLinkAddress}</span>
        <input
          className={styles.input}
          type="url"
          dir="ltr"
          inputMode="url"
          autoComplete="off"
          placeholder="https://"
          maxLength={SOURCE_LIMITS.url}
          value={link}
          onChange={(event) => setLink(event.target.value)}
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
        {current && (
          <button
            type="button"
            className={styles.secondary}
            disabled={isSaving}
            onClick={() => void save(() => saveLink(channelId, null), onDone)}
          >
            {t.remove}
          </button>
        )}
      </div>
      <p className={styles.note}>{t.savedInAccount}</p>
    </form>
  );
}
