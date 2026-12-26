import { changesText } from './changesText';
import { ConfirmButton } from './ConfirmButton';
import styles from './ChannelEditor.module.css';

interface ConflictBarProps {
  changes: number;
  /** Why the choice made here did not work. */
  error: string | null;
  onLoadNewer: () => void;
  onSaveOver: () => void;
}

/**
 * In place of the save bar when the list was saved from another device or tab since it was
 * opened here: the edits wait until the admin picks a list. Either choice drops something, so
 * each asks for a second press.
 */
export function ConflictBar({ changes, error, onLoadNewer, onSaveOver }: ConflictBarProps) {
  return (
    <div className={styles.saveBar}>
      <p className={styles.saveError} role="alert">
        הרשימה נשמרה בינתיים ממכשיר או מלשונית אחרים. השינויים שלכם עדיין כאן, אבל לא נשמרו.
      </p>
      {error && (
        <p className={styles.saveError} role="alert">
          {error}
        </p>
      )}
      <div className={styles.saveRow}>
        <ConfirmButton
          label="טעינת הרשימה החדשה"
          confirmLabel={`לוותר על ${changesText(changes)}? לחצו שוב`}
          onConfirm={onLoadNewer}
        />
        <ConfirmButton
          label="שמירת שלי במקומה"
          confirmLabel="לדרוס את הרשימה החדשה? לחצו שוב"
          onConfirm={onSaveOver}
        />
      </div>
    </div>
  );
}
