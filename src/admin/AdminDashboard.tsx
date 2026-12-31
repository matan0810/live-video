import { AccountMenu } from '../account/AccountMenu';
import { deleteReport } from '../api/client';
import { BackIcon } from '../components/icons';
import { BackToSite } from './BackToSite';
import { ChannelEditor } from './ChannelEditor';
import { ConflictBar } from './ConflictBar';
import { createEmptyDraft, withPrimarySource } from './drafts';
import type { BookmarkletPayload } from './bookmarklet';
import { BookmarkletPanel } from './BookmarkletPanel';
import { IncomingLinks } from './IncomingLinks';
import { LinkFinder } from './LinkFinder';
import { LogPanel } from './LogPanel';
import { MessagePanel } from './MessagePanel';
import { ReportsPanel } from './ReportsPanel';
import { SaveBar } from './SaveBar';
import { StatusBoard } from './StatusBoard';
import { SystemPanel } from './SystemPanel';
import { UsesPanel } from './UsesPanel';
import { useChannelDrafts } from './useChannelDrafts';
import { useLinkStatus } from './useLinkStatus';
import { useStreamChecks } from './useStreamChecks';
import { StreamSearch } from './StreamSearch';
import styles from './Admin.module.css';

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
  const {
    drafts,
    reports,
    setReports,
    saveState,
    error,
    changes,
    hasConflict,
    handleChange,
    handleSave,
    handleSaveOver,
    handleLoadNewer,
    handleDiscard,
    handleFailure,
  } = useChannelDrafts(token, onSignOut);
  const linkStatus = useLinkStatus(token);
  // Shared: the board and the list show the same checks.
  const { results: checks, check } = useStreamChecks();

  const handleDismiss = (reportId: string) => {
    deleteReport(token, reportId).then(setReports).catch(handleFailure);
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.title}>
          <BackToSite className={styles.back}>
            <BackIcon />
          </BackToSite>
          <h1 className={styles.heading}>מסך אדמין</h1>
        </div>
        <AccountMenu />
      </header>

      {drafts === null ? (
        <p className={styles.muted}>{error ?? 'טוען…'}</p>
      ) : (
        <>
          {incoming && (
            <IncomingLinks
              payload={incoming}
              onDismiss={onDismissIncoming}
              onCreateChannel={(url, name) => {
                handleChange([createEmptyDraft(url, name), ...drafts]);
                onDismissIncoming();
              }}
            />
          )}
          <StatusBoard status={linkStatus} drafts={drafts} checks={checks} onCheck={check} />
          <ReportsPanel
            reports={reports}
            hasChannel={(channelId) => drafts.some((draft) => draft.id === channelId)}
            onUseSuggestion={(channelId, url) =>
              handleChange(withPrimarySource(drafts, channelId, url))
            }
            onDismiss={handleDismiss}
          />
          <ChannelEditor
            drafts={drafts}
            linkStatus={linkStatus}
            checks={checks}
            onCheck={check}
            onChange={handleChange}
          >
            {hasConflict ? (
              <ConflictBar
                error={error}
                changes={changes}
                onLoadNewer={handleLoadNewer}
                onSaveOver={handleSaveOver}
              />
            ) : (
              <SaveBar
                saveState={saveState}
                changes={changes}
                error={error}
                onSave={handleSave}
                onDiscard={handleDiscard}
              />
            )}
          </ChannelEditor>
          <LinkFinder
            token={token}
            onCreateChannel={(url) => {
              handleChange([createEmptyDraft(url), ...drafts]);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          <BookmarkletPanel />
          <StreamSearch />
          <MessagePanel token={token} />
          <UsesPanel token={token} />
          <SystemPanel token={token} />
          <LogPanel token={token} />
        </>
      )}
    </main>
  );
}
