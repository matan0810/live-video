import { useEffect, useRef, useState } from 'react';
import { IconButton } from '../components/IconButton';
import { ReorderIcon } from '../components/icons';
import type { BookmarkletPayload } from './bookmarklet';
import { AddScreen } from './AddScreen';
import { AdminHeader } from './AdminHeader';
import { AdminNav } from './AdminNav';
import { enterScreen, openChannel, openScreen, stepBack, type Screen } from './adminPlace';
import { AttentionScreen } from './AttentionScreen';
import { sortByAttention } from './attention';
import { ChannelEditor } from './ChannelEditor';
import { ChannelsScreen } from './ChannelsScreen';
import { CheckAllButton } from './CheckAllButton';
import { ConflictBar } from './ConflictBar';
import { createEmptyDraft, mergeDraft, type DraftChannel } from './drafts';
import { MoreScreens } from './MoreScreens';
import { orderParts } from './orderParts';
import { OrderScreen } from './OrderScreen';
import { SaveBar } from './SaveBar';
import { useAdminPlace } from './useAdminPlace';
import { useChannelDrafts } from './useChannelDrafts';
import { useMoreLines } from './useMoreLines';
import { useLinkStatus } from './useLinkStatus';
import { useStreamChecks } from './useStreamChecks';
import styles from './Admin.module.css';
import shell from './AdminShell.module.css';

interface AdminDashboardProps {
  token: string;
  onSignOut: () => void;
  /** Links sent by the bookmark, waiting to be looked at. */
  incoming: BookmarkletPayload | null;
  onDismissIncoming: () => void;
}

export function AdminDashboard({
  token,
  onSignOut,
  incoming,
  onDismissIncoming,
}: AdminDashboardProps) {
  const list = useChannelDrafts(token, onSignOut);
  const drafts = list.drafts ?? [];
  const daily = useLinkStatus(token);
  const { results: checks, check } = useStreamChecks();
  const place = useAdminPlace();
  const screen = place.screen ?? (incoming ? 'add' : 'attention');
  const lines = useMoreLines(token, screen === 'more');
  /** The channel opened to have its link replaced, rather than looked at. */
  const [replacing, setReplacing] = useState<string | null>(null);
  const opened = drafts.find((draft) => draft.key === place.channel);
  const attention = sortByAttention(drafts, list.reports ?? [], daily, checks);

  // Closing a channel goes on from what opened it.
  const opener = useRef<Element | null>(null);
  const isEditing = opened !== undefined;
  useEffect(() => {
    if (!isEditing && opener.current instanceof HTMLElement) {
      opener.current.focus({ preventScroll: true });
    }
  }, [isEditing]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const edit = (key: string, isReplacing = false) => {
    opener.current = document.activeElement;
    setReplacing(isReplacing ? key : null);
    openChannel(place, key, screen);
  };
  const change = (updated: DraftChannel) =>
    list.handleChange(drafts.map((draft) => (draft.key === updated.key ? updated : draft)));
  const create = (url = '', name = '') => {
    const created = createEmptyDraft(url, name);
    list.handleChange([created, ...drafts]);
    if (url) check([url]);
    edit(created.key);
  };
  const open = (next: Screen) => openScreen(place, next);

  return (
    <div className={shell.shell} data-editing={isEditing}>
      <AdminNav
        screen={screen}
        depth={place.depth}
        urgent={attention.urgent.length}
        isResting={screen === 'order'}
        onOpen={open}
      />
      <main className={shell.main}>
        <div className={shell.screen}>
          <AdminHeader screen={screen} place={place}>
            {screen === 'attention' && (
              <CheckAllButton drafts={drafts} checks={checks} onCheck={check} />
            )}
            {screen === 'channels' && (
              <IconButton
                label="שינוי סדר הערוצים"
                className={shell.action}
                onClick={() => enterScreen(place, 'order')}
              >
                <ReorderIcon />
              </IconButton>
            )}
          </AdminHeader>
          {list.drafts === null ? (
            <p className={styles.muted}>{list.error ?? 'טוען…'}</p>
          ) : (
            <>
              {/* These three stay as they were left: a search, links that were found. */}
              <div hidden={screen !== 'attention'}>
                <AttentionScreen
                  attention={attention}
                  daily={daily}
                  hasReports={list.reports !== null}
                  checks={checks}
                  openKey={place.channel}
                  onOpen={edit}
                  onCheck={check}
                  onChange={change}
                  onHandled={list.handleHandled}
                />
              </div>
              <div hidden={screen !== 'channels'}>
                <ChannelsScreen
                  drafts={list.drafts}
                  daily={daily}
                  checks={checks}
                  openKey={place.channel}
                  onOpen={edit}
                />
              </div>
              {screen === 'order' && (
                <OrderScreen drafts={list.drafts} onChange={list.handleChange} />
              )}
              <div hidden={screen !== 'add'}>
                <AddScreen
                  token={token}
                  drafts={list.drafts}
                  incoming={incoming}
                  onDismissIncoming={onDismissIncoming}
                  onCreate={create}
                  onAdd={(added) => list.handleChange([...drafts, ...added])}
                />
              </div>
            </>
          )}
          <MoreScreens
            screen={screen}
            token={token}
            lines={lines}
            onOpen={(next) => enterScreen(place, next)}
          />
        </div>
        {opened && (
          <ChannelEditor
            key={opened.key}
            draft={opened}
            drafts={drafts}
            heading={orderParts(drafts).find((part) => part.drafts.includes(opened))?.label ?? ''}
            daily={daily}
            checks={checks}
            startsReplacing={replacing === opened.key}
            onChange={change}
            onCheck={check}
            onMerge={(key) => {
              list.handleChange(mergeDraft(drafts, opened.key, key));
              setReplacing(null);
              openChannel(place, key, screen);
            }}
            onRemove={() => {
              list.handleChange(drafts.filter(({ key }) => key !== opened.key));
              stepBack(place);
            }}
            onClose={() => stepBack(place)}
          />
        )}
      </main>
      {list.drafts && (
        <div className={shell.bottom} role="region" aria-label="שמירה">
          {list.hasConflict ? (
            <ConflictBar
              error={list.error}
              changes={list.changes}
              onLoadNewer={list.handleLoadNewer}
              onSaveOver={list.handleSaveOver}
            />
          ) : (
            <SaveBar
              saveState={list.saveState}
              changes={list.changes}
              error={list.error}
              onSave={list.handleSave}
              onDiscard={list.handleDiscard}
            />
          )}
        </div>
      )}
    </div>
  );
}
