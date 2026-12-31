import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { useI18n } from '../i18n/context';
import styles from './Dialog.module.css';
import { IconButton } from './IconButton';
import { BackIcon, CloseIcon } from './icons';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** For a window opened from the settings: an arrow back to them, which Escape follows too. */
  onBack?: () => void;
  title: ReactNode;
  /** For a few lines and a button or two, rather than a page of settings. */
  isNarrow?: boolean;
  /** What is focused when it opens; the window itself when left out. */
  focusRef?: RefObject<HTMLElement | null>;
  /** Mounted only while open, so it starts afresh each time. */
  children: ReactNode;
}

/** The site's window over the page: a title, an X and a body. Escape and the shade close it. */
export function Dialog({
  isOpen,
  onClose,
  onBack,
  title,
  isNarrow = false,
  focusRef,
  children,
}: DialogProps) {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      // Not on the first control, which would open with a focus ring nobody asked for.
      (focusRef?.current ?? dialog).focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, focusRef]);

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className={styles.dialog}
      data-narrow={isNarrow}
      aria-labelledby={titleId}
      onClose={(event) => {
        // Escape or the phone's Back closed it: one step back, where there is one. Told of any
        // other closing, or late, it may already be open again.
        if (isOpen && !event.currentTarget.open) (onBack ?? onClose)();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {isOpen && (
        <div className={styles.body}>
          <div className={styles.top}>
            <div className={styles.heading}>
              {onBack && (
                <IconButton label={t.backToSettings} variant="ghost" onClick={onBack}>
                  <span className={styles.backArrow}>
                    <BackIcon />
                  </span>
                </IconButton>
              )}
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
            </div>
            <IconButton label={t.close} variant="ghost" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
