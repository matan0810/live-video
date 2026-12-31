import { CaretIcon } from '../components/icons';
import type { Health } from './channelHealth';
import type { DraftChannel } from './drafts';
import { DraftTile } from './DraftTile';
import { StatusDot } from './StatusDot';
import styles from './ChannelRow.module.css';

interface ChannelRowProps {
  draft: DraftChannel;
  health: Health;
  /** Before how it is doing, e.g. its group. */
  detail?: string;
  isOpen: boolean;
  onOpen: () => void;
}

/** One line per channel: its tile, name, and where it stands. Pressing it opens the editor. */
export function ChannelRow({ draft, health, detail, isOpen, onOpen }: ChannelRowProps) {
  return (
    <button
      type="button"
      className={styles.row}
      aria-current={isOpen ? 'true' : undefined}
      onClick={onOpen}
    >
      <DraftTile draft={draft} />
      <span className={styles.text}>
        <span className={styles.name}>
          <bdi>{draft.name.trim() || 'ערוץ חדש'}</bdi>
        </span>
        <span className={styles.meta}>
          <StatusDot tone={health.tone} />
          {detail && `${detail} · `}
          {health.text}
        </span>
      </span>
      <CaretIcon className={styles.onward} />
    </button>
  );
}
