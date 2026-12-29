import { useId } from 'react';
import { SettingName } from './SettingName';
import styles from './Settings.module.css';

interface SettingChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
}

/** A setting of two or three choices, side by side, the chosen one marked. */
export function SettingChoice<T extends string>({
  label,
  value,
  options,
  onChange,
}: SettingChoiceProps<T>) {
  const id = useId();
  return (
    <div className={styles.row}>
      <SettingName id={id} label={label} />
      <div className={styles.choices} role="radiogroup" aria-labelledby={id}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={option.id === value}
            className={styles.choice}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
