import type { ReactNode } from 'react';
import type { Channel } from '../channels';
import { ChannelLimits } from '../components/ChannelLimits';
import { ChannelTile } from '../components/ChannelTile';
import styles from './Player.module.css';

interface PlayerCaptionProps {
  channel: Channel;
  name: string;
  /** Buttons at the end of the row. */
  actions: ReactNode;
}

/** Under the picture, not over it: the channel, how it works only in part, and its buttons. */
export function PlayerCaption({ channel, name, actions }: PlayerCaptionProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.heading}>
        <ChannelTile channel={channel} className={styles.logo} />
        <h2 className={styles.title}>
          <bdi>{name}</bdi>
        </h2>
        {channel.limits && <ChannelLimits limits={channel.limits} isFull />}
      </div>
      <div className={styles.barEnd}>{actions}</div>
    </div>
  );
}
