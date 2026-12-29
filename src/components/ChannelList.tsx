import type { Channel, ChannelGroup, ChannelLanguage } from '../channels';
import { areaParts } from '../channels/areaParts';
import { useI18n } from '../i18n/context';
import type { ListLayout } from '../listLayout';
import { ChannelCard } from './ChannelCard';
import styles from './ChannelList.module.css';

export interface ChannelSection {
  id: string;
  title: string;
  /** Catalog channels carry their group (TV or radio); the viewer's own have none. */
  channels: readonly (Channel & { group?: ChannelGroup })[];
  /** The language the section is named after, when it is one language's own. */
  language?: ChannelLanguage;
  /** Folded until the viewer opens it. */
  startsFolded?: boolean;
  /** Listed under a subheading for each area. */
  isByArea?: boolean;
}

interface ChannelListProps {
  sections: readonly ChannelSection[];
  layout: ListLayout;
  /** While searching, every section is open and an empty result says so. */
  isSearching?: boolean;
  activeChannelId: string | null;
  /** The active channel is shown, and does not play yet. */
  isWaiting: boolean;
  unavailableChannelIds: ReadonlySet<string>;
  favoriteIds: readonly string[];
  /** Tells whether the user may delete the given channel. */
  isRemovable: (channelId: string) => boolean;
  onSelect: (channelId: string) => void;
  onToggleFavorite: (channelId: string) => void;
  onRemove: (channelId: string) => void;
  isCollapsed: (section: ChannelSection) => boolean;
  onToggleSection: (section: ChannelSection) => void;
}

export function ChannelList({
  sections,
  layout,
  isSearching = false,
  activeChannelId,
  isWaiting,
  unavailableChannelIds,
  favoriteIds,
  isRemovable,
  onSelect,
  onToggleFavorite,
  onRemove,
  isCollapsed,
  onToggleSection,
}: ChannelListProps) {
  const { t } = useI18n();
  const cards = (channels: ChannelSection['channels'], language?: ChannelLanguage) => (
    <ul className={styles.grid} data-layout={layout}>
      {channels.map((channel) => (
        <li key={channel.id}>
          <ChannelCard
            channel={channel}
            layout={layout}
            sectionLanguage={language}
            isActive={channel.id === activeChannelId}
            isWaiting={isWaiting}
            isUnavailable={unavailableChannelIds.has(channel.id)}
            isFavorite={favoriteIds.includes(channel.id)}
            onSelect={onSelect}
            onToggleFavorite={onToggleFavorite}
            onRemove={isRemovable(channel.id) ? onRemove : undefined}
          />
        </li>
      ))}
    </ul>
  );
  return (
    <nav className={styles.list} aria-label={t.channels}>
      {isSearching && sections.length === 0 && <p className={styles.empty}>{t.noChannelFound}</p>}
      {sections.map((section) => {
        const isClosed = !isSearching && isCollapsed(section);
        return (
          <section key={section.id} className={styles.group}>
            <h2 className={styles.heading}>
              <button
                type="button"
                className={styles.toggle}
                aria-expanded={!isClosed}
                aria-controls={`section-${section.id}`}
                onClick={() => onToggleSection(section)}
              >
                <span className={styles.chevron} aria-hidden="true" />
                <span data-section-title>{section.title}</span>
                {isClosed && (
                  <span className={styles.count}>
                    {t.channelCount(section.channels.length)}
                    {!isWaiting &&
                      section.channels.some((channel) => channel.id === activeChannelId) && (
                        <span className={styles.playing}> · {t.playingInside}</span>
                      )}
                  </span>
                )}
              </button>
            </h2>
            <div id={`section-${section.id}`} className={styles.parts} hidden={isClosed}>
              {section.isByArea
                ? areaParts(section.channels).map(({ area, channels }) => (
                    <div key={area ?? 'none'} className={styles.group}>
                      <h3 className={styles.area}>{area ? t.areas[area] : t.noArea}</h3>
                      {cards(channels)}
                    </div>
                  ))
                : cards(section.channels, section.language)}
            </div>
          </section>
        );
      })}
    </nav>
  );
}
