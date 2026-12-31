import { useEffect, useState } from 'react';
import { fetchAdminLog, fetchMessage, fetchSystem, fetchUses } from '../api/client';
import type { Screen } from './adminPlace';
import { logText } from './logText';
import { failuresText } from './systemText';

export type MoreLines = Partial<Record<Screen, string>>;

/** What each screen under "more" has to say, in a line. One that did not answer says nothing. */
export function useMoreLines(token: string): MoreLines {
  const [lines, setLines] = useState<MoreLines>({});
  useEffect(() => {
    let isCurrent = true;
    const tell = (screen: Screen, line: Promise<string>) => {
      line
        .then((text) => isCurrent && setLines((known) => ({ ...known, [screen]: text })))
        .catch(() => undefined);
    };
    tell(
      'message',
      fetchMessage({ fresh: true }).then((message) => message?.he ?? 'אין הודעה מוצגת'),
    );
    tell(
      'uses',
      fetchUses(token).then((uses) => {
        const visits = uses.find(({ use }) => use === 'visit')?.week ?? 0;
        return `${visits.toLocaleString('he-IL')} כניסות בשבוע האחרון`;
      }),
    );
    tell(
      'system',
      fetchSystem(token).then(
        (system) =>
          `גרסה ${__APP_VERSION__}${system ? ` · תקלות בשרת: ${failuresText(system)}` : ''}`,
      ),
    );
    tell(
      'log',
      fetchAdminLog(token).then(([last]) => (last ? logText(last) : 'עוד לא נרשמו פעולות')),
    );
    return () => {
      isCurrent = false;
    };
  }, [token]);
  return lines;
}
