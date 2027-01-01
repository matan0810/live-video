import { useRef, useState } from 'react';
import { displayName } from '../channels/displayName';
import { CaretIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import settings from '../settings/Settings.module.css';
import { useSources } from './context';
import { OwnLinkForm } from './OwnLinkForm';
import { linkedChannels } from './ownLinkLists';
import { OwnLinkPicker } from './OwnLinkPicker';
import styles from './Sources.module.css';

/** Every link of one's own in one place: seen, changed, taken off or added. */
export function OwnLinks() {
  const { t, language } = useI18n();
  const { own, channels } = useSources();
  const linked = linkedChannels(own, channels);
  /** The one channel whose form is open, of those listed or of those to add; or none. */
  const [openId, setOpenId] = useState('');
  const isListed = linked.some(({ id }) => id === openId);
  const rootRef = useRef<HTMLDivElement>(null);
  const handleDone = () => {
    setOpenId('');
    // The form goes, and the button that was pressed with it.
    rootRef.current?.focus();
  };

  return (
    <div ref={rootRef} tabIndex={-1} className={styles.form}>
      <p className={styles.intro}>{t.ownLinkIntro}</p>
      {linked.length > 0 && (
        <ul className={`${settings.frame} ${styles.links}`}>
          {linked.map(({ id, channel, link }) => (
            <li key={id}>
              <button
                type="button"
                className={settings.row}
                aria-expanded={id === openId}
                onClick={() => setOpenId(id === openId ? '' : id)}
              >
                <span className={settings.name}>
                  <bdi>{channel ? displayName(channel, language) : id}</bdi>
                  <span className={`${settings.hint} ${styles.link}`} dir="ltr">
                    {link}
                  </span>
                </span>
                <CaretIcon className={settings.end} />
              </button>
              {id === openId && (
                <div className={styles.fold}>
                  <OwnLinkForm channelId={id} onDone={handleDone} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <OwnLinkPicker channelId={isListed ? '' : openId} onPick={setOpenId} />
      {openId && !isListed && <OwnLinkForm key={openId} channelId={openId} onDone={handleDone} />}
      <p className={styles.note}>{t.savedInAccount}</p>
    </div>
  );
}
