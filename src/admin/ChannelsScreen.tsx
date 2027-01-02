import { useMemo, useState } from 'react';
import { ChannelFilters } from './ChannelFilters';
import { healthOf, isProblem, type DailyCheck, type Health } from './channelHealth';
import { filterDrafts, type ChannelFilter } from './channelFilter';
import { ChannelRow } from './ChannelRow';
import type { DraftChannel } from './drafts';
import { orderParts } from './orderParts';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';
import rows from './ChannelRow.module.css';
import order from './OrderGroup.module.css';

interface ChannelsScreenProps {
  drafts: DraftChannel[];
  daily: DailyCheck;
  checks: ReadonlyMap<string, StreamCheckState>;
  openKey: string | null;
  onOpen: (key: string) => void;
  onReorder: () => void;
}

const SHOW_ALL: ChannelFilter = { query: '', kind: 'all' };
const NOT_CHECKED: Health = { tone: 'unknown', text: 'לא נבדק' };

export function ChannelsScreen({
  drafts,
  daily,
  checks,
  openKey,
  onOpen,
  onReorder,
}: ChannelsScreenProps) {
  const [filter, setFilter] = useState<ChannelFilter>(SHOW_ALL);
  const healthByKey = useMemo(
    () => new Map(drafts.map((draft) => [draft.key, healthOf(draft, daily, checks)])),
    [drafts, daily, checks],
  );
  const healthFor = (draft: DraftChannel) => healthByKey.get(draft.key) ?? NOT_CHECKED;
  const isBroken = (draft: DraftChannel) => isProblem(healthFor(draft));
  const shown = new Set(filterDrafts(drafts, filter, isBroken));
  // Divided by the whole list, so that a search never moves a channel under another heading.
  const parts = useMemo(() => orderParts(drafts), [drafts])
    .map((part) => ({ ...part, drafts: part.drafts.filter((draft) => shown.has(draft)) }))
    .filter((part) => part.drafts.length > 0);

  return (
    <div className={styles.section}>
      <ChannelFilters
        filter={filter}
        problems={drafts.filter(isBroken).length}
        onChange={setFilter}
        onReorder={onReorder}
      />
      {parts.length === 0 && <p className={styles.muted}>לא נמצא ערוץ.</p>}
      {parts.map((part) => (
        <section key={part.id} className={styles.section}>
          <h2 className={order.heading}>
            {part.label} <span className={styles.muted}>{part.drafts.length}</span>
          </h2>
          <ul className={rows.list}>
            {part.drafts.map((draft) => {
              const health = healthFor(draft);
              // What works says nothing, so that what does not stands out.
              const isQuiet = health.tone === 'good' || daily === undefined;
              return (
                <li key={draft.key}>
                  <ChannelRow
                    draft={draft}
                    health={isQuiet ? undefined : health}
                    isOpen={openKey === draft.key}
                    onOpen={() => onOpen(draft.key)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
