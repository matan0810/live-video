import { useState, type RefObject } from 'react';
import type { Channel } from '../channels';
import type { ChannelKind } from '../channels/channelKinds';
import { isCustomChannelId } from '../channels/customChannels';
import type { useChannelLists } from '../hooks/useChannelLists';
import { useCollapsedSections } from '../hooks/useCollapsedSections';
import { useI18n } from '../i18n/context';
import type { ListLayout } from '../listLayout';
import { AddChannelForm } from './AddChannelForm';
import { ChannelList } from './ChannelList';
import { ChannelSearch } from './ChannelSearch';
import { FoldAllIcon, PlusIcon } from './icons';
import { IconButton } from './IconButton';
import { ListTabs } from './ListTabs';
import styles from './ChannelPanel.module.css';

interface ChannelPanelProps {
  lists: ReturnType<typeof useChannelLists>;
  layout: ListLayout;
  activeChannelId: string | null;
  /** The active channel is shown, and does not play yet. */
  isWaiting: boolean;
  unavailableChannelIds: ReadonlySet<string>;
  favoriteIds: readonly string[];
  searchRef: RefObject<HTMLInputElement | null>;
  onSelect: (channelId: string) => void;
  onToggleFavorite: (channelId: string) => void;
  onRemove: (channelId: string) => void;
  onAdd: (channel: Channel, kind: ChannelKind) => void;
}

/** Beside the player: the tabs, the search, the channels and adding one of your own. */
export function ChannelPanel({ lists, searchRef, onAdd, ...list }: ChannelPanelProps) {
  const { t } = useI18n();
  const { tab, shownSections } = lists;
  const { isCollapsed, toggle, setAll } = useCollapsedSections();
  const [isAdding, setIsAdding] = useState(false);
  const isSearching = lists.searchQuery.trim() !== '';
  const isAllFolded = shownSections.every(isCollapsed);

  return (
    <>
      <div className={styles.top}>
        <ListTabs kind={tab} onChange={lists.changeTab} />
        {/* Every section is open while searching, so there is nothing to fold. */}
        {!isSearching && (
          <IconButton
            variant="ghost"
            label={isAllFolded ? t.expandAll : t.collapseAll}
            onClick={() => setAll(shownSections, !isAllFolded)}
          >
            <FoldAllIcon opens={isAllFolded} />
          </IconButton>
        )}
        <IconButton
          variant="ghost"
          label={t.addOwnChannel}
          isExpanded={isAdding}
          onClick={() => setIsAdding(!isAdding)}
        >
          <PlusIcon />
        </IconButton>
      </div>
      <ChannelSearch
        label={tab === 'radio' ? t.searchStations : t.searchChannels}
        query={lists.searchQuery}
        onChange={lists.setSearchQuery}
        onPickFirst={() => {
          const first = shownSections[0]?.channels[0];
          if (first) list.onSelect(first.id);
        }}
        inputRef={searchRef}
      />
      {isAdding && (
        <AddChannelForm defaultKind={tab} onAdd={onAdd} onClose={() => setIsAdding(false)} />
      )}
      <ChannelList
        {...list}
        sections={shownSections}
        isSearching={isSearching}
        isRemovable={isCustomChannelId}
        isCollapsed={isCollapsed}
        onToggleSection={toggle}
      />
    </>
  );
}
