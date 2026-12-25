import { useRef, useState } from 'react';
import { Dialog } from '../components/Dialog';
import { useI18n } from '../i18n/context';
import { DeleteAccountForm } from './DeleteAccountForm';
import styles from './DeleteAccount.module.css';

interface DeleteAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Rejects when nothing was deleted. */
  onDelete: () => Promise<void>;
}

/**
 * Asks before deleting the account (DESIGN.md, section 6): what goes and what stays, Cancel
 * focused, and a word to type. Then says that it is gone.
 */
export function DeleteAccountDialog({ isOpen, onClose, onDelete }: DeleteAccountDialogProps) {
  const { t } = useI18n();
  const [isDone, setIsDone] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setIsDone(false);
    onClose();
  };
  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      title={isDone ? t.accountDeleted : t.deleteAccount}
      isNarrow
      focusRef={cancelRef}
    >
      {isDone ? (
        <p className={styles.text} role="status">
          {t.accountDeletedStays}
        </p>
      ) : (
        <DeleteAccountForm
          cancelRef={cancelRef}
          onCancel={close}
          onDelete={async () => {
            await onDelete();
            setIsDone(true);
          }}
        />
      )}
    </Dialog>
  );
}
