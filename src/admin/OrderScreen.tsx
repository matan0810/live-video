import { CHANNEL_GROUPS } from '../channels';
import { placeDraft, type DraftChannel } from './drafts';
import { groupLabel } from './groupLabel';
import { OrderGroup } from './OrderGroup';
import styles from './Admin.module.css';

interface OrderScreenProps {
  drafts: DraftChannel[];
  onChange: (drafts: DraftChannel[]) => void;
}

/** Putting the channels in order, and nothing else: a channel does not open from here. */
export function OrderScreen({ drafts, onChange }: OrderScreenProps) {
  return (
    <div className={styles.section}>
      <p className={styles.muted}>גוררים ערוץ מהידית למקום שלו. זה הסדר שהצופים רואים.</p>
      {CHANNEL_GROUPS.map((group) => {
        const own = drafts.filter((draft) => draft.group === group);
        return (
          own.length > 0 && (
            <OrderGroup
              key={group}
              label={groupLabel(group)}
              drafts={own}
              onPlace={(key, place) => onChange(placeDraft(drafts, key, place))}
            />
          )
        );
      })}
    </div>
  );
}
