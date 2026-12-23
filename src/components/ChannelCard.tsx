import type { Channel, ChannelLanguage } from '../channels';
import { displayName } from '../channels/displayName';
import { languageBadge } from '../channels/languageBadge';
import { shownLimits } from '../channels/shownLimits';
import { canPlayHevc } from '../device';
import { useI18n } from '../i18n/context';
import { ChannelLimits } from './ChannelLimits';
import { ChannelTile } from './ChannelTile';
import { IconButton } from './IconButton';
import { CloseIcon, StarIcon } from './icons';
import styles from './ChannelCard.module.css';

interface ChannelCardProps {
  channel: Channel;
  /** The language its section is named after, which its tag need not repeat. */
  sectionLanguage?: ChannelLanguage;
  isActive: boolean;
  isUnavailable: boolean;
  isFavorite: boolean;
  onSelect: (channelId: string) => void;
  onToggleFavorite: (channelId: string) => void;
  /** Provided only for channels the user may delete. */
  onRemove?: (channelId: string) => void;
}

export function ChannelCard({
  channel,
  sectionLanguage,
  isActive,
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
    <div className={styles.card} data-active={isActive} data-unavailable={isUnavailable}>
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
            isActive && <span className={styles.state}>{t.playingNow}</span>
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
        <IconButton
          variant="ghost"
          className={isFavorite ? styles.favorite : undefined}
          label={isFavorite ? t.removeFavorite(name) : t.addFavorite(name)}
          isPressed={isFavorite}
          onClick={() => onToggleFavorite(channel.id)}
        >
          <StarIcon isFilled={isFavorite} />
        </IconButton>
      </div>
    </div>
  );
}
