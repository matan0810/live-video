import { useEffect, useRef } from 'react';
import type { Channel } from '../channels';
import { ChannelTile } from '../components/ChannelTile';
import { useAutoHide } from '../hooks/useAutoHide';
import styles from './ChannelBadge.module.css';

const SHOWN_MS = 2000;

/** The channel just switched to, small in the corner for two seconds, as a television does. */
export function ChannelBadge({ channel, name }: { channel: Channel; name: string }) {
  const { isVisible, reveal } = useAutoHide(SHOWN_MS);
  const lastId = useRef(channel.id);

  useEffect(() => {
    if (lastId.current === channel.id) return;
    lastId.current = channel.id;
    reveal();
  }, [channel.id, reveal]);

  return (
    <div className={styles.badge} data-visible={isVisible} aria-hidden="true">
      <ChannelTile channel={channel} />
      <bdi>{name}</bdi>
    </div>
  );
}
