import { useId, useState, type FormEvent } from 'react';
import { readAddEntry, type AddEntry } from './addEntry';
import styles from './Admin.module.css';
import layout from './AddScreen.module.css';

/** One field for all there is to start from; what it is, the site tells by itself. */
export function AddForm({ onEntry }: { onEntry: (entry: AddEntry) => void }) {
  const hintId = useId();
  const [text, setText] = useState('');
  const [isInsecure, setIsInsecure] = useState(false);
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const entry = readAddEntry(text);
    if (!entry) return;
    setIsInsecure(entry.kind === 'insecure');
    if (entry.kind === 'insecure') return;
    if (entry.kind === 'stream') setText('');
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
        aria-invalid={isInsecure}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setIsInsecure(false);
        }}
      />
      {isInsecure && (
        <p className={styles.error} role="alert">
          הכתובת צריכה להתחיל ב-https://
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
