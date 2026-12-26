import type { AdminLogEntry } from '../../shared/adminLog';
import { logText } from './logText';
import { useAdminLog } from './useAdminLog';
import styles from './Admin.module.css';

const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeStyle: 'short' });

function LogLines({ log }: { log: readonly AdminLogEntry[] }) {
  if (log.length === 0) return <p className={styles.muted}>עוד לא נרשמו פעולות.</p>;
  return (
    <ul className={styles.log}>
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

/** What was done in the admin area, newest first. Asked for only when opened. */
export function LogPanel({ token }: { token: string }) {
  const { log, hasFailed, load } = useAdminLog(token);

  return (
    <section className={styles.section}>
      <h2 className={styles.subheading}>יומן פעולות</h2>
      <details
        className={styles.howTo}
        onToggle={(event) => {
          if (event.currentTarget.open) load();
        }}
      >
        <summary>מה נעשה באזור הניהול</summary>
        {hasFailed && <p className={styles.error}>היומן לא נטען. סגרו ופתחו שוב.</p>}
        {!hasFailed && log === null && <p className={styles.muted}>טוען…</p>}
        {!hasFailed && log && <LogLines log={log} />}
      </details>
    </section>
  );
}
