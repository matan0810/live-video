import type { PastedResult } from './pastedChannels';
import styles from './Admin.module.css';

/** What came of pasting whole channels, until something else is entered. */
export function PastedNote({ added, skipped }: PastedResult) {
  return (
    <div className={styles.card} role="status">
      {added.length > 0 && (
        <>
          <strong>
            {added.length === 1 ? 'נוסף ערוץ אחד' : `נוספו ${added.length} ערוצים`}, עוד לא נשמר
          </strong>
          <p className={styles.note}>{added.map(({ name }) => name).join(', ')}</p>
          <p className={styles.muted}>אפשר לעבור עליהם ב״ערוצים״, ואז ללחוץ על השמירה למטה.</p>
        </>
      )}
      {skipped.length > 0 && (
        <p className={styles.note}>כבר ברשימה, ולכן לא נוספו: {skipped.join(', ')}</p>
      )}
    </div>
  );
}
