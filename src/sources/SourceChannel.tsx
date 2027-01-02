import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { ChannelTile } from '../components/ChannelTile';
import { useI18n } from '../i18n/context';
import settings from '../settings/Settings.module.css';
import styles from './Sources.module.css';

/** A channel in the window of one's links: its logo and its name. */
export function SourceChannel({ channel }: { channel: Channel }) {
  const { language } = useI18n();
  return (
    <>
      <ChannelTile channel={channel} className={styles.tile} />
      <span className={settings.name}>
        <bdi className={styles.title}>{displayName(channel, language)}</bdi>
      </span>
    </>
  );
}
