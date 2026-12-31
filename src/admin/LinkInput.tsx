import { useId, useState } from 'react';
import { isHttpsUrl } from '../../shared/channels/url';
import styles from './Admin.module.css';

interface LinkInputProps {
  label: string;
  submitLabel: string;
  /** Focused as it appears, when a press asked for it. */
  isFocused?: boolean;
  onSubmit: (url: string) => void;
  onCancel?: () => void;
}

/**
 * A field for one stream link. A whole link counts as soon as the field is left, so that
 * pasting one and pressing "save" at once does not lose it.
 */
export function LinkInput({
  label,
  submitLabel,
  isFocused = false,
  onSubmit,
  onCancel,
}: LinkInputProps) {
  const errorId = useId();
  const [text, setText] = useState('');
  const [hasError, setHasError] = useState(false);
  const url = text.trim();
  const submit = () => {
    if (!isHttpsUrl(url)) {
      setHasError(true);
      return;
    }
    setText('');
    onSubmit(url);
  };
  return (
    <form
      className={styles.field}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className={styles.searchForm}>
        <input
          ref={isFocused ? (input) => input?.focus() : undefined}
          className={styles.input}
          type="url"
          inputMode="url"
          dir="ltr"
          autoComplete="off"
          placeholder="https://"
          aria-label={label}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setHasError(false);
          }}
          onBlur={() => {
            if (isHttpsUrl(url)) submit();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onCancel?.();
          }}
        />
        <button type="submit" className={styles.primary}>
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            className={styles.secondary}
            // Pressed, it must not first take the focus from the field, which would accept the link.
            onMouseDown={(event) => event.preventDefault()}
            onClick={onCancel}
          >
            ביטול
          </button>
        )}
      </div>
      {hasError && (
        <p id={errorId} className={styles.error} role="alert">
          הקישור צריך להתחיל ב-https://
        </p>
      )}
    </form>
  );
}
