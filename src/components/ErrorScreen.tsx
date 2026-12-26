import { useI18n } from '../i18n/context';
import { startOver } from '../startOver';
import styles from './ErrorScreen.module.css';

/** Instead of a page that could not be drawn. */
export function ErrorScreen() {
  const { t } = useI18n();
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.errorTitle}</h1>
      <p className={styles.text}>{t.errorText}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.reload} onClick={() => window.location.reload()}>
          {t.errorReload}
        </button>
        <button type="button" className={styles.start} onClick={startOver}>
          {t.errorStart}
        </button>
      </div>
    </main>
  );
}
