import { useI18n } from '../i18n/context';
import { useSources } from './context';
import styles from './Sources.module.css';

/** In place of a form, until it is known what was set. */
export function SourcesLoading() {
  const { t } = useI18n();
  const { hasFailed, reload } = useSources();
  if (!hasFailed) return <p role="status">{t.sourcesLoading}</p>;
  return (
    <div className={styles.form}>
      <p className={styles.error} role="alert">
        {t.sourcesLoadFailed}
      </p>
      <div className={styles.buttons}>
        <button type="button" className={styles.primary} onClick={reload}>
          {t.retryNow}
        </button>
      </div>
    </div>
  );
}
