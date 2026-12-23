import { useI18n } from '../i18n/context';
import styles from './ListStatus.module.css';

interface ListStatusProps {
  hasFailed: boolean;
  onRetry: () => void;
}

/** In place of the site on a first visit, while the channel list loads or if it does not. */
export function ListStatus({ hasFailed, onRetry }: ListStatusProps) {
  const { t } = useI18n();
  if (!hasFailed) {
    return (
      <main className={styles.page}>
        <p className={styles.loading} role="status">
          {t.listLoading}
        </p>
      </main>
    );
  }
  return (
    <main className={styles.page} role="alert">
      <strong className={styles.title}>{t.listFailed}</strong>
      <span className={styles.hint}>{t.listFailedHint}</span>
      <button type="button" className={styles.retry} onClick={onRetry} autoFocus>
        {t.retryNow}
      </button>
    </main>
  );
}
