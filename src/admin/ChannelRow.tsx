import { CaretIcon } from '../components/icons';
import type { Health } from './channelHealth';
import { draftSources, type DraftChannel } from './drafts';
import { DraftTile } from './DraftTile';
import { NoLinkMark } from './NoLinkMark';
import { StatusDot } from './StatusDot';
import styles from './ChannelRow.module.css';

interface ChannelRowProps {
  draft: DraftChannel;
  /** How it is doing, when there is something to say. */
  health?: Health;
  isOpen?: boolean;
  /** Without it the line is only shown, not pressed. */
  onOpen?: () => void;
}

/** One line per channel: its tile, name, and where it stands. Pressing it opens the editor. */
export function ChannelRow({ draft, health, isOpen, onOpen }: ChannelRowProps) {
  const content = (
    <>
      <DraftTile draft={draft} />
      <span className={styles.text}>
        <span className={styles.name}>
          <bdi>{draft.name.trim() || 'ערוץ חדש'}</bdi>
        </span>
        {health && draftSources(draft).length === 0 && <NoLinkMark channelId={draft.id} />}
        {health && draftSources(draft).length > 0 && (
          <span className={styles.meta}>
            <StatusDot tone={health.tone} />
            {health.text}
          </span>
        )}
      </span>
    </>
  );
  if (!onOpen) return <div className={styles.row}>{content}</div>;
  return (
    <button
      type="button"
      className={styles.row}
      aria-current={isOpen ? 'true' : undefined}
      onClick={onOpen}
    >
      {content}
      <CaretIcon className={styles.onward} />
    </button>
  );
}
