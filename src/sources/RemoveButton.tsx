import { TrashIcon } from '../components/icons';
import { useSecondPress } from '../hooks/useSecondPress';
import { useI18n } from '../i18n/context';
import styles from './Sources.module.css';

interface RemoveButtonProps {
  isDisabled: boolean;
  onRemove: () => void;
}

/** A bin, which asks in a word before it does it. */
export function RemoveButton({ isDisabled, onRemove }: RemoveButtonProps) {
  const { t } = useI18n();
  const { isConfirming, press } = useSecondPress(onRemove);
  return (
    <button
      type="button"
      className={styles.remove}
      data-asking={isConfirming}
      aria-label={isConfirming ? undefined : t.remove}
      title={t.remove}
      disabled={isDisabled}
      onClick={press}
    >
      <TrashIcon />
      {isConfirming && t.removeSure}
    </button>
  );
}
