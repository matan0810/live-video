import { useId } from 'react';
import { SettingName } from './SettingName';
import styles from './Settings.module.css';

interface SettingSwitchProps {
  label: string;
  hint: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

/** A setting that is on or off: a press anywhere on its row turns it. */
export function SettingSwitch({ label, hint, isOn, onChange }: SettingSwitchProps) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-labelledby={id}
      aria-describedby={`${id}-hint`}
      className={styles.row}
      onClick={() => onChange(!isOn)}
    >
      <SettingName id={id} label={label} hint={hint} />
      <span className={styles.switch} aria-hidden="true" />
    </button>
  );
}
