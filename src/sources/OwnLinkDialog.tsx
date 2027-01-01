import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { Dialog } from '../components/Dialog';
import { useI18n } from '../i18n/context';
import { useSources } from './context';
import { OwnLinkForm } from './OwnLinkForm';
import styles from './Sources.module.css';
import { SourcesLoading } from './SourcesLoading';

interface OwnLinkDialogProps {
  channel: Channel;
  isOpen: boolean;
  onClose: () => void;
}

/** From the message that a channel is unavailable: a link of one's own for that channel. */
export function OwnLinkDialog({ channel, isOpen, onClose }: OwnLinkDialogProps) {
  const { t, language } = useI18n();
  const { saved } = useSources();
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t.ownLinkTitle(displayName(channel, language))}
      isNarrow
    >
      {saved ? (
        <div className={styles.form}>
          <p className={styles.intro}>{t.ownLinkIntro}</p>
          <OwnLinkForm channelId={channel.id} onDone={onClose} />
          <p className={styles.note}>{t.savedInAccount}</p>
        </div>
      ) : (
        <SourcesLoading />
      )}
    </Dialog>
  );
}
