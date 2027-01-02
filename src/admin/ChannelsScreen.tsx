import { useMemo, useState } from 'react';
import { ChannelFilters } from './ChannelFilters';
import { healthOf, isProblem, type DailyCheck, type Health } from './channelHealth';
import { filterDrafts, type ChannelFilter } from './channelFilter';
import { ChannelRow } from './ChannelRow';
import type { DraftChannel } from './drafts';
import { groupLabel } from './groupLabel';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';
import rows from './ChannelRow.module.css';

interface ChannelsScreenProps {
  drafts: DraftChannel[];
  daily: DailyCheck;
  checks: ReadonlyMap<string, StreamCheckState>;
  openKey: string | null;
  onOpen: (key: string) => void;
}

const SHOW_ALL: ChannelFilter = { query: '', kind: 'all' };
const NOT_CHECKED: Health = { tone: 'unknown', text: 'לא נבדק' };

export function ChannelsScreen({ drafts, daily, checks, openKey, onOpen }: ChannelsScreenProps) {
  const [filter, setFilter] = useState<ChannelFilter>(SHOW_ALL);
  const healthByKey = useMemo(
    () => new Map(drafts.map((draft) => [draft.key, healthOf(draft, daily, checks)])),
    [drafts, daily, checks],
  );
  const healthFor = (draft: DraftChannel) => healthByKey.get(draft.key) ?? NOT_CHECKED;
  const isBroken = (draft: DraftChannel) => isProblem(healthFor(draft));
  const shown = filterDrafts(drafts, filter, isBroken);

  return (
    <div className={styles.section}>
      <ChannelFilters
        filter={filter}
        problems={drafts.filter(isBroken).length}
        onChange={setFilter}
      />
      {shown.length === 0 && <p className={styles.muted}>לא נמצא ערוץ.</p>}
      {shown.length > 0 && (
        <ul className={rows.list}>
          {shown.map((draft) => (
            <li key={draft.key}>
              <ChannelRow
                draft={draft}
                health={healthFor(draft)}
                detail={groupLabel(draft.group)}
                isOpen={openKey === draft.key}
                onOpen={() => onOpen(draft.key)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
