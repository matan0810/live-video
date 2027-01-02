import { CHANNEL_GROUPS } from '../channels';
import { draftSources, type DraftChannel } from './drafts';
import { groupLabel } from './groupLabel';
import { LanguageField } from './LanguageField';
import { PlaceField } from './PlaceField';
import { isListedByArea, isListedByLanguage } from './listedBy';
import styles from './Admin.module.css';

interface WhereFieldsProps {
  draft: DraftChannel;
  /** The heading viewers find it under. */
  heading: string;
  onChange: (changes: Partial<DraftChannel>) => void;
}

/** Where viewers find the channel: its group, and what decides its place under it. */
export function WhereFields({ draft, heading, onChange }: WhereFieldsProps) {
  return (
    <fieldset className={`${styles.card} ${styles.where}`}>
      <legend className={styles.smallHeading}>איפה הוא מופיע</legend>
      <label className={styles.field}>
        <span className={styles.label}>קבוצה</span>
        <select
          className={styles.input}
          value={draft.group}
          onChange={(event) => {
            const group = CHANNEL_GROUPS.find((known) => known === event.target.value);
            if (group) onChange({ group });
          }}
        >
          {CHANNEL_GROUPS.map((group) => (
            <option key={group} value={group}>
              {groupLabel(group)}
            </option>
          ))}
        </select>
      </label>
      {isListedByArea(draft.group) && (
        <PlaceField isAreaOnly place={draft.place} onChange={(place) => onChange({ place })} />
      )}
      {isListedByLanguage(draft.group) && (
        <LanguageField
          language={draft.language}
          noneLabel="לא ידועה"
          onChange={(language) => onChange({ language })}
        />
      )}
      <p className={styles.muted}>
        {draftSources(draft).length === 0
          ? 'כשיהיה לו קישור, הצופים יראו אותו תחת '
          : 'הצופים רואים אותו תחת '}
        <strong>{heading}</strong>
        {isListedByLanguage(draft.group) && '. שפה עם שלושה ערוצים ומעלה מקבלת כותרת משלה.'}
      </p>
    </fieldset>
  );
}
