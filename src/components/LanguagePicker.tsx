import { useId } from 'react';
import { useI18n } from '../i18n/context';
import { isLanguage, LANGUAGE_LABELS, LANGUAGES } from '../i18n/strings';
import { CaretIcon } from './icons';
import styles from './LanguagePicker.module.css';

/**
 * The interface language: the device's own drop-down list, which holds any number of
 * languages in one line. Each is written in its own language, so its speakers can find it.
 */
export function LanguagePicker() {
  const { t, language, setLanguage } = useI18n();
  const id = useId();
  return (
    <div className={styles.setting}>
      <label htmlFor={id} className={styles.label}>
        {t.settingsLanguage}
      </label>
      <div className={styles.field}>
        <select
          id={id}
          className={styles.select}
          value={language}
          onChange={(event) => {
            const { value } = event.target;
            if (isLanguage(value)) setLanguage(value);
          }}
        >
          {LANGUAGES.map((code) => (
            <option key={code} value={code} lang={code}>
              {LANGUAGE_LABELS[code]}
            </option>
          ))}
        </select>
        <CaretIcon className={styles.caret} />
      </div>
    </div>
  );
}
