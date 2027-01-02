import { ChannelRow } from './ChannelRow';
import { moveDraft, type DraftChannel } from './drafts';
import { groupLabel } from './groupLabel';
import { MoveButtons } from './MoveButtons';
import styles from './Admin.module.css';
import rows from './ChannelRow.module.css';

interface OrderScreenProps {
  drafts: DraftChannel[];
  onChange: (drafts: DraftChannel[]) => void;
}

/** Putting the channels in order, and nothing else: a channel does not open from here. */
export function OrderScreen({ drafts, onChange }: OrderScreenProps) {
  return (
    <div className={styles.section}>
      <p className={styles.muted}>זה הסדר שהצופים רואים, בתוך כל קבוצה.</p>
      <ul className={rows.list}>
        {drafts.map((draft) => (
          <li key={draft.key} className={rows.item}>
            <ChannelRow draft={draft} detail={groupLabel(draft.group)} />
            <MoveButtons
              name={draft.name}
              onMove={(offset) => onChange(moveDraft(drafts, draft.key, offset))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
