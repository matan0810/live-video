import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { useI18n } from '../i18n/context';
import { ChannelTile } from './ChannelTile';
import styles from './EmptyStage.module.css';

interface EmptyStageProps {
  /** A few channels to start from, one tap away. */
  picks: readonly Channel[];
  onSelect: (channelId: string) => void;
}

/** Before a channel was ever chosen: a question, and a few channels as an answer. */
export function EmptyStage({ picks, onSelect }: EmptyStageProps) {
  const { t, language } = useI18n();
  return (
    <div className={styles.empty}>
      <strong className={styles.title}>{t.emptyTitle}</strong>
      <span className={styles.hint}>{t.emptyHint}</span>
      <ul className={styles.picks} aria-label={t.emptyTitle}>
        {picks.map((channel) => (
          <li key={channel.id}>
            <button type="button" className={styles.pick} onClick={() => onSelect(channel.id)}>
              <ChannelTile channel={channel} className={styles.tile} />
              <span className={styles.name}>
                <bdi>{displayName(channel, language)}</bdi>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
