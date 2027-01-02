import { useMemo } from 'react';
import type { DraftChannel } from './drafts';
import { orderParts } from './orderParts';
import styles from './Admin.module.css';

interface ExistingChannelFieldProps {
  /** The whole list, the new channel included. */
  drafts: readonly DraftChannel[];
  /** The new channel being edited. */
  draft: DraftChannel;
  onPick: (key: string) => void;
}

/** In a new channel: it is on the list after all, and the links are for that one. */
export function ExistingChannelField({ drafts, draft, onPick }: ExistingChannelFieldProps) {
  const parts = useMemo(
    () => orderParts(drafts.filter(({ key, name }) => key !== draft.key && name.trim())),
    [drafts, draft.key],
  );
  return (
    <label className={styles.field}>
      <span className={styles.label}>ערוץ</span>
      <select
        className={styles.input}
        value=""
        onChange={(event) => {
          if (event.target.value) onPick(event.target.value);
        }}
      >
        <option value="">ערוץ חדש</option>
        {parts.map((part) => (
          <optgroup key={part.id} label={part.label}>
            {part.drafts.map(({ key, name }) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
