import { useEffect, useRef } from 'react';
import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { useI18n } from '../i18n/context';
import { moveFocusWithArrows } from '../moveFocusWithArrows';
import { ChannelTile } from './ChannelTile';
import styles from './EmptyStage.module.css';

interface EmptyStageProps {
  /** A few channels to start from, one tap away. */
  picks: readonly Channel[];
  onSelect: (channelId: string) => void;
  /** For a remote control (TV mode): the first is ready for OK, and the arrows move. */
  startsFocused: boolean;
}

/** Before a channel was ever chosen: a question, what the site is, and a few channels to start. */
export function EmptyStage({ picks, onSelect, startsFocused }: EmptyStageProps) {
  const { t, language } = useI18n();
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (startsFocused) listRef.current?.querySelector('button')?.focus();
  }, [startsFocused]);
  return (
    <div className={styles.empty}>
      <strong className={styles.title}>{t.emptyTitle}</strong>
      <p className={styles.intro}>{t.aboutIntro}</p>
      <ul
        ref={listRef}
        className={styles.picks}
        aria-label={t.emptyTitle}
        onKeyDown={moveFocusWithArrows}
      >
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
