import { ChannelTile } from '../components/ChannelTile';
import type { DraftChannel } from './drafts';
import styles from './ChannelRow.module.css';

/** The channel's tile as it stands in the edited list. */
export function DraftTile({ draft }: { draft: DraftChannel }) {
  const logo = draft.logo.trim();
  return (
    <ChannelTile
      className={styles.tile}
      channel={{
        id: draft.id,
        name: draft.name,
        short: draft.short || [...draft.name].slice(0, 3).join(''),
        sources: [],
        ...(logo ? { logo } : {}),
      }}
    />
  );
}
