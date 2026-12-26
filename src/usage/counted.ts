import { isRecord } from '../../shared/isRecord';
import { dayOfUse, isUse, type Use } from '../../shared/usage';

/** What this device already counted today. */
export interface Counted {
  day: string;
  uses: Use[];
}

/** What was saved, or nothing counted when it is another day's or does not read. */
export function readCounted(raw: string | null, now: number): Counted {
  const day = dayOfUse(now);
  try {
    const saved: unknown = JSON.parse(raw ?? 'null');
    if (isRecord(saved) && saved.day === day && Array.isArray(saved.uses)) {
      return { day, uses: saved.uses.filter(isUse) };
    }
  } catch {
    // Read as nothing counted.
  }
  return { day, uses: [] };
}

/** Whether the browser asks sites not to follow its user: then nothing is counted. */
export const asksNotToCount = (browser: object) =>
  Reflect.get(browser, 'globalPrivacyControl') === true ||
  Reflect.get(browser, 'doNotTrack') === '1';
