import { useRef, useState } from 'react';
import { LinkIcon, PlusIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import settings from '../settings/Settings.module.css';
import { AddSource } from './AddSource';
import { useList } from '../channels/listContext';
import { useSources } from './context';
import { OwnLinkForm } from './OwnLinkForm';
import { linkedChannels } from './ownLinkLists';
import { OwnLinkPicker } from './OwnLinkPicker';
import { ProviderForm } from './ProviderForm';
import { ServerGroup } from './ServerGroup';
import { SourceChannel } from './SourceChannel';
import styles from './Sources.module.css';

/** The one thing open in the window, if any: a link by its channel, or something to add. */
type Open = { link: string } | 'server' | 'add' | 'newLink' | 'newServer' | null;

/** All the links of one's own: a server with the channels it gives, and each link put in by hand. */
export function MyLinks() {
  const { t } = useI18n();
  const { own, saved } = useSources();
  const channels = useList();
  const linked = linkedChannels(own, channels);
  const address = saved?.providerUrl ?? null;
  const [open, setOpen] = useState<Open>(null);
  const [newChannelId, setNewChannelId] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const handleDone = () => {
    setOpen(null);
    setNewChannelId('');
    // The form goes, and the button that was pressed with it.
    rootRef.current?.focus();
  };
  const toggle = (next: Open, isOpen: boolean) => setOpen(isOpen ? null : next);
  const openId = open !== null && typeof open === 'object' ? open.link : null;
  const isEmpty = linked.length === 0 && !address;

  return (
    <div ref={rootRef} tabIndex={-1} className={styles.form}>
      {address && (
        <ServerGroup
          address={address}
          isOpen={open === 'server'}
          onToggle={() => toggle('server', open === 'server')}
          onDone={handleDone}
        />
      )}
      {linked.length > 0 && (
        <ul className={`${settings.frame} ${styles.links}`}>
          {linked.map(({ id, channel }) => (
            <li key={id}>
              <button
                type="button"
                className={settings.row}
                aria-expanded={id === openId}
                onClick={() => toggle({ link: id }, id === openId)}
              >
                <SourceChannel channel={channel ?? { id, name: id, short: '?', sources: [] }} />
                <LinkIcon className={settings.end} />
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
      {open === 'newLink' && (
        <>
          <OwnLinkPicker channelId={newChannelId} onPick={setNewChannelId} />
          {newChannelId && (
            <OwnLinkForm key={newChannelId} channelId={newChannelId} onDone={handleDone} />
          )}
        </>
      )}
      {open === 'newServer' && !address && <ProviderForm onDone={handleDone} />}
      {(open === 'add' || (isEmpty && open === null)) && (
        <AddSource onLink={() => setOpen('newLink')} onServer={() => setOpen('newServer')} />
      )}
      {!isEmpty && (open === null || openId !== null || open === 'server') && (
        // There is one server at most: with it, a link is all there is to add.
        <button
          type="button"
          className={styles.add}
          onClick={() => setOpen(address ? 'newLink' : 'add')}
        >
          <PlusIcon />
          {t.add}
        </button>
      )}
    </div>
  );
}
