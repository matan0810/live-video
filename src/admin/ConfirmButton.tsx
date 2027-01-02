import { useSecondPress } from '../hooks/useSecondPress';
import styles from './Admin.module.css';

interface ConfirmButtonProps {
  label: string;
  /** Shown after the first press, for five seconds: what a second press will do. */
  confirmLabel: string;
  /** Red from the start, for deleting; otherwise it turns red only when it asks. */
  isDanger?: boolean;
  onConfirm: () => void;
}

/** Does something that cannot be taken back only on a second press: one stray tap loses nothing. */
export function ConfirmButton({
  label,
  confirmLabel,
  isDanger = false,
  onConfirm,
}: ConfirmButtonProps) {
  const { isConfirming, press } = useSecondPress(onConfirm);
  return (
    <button
      type="button"
      className={isDanger || isConfirming ? styles.dangerPlain : styles.secondary}
      onClick={press}
    >
      {isConfirming ? confirmLabel : label}
    </button>
  );
}
