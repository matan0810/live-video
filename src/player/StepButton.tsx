import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { ChannelTile } from '../components/ChannelTile';
import { CaretIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import styles from './StepButton.module.css';
import controls from './PlayerControls.module.css';

interface StepButtonProps {
  direction: 'previous' | 'next';
  /** Where it leads; null when there is nowhere to go. */
  channel: Channel | null;
  onClick: () => void;
}

/** Previous / next channel. Under a mouse or the keyboard's focus it shows which one that is. */
export function StepButton({ direction, channel, onClick }: StepButtonProps) {
  const { t, language } = useI18n();
  const label = direction === 'next' ? t.nextChannel : t.previousChannel;
  return (
    <span className={styles.step}>
      <button type="button" className={controls.button} aria-label={label} onClick={onClick}>
        <CaretIcon className={direction === 'previous' ? controls.caretUp : undefined} />
      </button>
      {channel && (
        <span className={styles.peek} dir={t.dir} aria-hidden="true">
          <span className={styles.label}>{label}</span>
          <ChannelTile channel={channel} className={styles.tile} />
          <bdi className={styles.name}>{displayName(channel, language)}</bdi>
        </span>
      )}
    </span>
  );
}
