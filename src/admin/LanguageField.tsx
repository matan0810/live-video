import { CHANNEL_LANGUAGES, type ChannelLanguage } from '../../shared/channels/types';
import { LANGUAGE_NAMES } from './languageNames';
import styles from './Admin.module.css';

interface LanguageFieldProps {
  language: ChannelLanguage | '';
  /** What no choice means. */
  noneLabel: string;
  onChange: (language: ChannelLanguage | '') => void;
}

export function LanguageField({ language, noneLabel, onChange }: LanguageFieldProps) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>שפה</span>
      <select
        className={styles.input}
        value={language}
        onChange={(event) => {
          const { value } = event.target;
          onChange(CHANNEL_LANGUAGES.find((known) => known === value) ?? '');
        }}
      >
        <option value="">{noneLabel}</option>
        {CHANNEL_LANGUAGES.map((known) => (
          <option key={known} value={known}>
            {LANGUAGE_NAMES[known]}
          </option>
        ))}
      </select>
    </label>
  );
}
