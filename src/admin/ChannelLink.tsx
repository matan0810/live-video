import { IconButton } from '../components/IconButton';
import {
  EditIcon,
  MakeFirstIcon,
  PlayIcon,
  RefreshIcon,
  StopIcon,
  TrashIcon,
} from '../components/icons';
import type { LinkHealth } from './channelHealth';
import { LinkInput } from './LinkInput';
import { LinkPreview } from './LinkPreview';
import { StatusDot } from './StatusDot';
import styles from './Admin.module.css';
import layout from './ChannelEditor.module.css';

interface ChannelLinkProps {
  link: LinkHealth;
  /** 0 is the link viewers get; the others are tried after it. */
  index: number;
  isReplacing: boolean;
  isPlaying: boolean;
  onReplacing: (isReplacing: boolean) => void;
  onPlaying: (isPlaying: boolean) => void;
  onReplace: (url: string) => void;
  onMakePrimary: () => void;
  onCheck: () => void;
  onRemove: () => void;
}

/** One link of a channel: how it is doing, its address, and everything that can be done to it. */
export function ChannelLink({
  link,
  index,
  isReplacing,
  isPlaying,
  onReplacing,
  onPlaying,
  onReplace,
  onMakePrimary,
  onCheck,
  onRemove,
}: ChannelLinkProps) {
  const name = index === 0 ? 'ראשי' : `גיבוי ${index}`;
  return (
    <li className={styles.card} aria-label={`קישור ${name}`}>
      <div className={layout.linkTop}>
        <span className={layout.linkText}>
          <strong>{name}</strong>
          <span className={styles.muted}>
            <StatusDot tone={link.tone} /> {link.text}
          </span>
        </span>
        <span className={layout.tools}>
          <IconButton label={isPlaying ? 'עצירה' : 'ניגון'} onClick={() => onPlaying(!isPlaying)}>
            {isPlaying ? <StopIcon /> : <PlayIcon />}
          </IconButton>
        </span>
      </div>
      {isPlaying && <LinkPreview url={link.url} />}
      <p className={styles.url} dir="ltr">
        {link.url}
      </p>
      {isReplacing ? (
        <LinkInput
          label={`קישור חדש במקום ${name}`}
          submitLabel="החלפה"
          isFocused
          onSubmit={onReplace}
          onCancel={() => onReplacing(false)}
        />
      ) : (
        <div className={layout.tools}>
          <IconButton label="החלפה" onClick={() => onReplacing(true)}>
            <EditIcon />
          </IconButton>
          <IconButton label="בדיקה" onClick={onCheck}>
            <RefreshIcon />
          </IconButton>
          {index > 0 && (
            <IconButton label="הפיכה לראשי" onClick={onMakePrimary}>
              <MakeFirstIcon />
            </IconButton>
          )}
          <IconButton label="הסרה" className={layout.last} onClick={onRemove}>
            <TrashIcon />
          </IconButton>
        </div>
      )}
    </li>
  );
}
