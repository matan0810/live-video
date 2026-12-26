import { ConfirmButton } from './ConfirmButton';
import { MessageForm } from './MessageForm';
import { useMessage } from './useMessage';
import styles from './Admin.module.css';

const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeStyle: 'short' });

/** One line to every viewer, at the top of the site: the one that is up, or a form for one. */
export function MessagePanel({ token }: { token: string }) {
  const { message, error, isBusy, show, remove } = useMessage(token);
  return (
    <section className={styles.section}>
      <h2 className={styles.subheading}>הודעה לכל המבקרים</h2>
      {message === undefined && !error && <p className={styles.muted}>טוען…</p>}
      {message && (
        <div className={styles.card}>
          <p className={styles.note} dir="auto">
            {message.he}
          </p>
          {message.en && (
            <p className={styles.note} lang="en" dir="auto">
              {message.en}
            </p>
          )}
          <p className={styles.muted}>מוצגת באתר עד {dateFormat.format(message.until)}</p>
          <div className={styles.actions}>
            <ConfirmButton label="הסרת ההודעה" confirmLabel="להסיר? לחצו שוב" onConfirm={remove} />
          </div>
        </div>
      )}
      {message === null && <MessageForm isBusy={isBusy} onShow={show} />}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
