import { PlayIcon } from '@videojs/react/icons';
import { useEffect, useRef, type ReactNode } from 'react';
import styles from './StartOverlay.module.css';

interface StartOverlayProps {
  /** What pressing it plays, for a screen reader. */
  label: string;
  onStart: () => void;
  /** For a remote control (TV mode): ready for OK. */
  startsFocused: boolean;
  /** What waits: the channel's logo and name. */
  children?: ReactNode;
}

/** When the site opens: what was watched last waits, and only a press plays it. */
export function StartOverlay({ label, onStart, startsFocused, children }: StartOverlayProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (startsFocused) buttonRef.current?.focus({ preventScroll: true });
  }, [startsFocused]);
  return (
    <div className={styles.overlay} data-surface="dark">
      {children && <div className={styles.what}>{children}</div>}
      <button
        ref={buttonRef}
        type="button"
        className={styles.play}
        aria-label={label}
        onClick={onStart}
      >
        <PlayIcon />
      </button>
    </div>
  );
}
