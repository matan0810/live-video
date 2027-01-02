import { useId, useState, type FormEvent } from 'react';
import { readAddEntry, type AddEntry } from './addEntry';
import styles from './Admin.module.css';
import layout from './AddScreen.module.css';

const ERRORS = {
  insecure: 'הכתובת צריכה להתחיל ב-https://',
  broken: 'הטקסט של הערוצים לא תקין, ולכן לא נוסף דבר.',
};

/** One field for all there is to start from; what it is, the site tells by itself. */
export function AddForm({ onEntry }: { onEntry: (entry: AddEntry) => void }) {
  const hintId = useId();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const entry = readAddEntry(text);
    if (!entry) return;
    if (entry.kind === 'insecure' || entry.kind === 'broken') {
      setError(ERRORS[entry.kind]);
      return;
    }
    if (entry.kind === 'stream' || entry.kind === 'channels') setText('');
    onEntry(entry);
  };
  return (
    <form className={styles.section} noValidate onSubmit={handleSubmit}>
      <p id={hintId} className={styles.muted}>
        קישור לשידור, כתובת של אתר, או שם של ערוץ באנגלית. הזיהוי אוטומטי.
      </p>
      <input
        className={`${styles.input} ${layout.entry}`}
        dir={text ? 'auto' : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="go"
        placeholder="הדביקו או כתבו כאן"
        aria-label="קישור, אתר או שם"
        aria-describedby={hintId}
        aria-invalid={Boolean(error)}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError('');
        }}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className={`${styles.primary} ${layout.submit}`}
        disabled={!text.trim()}
      >
        המשך
      </button>
    </form>
  );
}
