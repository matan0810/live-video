/**
 * Puts a copy of the channel list beside the built site (dist/channels.json), for viewers
 * whose browser blocks the Worker's address and for when it is down. The copy is made by the
 * deploy from the Worker's list; it is never committed.
 *
 * Usage: API_URL=https://… node scripts/publish-list.ts
 */
import { writeFile } from 'node:fs/promises';
import { fetchSavedList } from './savedList.ts';

const list = await fetchSavedList();
if (list.channels.length === 0) {
  // A Worker that was just set up: the first channels are added in the admin area.
  console.log('::warning::No channel list is saved yet; add channels in the admin area.');
} else {
  await writeFile(new URL('../dist/channels.json', import.meta.url), JSON.stringify(list));
  console.log(`Published a copy of the list: ${list.channels.length} channels.`);
}
