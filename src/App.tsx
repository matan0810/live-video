import { useCallback, useMemo, useRef, useState } from 'react';
import type { CatalogChannel, Channel } from './channels';
import { shownChannels } from './channels/shownChannels';
import { startPicks } from './channels/startPicks';
import type { ChannelKind } from './channels/channelKinds';
import { AppHeader } from './components/AppHeader';
import { BigScreenBar } from './components/BigScreenBar';
import { ChannelPanel } from './components/ChannelPanel';
import { EmptyStage } from './components/EmptyStage';
import { PrivacyLink } from './privacy/PrivacyLink';
import { Stage } from './components/Stage';
import { useActiveChannel } from './hooks/useActiveChannel';
import { useChannelChoice } from './hooks/useChannelChoice';
import { useChannelLists } from './hooks/useChannelLists';
import { useChannelShortcuts } from './hooks/useChannelShortcuts';
import { useSettings } from './hooks/useSettings';
import { resumeMaxAgeMs } from './player/resumeSetting';
import { useCustomChannels } from './hooks/useCustomChannels';
import { useFavorites } from './hooks/useFavorites';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useUnavailableChannels } from './hooks/useUnavailableChannels';
import { useI18n } from './i18n/context';
import { MAX_CHANNELS_NARROW, MAX_CHANNELS_WIDE } from './multiview/multiView';
import { SiteMessageBar } from './message/SiteMessageBar';
import { usePersonalList } from './sources/usePersonalList';
import { useCounted } from './usage/useCounted';
import styles from './App.module.css';

interface AppProps {
  /** The site's channel list; never empty. */
  catalogChannels: readonly CatalogChannel[];
}

export function App({ catalogChannels }: AppProps) {
  const channels = usePersonalList(catalogChannels);
  const { t, language } = useI18n();
  const [activeChannelId, selectChannel] = useActiveChannel();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { customChannels, addCustomChannel, removeCustomChannel } = useCustomChannels();
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const settings = useSettings();
  const { isBigScreen, showsUnavailable } = settings;
  useCounted('visit', true);
  useCounted('big-screen', isBigScreen);
  const searchRef = useRef<HTMLInputElement>(null);
  const shown = useMemo(
    () => shownChannels(channels, showsUnavailable, activeChannelId),
    [channels, showsUnavailable, activeChannelId],
  );
  const lists = useChannelLists(shown, customChannels, favoriteIds, activeChannelId, t, language);
  const { orderedChannels, tab } = lists;
  const activeChannel = orderedChannels.find((channel) => channel.id === activeChannelId) ?? null;
  const maxTiles = useMediaQuery('(min-width: 600px)') ? MAX_CHANNELS_WIDE : MAX_CHANNELS_NARROW;
  const choice = useChannelChoice(orderedChannels, activeChannelId, selectChannel, maxTiles);
  const { chooseChannel } = choice;
  const { unavailableChannelIds, handleStatusChange } = useUnavailableChannels(orderedChannels);
  const tabChannels = lists.tabSections.flatMap((section) => section.channels);
  /** The open tab's channels, for the views that stand in for the list. */
  const guide = {
    tab,
    onTab: lists.changeTab,
    channels: tabChannels,
    unavailableChannelIds,
    onSelect: chooseChannel,
  };

  const handleAddChannel = (channel: Channel, kind: ChannelKind) => {
    addCustomChannel(channel);
    // The list goes to the kind the viewer chose for it, where the new one is listed.
    lists.changeTab(kind);
    chooseChannel(channel.id);
  };

  const handleRemoveChannel = (channelId: string) => {
    removeCustomChannel(channelId);
    if (favoriteIds.includes(channelId)) toggleFavorite(channelId);
    if (channelId === activeChannelId) selectChannel(null);
  };

  const toggleTheater = useCallback(() => setIsTheaterMode((current) => !current), []);
  useChannelShortcuts({
    channels: tabChannels,
    onChoose: chooseChannel,
    onStep: choice.selectByOffset,
    onToggleTheater: toggleTheater,
    onToggleTab: () => lists.changeTab(tab === 'tv' ? 'radio' : 'tv'),
    onToggleBigScreen: () => settings.onBigScreen(!isBigScreen),
    searchRef,
  });

  return (
    <div
      className={styles.app}
      data-big-screen={isBigScreen}
      data-watching={activeChannel !== null}
    >
      <AppHeader settings={settings} />
      <SiteMessageBar />

      <main className={styles.main} data-theater={isTheaterMode}>
        <section className={styles.stage} aria-label={t.player}>
          <Stage
            channels={orderedChannels}
            activeChannelId={activeChannelId}
            choice={choice}
            onSelect={selectChannel}
            onStatusChange={handleStatusChange}
            maxTiles={maxTiles}
            guide={guide}
            isListHidden={isTheaterMode || isBigScreen}
            isTheaterMode={isTheaterMode}
            onToggleTheater={toggleTheater}
            resumeMaxAgeMs={resumeMaxAgeMs(settings.resume)}
            favoriteIds={favoriteIds}
            onToggleFavorite={toggleFavorite}
            empty={
              <EmptyStage
                picks={startPicks(lists.tabSections, language, unavailableChannelIds)}
                onSelect={chooseChannel}
                startsFocused={isBigScreen}
              />
            }
          />
          {isBigScreen && !choice.multiView.view && (
            <BigScreenBar {...guide} activeChannelId={activeChannel?.id ?? null} />
          )}
        </section>

        <aside className={styles.sidebar}>
          <ChannelPanel
            lists={lists}
            layout={settings.listLayout}
            activeChannelId={choice.currentChannelId}
            isWaiting={choice.isWaiting}
            unavailableChannelIds={unavailableChannelIds}
            favoriteIds={favoriteIds}
            searchRef={searchRef}
            onSelect={chooseChannel}
            onToggleFavorite={toggleFavorite}
            onRemove={handleRemoveChannel}
            onAdd={handleAddChannel}
          />
        </aside>
      </main>

      <footer className={styles.footer}>
        <PrivacyLink />
      </footer>
    </div>
  );
}
