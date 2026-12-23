import { parseSavedList, type SavedList } from '../shared/channels/savedList.ts';

const TIMEOUT_MS = 15_000;

/** The site's list from the Worker at API_URL, checked. Fails when it cannot be read. */
export async function fetchSavedList(): Promise<SavedList> {
  const apiUrl = process.env.API_URL?.replace(/\/+$/, '');
  if (!apiUrl?.startsWith('https://')) {
    throw new Error('API_URL must be set to the https address of the Worker');
  }
  const response = await fetch(`${apiUrl}/channels`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`The Worker answered HTTP ${response.status}`);
  const list = parseSavedList(await response.json());
  if (!list) throw new Error('The Worker answered with a malformed channel list');
  return list;
}
