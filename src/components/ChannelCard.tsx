import type { Channel, ChannelLanguage } from '../channels';
import { displayName } from '../channels/displayName';
import { languageBadge } from '../channels/languageBadge';
import { shownLimits } from '../channels/shownLimits';
import { canPlayHevc } from '../device';
import { useI18n } from '../i18n/context';
import type { ListLayout } from '../listLayout';
import { ChannelLimits } from './ChannelLimits';
import { ChannelTile } from './ChannelTile';
import { FavoriteButton } from './FavoriteButton';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';
import styles from './ChannelCard.module.css';

interface ChannelCardProps {
  channel: Channel;
  layout: ListLayout;
  /** The language its section is named after, which its tag need not repeat. */
  sectionLanguage?: ChannelLanguage;
  isActive: boolean;
  /** Nothing plays yet, so the active channel does not say it does. */
  isWaiting: boolean;
  isUnavailable: boolean;
  isFavorite: boolean;
  onSelect: (channelId: string) => void;
  onToggleFavorite: (channelId: string) => void;
  /** Provided only for channels the user may delete. */
  onRemove?: (channelId: string) => void;
}

export function ChannelCard({
  channel,
  layout,
  sectionLanguage,
  isActive,
  isWaiting,
  isUnavailable,
  isFavorite,
  onSelect,
  onToggleFavorite,
  onRemove,
}: ChannelCardProps) {
  const { t, language } = useI18n();
  const name = displayName(channel, language);
  // Only what concerns this viewer; otherwise the card reads as usual ("playing now").
  const limits = shownLimits(channel.limits ?? [], { canPlayHevc: canPlayHevc() });
  return (
    <div
      className={styles.card}
      data-layout={layout}
      data-active={isActive}
      data-unavailable={isUnavailable}
    >
      <button
        type="button"
        className={styles.select}
        aria-pressed={isActive}
        onClick={() => onSelect(channel.id)}
      >
        <ChannelTile
          channel={channel}
          badge={languageBadge(channel, sectionLanguage)}
          className={styles.tile}
        />
        <span className={styles.text}>
          <span className={styles.name}>
            <bdi>{name}</bdi>
          </span>
          {isUnavailable ? (
            <span className={styles.state}>{t.unavailable}</span>
          ) : limits.length > 0 ? (
            <ChannelLimits limits={limits} />
          ) : (
            isActive && !isWaiting && <span className={styles.state}>{t.playingNow}</span>
          )}
        </span>
      </button>

      <div className={styles.actions}>
        {onRemove && (
          <IconButton
            variant="ghost"
            label={t.removeChannel(name)}
            onClick={() => onRemove(channel.id)}
          >
            <CloseIcon />
          </IconButton>
        )}
        <FavoriteButton
          variant="ghost"
          name={name}
          isFavorite={isFavorite}
          onToggle={() => onToggleFavorite(channel.id)}
        />
      </div>
    </div>
  );
}
