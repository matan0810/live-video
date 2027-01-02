import { useRef, useState, type KeyboardEvent } from 'react';
import { GripIcon } from '../components/icons';
import { ChannelRow } from './ChannelRow';
import type { DraftChannel } from './drafts';
import { roomFor } from './dropPlace';
import { useDragOrder } from './useDragOrder';
import admin from './Admin.module.css';
import rows from './ChannelRow.module.css';
import styles from './OrderGroup.module.css';

interface OrderGroupProps {
  label: string;
  drafts: readonly DraftChannel[];
  /** Puts a channel at a place of the group, counted from 0. */
  onPlace: (key: string, place: number) => void;
}

const STEPS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

/** One group's channels, each dragged by its handle, or moved by the arrow keys on it. */
export function OrderGroup({ label, drafts, onPlace }: OrderGroupProps) {
  const listRef = useRef<HTMLOListElement>(null);
  /** Said to a screen reader, which cannot see where the channel went. */
  const [said, setSaid] = useState('');
  const place = (from: number, to: number) => {
    const moved = drafts[from];
    if (!moved || !drafts[to]) return;
    onPlace(moved.key, to);
    setSaid(`${moved.name}: מקום ${to + 1} מתוך ${drafts.length}`);
  };
  const { drag, handleProps } = useDragOrder(listRef, place);

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>, from: number) => {
    const step = STEPS[event.key];
    if (!step || drag) return;
    event.preventDefault();
    const handle = event.currentTarget;
    place(from, from + step);
    // Moving the row in the page can take the focus off its handle.
    requestAnimationFrame(() => handle.focus());
  };
  const moveOf = (index: number) => {
    if (!drag) return undefined;
    const shift =
      index === drag.from ? drag.shift : roomFor(index, drag.from, drag.to) * drag.height;
    return { transform: `translateY(${shift}px)` };
  };
  const placeOf = (index: number) => {
    if (!drag) return index;
    return index === drag.from ? drag.to : index + roomFor(index, drag.from, drag.to);
  };

  return (
    <section className={admin.section}>
      <h2 className={styles.heading}>{label}</h2>
      <ol ref={listRef} className={rows.list} data-dragging={drag !== null}>
        {drafts.map((draft, index) => (
          <li
            key={draft.key}
            className={`${rows.item} ${styles.item}`}
            data-held={drag?.from === index}
            style={moveOf(index)}
          >
            <span className={styles.place}>{placeOf(index) + 1}</span>
            <ChannelRow draft={draft} />
            <button
              type="button"
              className={styles.handle}
              aria-label={`${draft.name}: שינוי מקום, בגרירה או בחצים`}
              onKeyDown={(event) => handleKey(event, index)}
              {...handleProps(index)}
            >
              <GripIcon />
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className={styles.said}>
        {said}
      </p>
    </section>
  );
}
