import { logText } from './logText';
import { useAdminLog } from './useAdminLog';
import styles from './Admin.module.css';

const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeStyle: 'short' });

/** What was done in the admin area, newest first. */
export function LogPanel({ token }: { token: string }) {
  const { log, hasFailed } = useAdminLog(token);
  if (hasFailed) return <p className={styles.error}>היומן לא נטען. חזרו לכאן שוב.</p>;
  if (!log) return <p className={styles.muted}>טוען…</p>;
  if (log.length === 0) return <p className={styles.muted}>עוד לא נרשמו פעולות.</p>;
  return (
    <ul className={`${styles.card} ${styles.log}`}>
      {log.map((entry, index) => (
        <li key={index}>
          <span>{logText(entry)}</span>
          <time className={styles.muted} dateTime={new Date(entry.at).toISOString()}>
            {dateFormat.format(entry.at)}
          </time>
        </li>
      ))}
    </ul>
  );
}
