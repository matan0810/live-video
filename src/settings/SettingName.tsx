import styles from './Settings.module.css';

interface SettingNameProps {
  id: string;
  label: string;
  hint?: string;
}

/** At the start of a setting's row: what it is, and a few words on what it does. */
export function SettingName({ id, label, hint }: SettingNameProps) {
  return (
    <span className={styles.name}>
      <span id={id}>{label}</span>
      {hint && (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      )}
    </span>
  );
}
