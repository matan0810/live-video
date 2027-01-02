import { placeDraft, type DraftChannel } from './drafts';
import { OrderGroup } from './OrderGroup';
import { orderParts } from './orderParts';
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
      {orderParts(drafts).map((part) => (
        <OrderGroup
          key={part.id}
          label={part.label}
          drafts={part.drafts}
          onPlace={(key, place) => onChange(placeDraft(drafts, part.drafts, key, place))}
        />
      ))}
    </div>
  );
}
