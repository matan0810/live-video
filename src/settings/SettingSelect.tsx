import { useId } from 'react';
import { CaretIcon } from '../components/icons';
import { SettingName } from './SettingName';
import styles from './Settings.module.css';

interface SettingSelectProps<T extends string> {
  label: string;
  hint?: string;
  value: T;
  options: readonly { id: T; label: string; lang?: string }[];
  onChange: (value: T) => void;
}

/** A setting of many choices: the device's own drop-down list. */
export function SettingSelect<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
}: SettingSelectProps<T>) {
  const id = useId();
  return (
    <div className={styles.row}>
      <SettingName id={id} label={label} hint={hint} />
      <span className={styles.selectBox}>
        <select
          className={styles.select}
          aria-labelledby={id}
          aria-describedby={hint && `${id}-hint`}
          value={value}
          onChange={(event) => {
            const chosen = options.find((option) => option.id === event.target.value);
            if (chosen) onChange(chosen.id);
          }}
        >
          {options.map((option) => (
            <option key={option.id} value={option.id} lang={option.lang}>
              {option.label}
            </option>
          ))}
        </select>
        <CaretIcon />
      </span>
    </div>
  );
}
