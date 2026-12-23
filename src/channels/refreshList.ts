import type { SavedList } from '../../shared/channels/savedList';

interface ListSources {
  /** The list itself, from the Worker. */
  saved: () => Promise<SavedList>;
  /** The copy published with the site: for when the Worker is down, or blocked by the browser. */
  published: () => Promise<SavedList>;
}

const isOlder = (list: SavedList, than: SavedList) => (list.savedAt ?? '') < (than.savedAt ?? '');

/**
 * Brings the list up to date and hands over each one worth showing. The Worker's answer
 * always wins; the published copy fills in at once on a first visit, and when the Worker does
 * not answer, unless what is shown is newer. False when there is still nothing to show.
 */
export async function refreshList(
  current: SavedList | null,
  sources: ListSources,
  onList: (list: SavedList) => void,
): Promise<boolean> {
  let shown = current;
  let hasSaved = false;
  const show = (list: SavedList) => {
    // Skipping identical data keeps channel objects stable, so playback is not restarted.
    if (JSON.stringify(list) !== JSON.stringify(shown)) onList(list);
    shown = list;
  };
  const read = async (source: () => Promise<SavedList>) => {
    const list = await source().catch(() => null);
    return list && list.channels.length > 0 ? list : null;
  };
  const showPublished = async () => {
    const copy = await read(sources.published);
    if (copy && !hasSaved && !(shown && isOlder(copy, shown))) show(copy);
  };

  const early = shown ? null : showPublished();
  const saved = await read(sources.saved);
  if (saved) {
    hasSaved = true;
    show(saved);
  } else {
    await (early ?? showPublished());
  }
  return shown !== null;
}
