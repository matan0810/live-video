import { API_URL } from '../api/client';
import type { Channel } from '../channels';
import { withChannelParam } from '../channels/channelLink';
import { isCustomChannelId } from '../channels/customChannels';
import { displayName } from '../channels/displayName';
import { useI18n } from '../i18n/context';
import type { OwnLinkOpener } from '../sources/ownLinkOpener';
import { FavoriteButton } from './FavoriteButton';
import { IconButton } from './IconButton';
import { GridIcon, LinkIcon } from './icons';
import { ReportButton } from './ReportButton';
import { ShareButton } from './ShareButton';

interface PlayerActionsProps {
  channel: Channel;
  /** False for radio, which has no picture to put in a grid. */
  canMultiView: boolean;
  onStartMultiView: () => void;
  isFavorite: boolean;
  onToggleFavorite: (channelId: string) => void;
  /** The window of a link of one's own; null for whoever cannot set one. */
  ownLink: OwnLinkOpener | null;
}

/**
 * The buttons under the video: the favourite star, multi-view, and for channels from the list (not the
 * viewer's own) report and share, and a link of one's own for whoever is signed in.
 */
export function PlayerActions({
  channel,
  canMultiView,
  onStartMultiView,
  isFavorite,
  onToggleFavorite,
  ownLink,
}: PlayerActionsProps) {
  const { t, language } = useI18n();
  return (
    <>
      <FavoriteButton
        name={displayName(channel, language)}
        isFavorite={isFavorite}
        onToggle={() => onToggleFavorite(channel.id)}
      />
      {canMultiView && (
        <IconButton label={t.multiView} onClick={onStartMultiView}>
          <GridIcon />
        </IconButton>
      )}
      {ownLink && (
        <IconButton label={t.ownLink} onClick={ownLink.open}>
          <LinkIcon />
        </IconButton>
      )}
      {!isCustomChannelId(channel.id) && (
        <>
          {API_URL && <ReportButton channel={channel} />}
          <ShareButton
            title={channel.name}
            url={withChannelParam(window.location.href, channel.id)}
          />
        </>
      )}
    </>
  );
}
