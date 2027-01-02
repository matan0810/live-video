import { useState } from 'react';
import { ChannelTile } from '../components/ChannelTile';
import { Dialog } from '../components/Dialog';
import { CaretIcon, LinkIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import settings from '../settings/Settings.module.css';
import { useList } from '../channels/listContext';
import { useSources } from './context';
import { MyLinks } from './MyLinks';
import { SourcesLoading } from './SourcesLoading';
import styles from './Sources.module.css';

/** More logos would push the name onto a second line on a phone. */
const MAX_TILES = 2;

/** In the settings of whoever is signed in: their links, by the channels' logos. */
export function MyLinksRow({ onCloseAll }: { onCloseAll: () => void }) {
  const { t } = useI18n();
  const { saved, own, provided } = useSources();
  const channels = useList();
  const [isOpen, setIsOpen] = useState(false);
  const linked = channels.filter(({ id }) => id in own || id in provided);
  return (
    <>
      <button
        type="button"
        className={settings.row}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <LinkIcon />
        <span className={settings.name}>{t.ownLinks}</span>
        <span className={styles.logos}>
          {linked.slice(0, MAX_TILES).map((channel) => (
            <ChannelTile key={channel.id} channel={channel} className={styles.smallTile} />
          ))}
          {linked.length > MAX_TILES && (
            <span className={settings.hint} dir="ltr">
              +{linked.length - MAX_TILES}
            </span>
          )}
        </span>
        <CaretIcon className={`${settings.end} ${settings.onward} ${styles.near}`} />
      </button>
      <Dialog
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          onCloseAll();
        }}
        onBack={() => setIsOpen(false)}
        title={t.ownLinks}
      >
        {saved ? <MyLinks /> : <SourcesLoading />}
      </Dialog>
    </>
  );
}
