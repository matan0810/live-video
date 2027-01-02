import { IconButton } from '../components/IconButton';
import { ReorderIcon } from '../components/icons';
import type { ChannelFilter, KindFilter } from './channelFilter';
import search from '../components/ChannelSearch.module.css';
import styles from './ChannelFilters.module.css';

interface ChannelFiltersProps {
  filter: ChannelFilter;
  problems: number;
  onChange: (filter: ChannelFilter) => void;
  onReorder: () => void;
}

const KINDS: readonly { id: KindFilter; label: string }[] = [
  { id: 'all', label: 'הכל' },
  { id: 'tv', label: 'טלוויזיה' },
  { id: 'radio', label: 'רדיו' },
  { id: 'problems', label: 'בעיות' },
];

/** Search, the way to the order, and type chips above the list. */
export function ChannelFilters({ filter, problems, onChange, onReorder }: ChannelFiltersProps) {
  return (
    <div className={styles.filters}>
      <div className={styles.searchRow}>
        <input
          type="search"
          className={search.search}
          placeholder="חיפוש ערוץ"
          aria-label="חיפוש ערוץ"
          value={filter.query}
          onChange={(event) => onChange({ ...filter, query: event.target.value })}
        />
        <IconButton label="שינוי סדר הערוצים" variant="ghost" onClick={onReorder}>
          <ReorderIcon />
        </IconButton>
      </div>
      <div className={styles.chips} role="group" aria-label="סוג">
        {KINDS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={styles.chip}
            aria-pressed={filter.kind === id}
            onClick={() => onChange({ ...filter, kind: id })}
          >
            {label}
            {id === 'problems' && problems > 0 ? ` (${problems})` : ''}
          </button>
        ))}
      </div>
    </div>
  );
}
