import { useEffect, useState } from 'react';
import { fetchAdminLog, fetchMessage, fetchSystem, fetchUses } from '../api/client';
import type { Screen } from './adminPlace';
import { logText } from './logText';
import { failuresText } from './systemText';

export type MoreLines = Partial<Record<Screen, string>>;

/**
 * What each screen under "more" has to say, in a line: asked as the admin area opens, so it is
 * there by the time it is looked for, and again whenever "more" is opened, over what is known.
 */
export function useMoreLines(token: string, isShown: boolean): MoreLines {
  const [lines, setLines] = useState<MoreLines>({});
  // Closing "more" is no reason to ask again.
  const [visits, setVisits] = useState(0);
  const [wasShown, setWasShown] = useState(isShown);
  if (isShown !== wasShown) {
    setWasShown(isShown);
    if (isShown) setVisits(visits + 1);
  }
  useEffect(() => {
    let isCurrent = true;
    const tell = (screen: Screen, line: Promise<string>) => {
      line
        .then((text) => isCurrent && setLines((known) => ({ ...known, [screen]: text })))
        .catch(() => isCurrent && setLines((known) => ({ [screen]: 'לא נטען', ...known })));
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
  }, [token, visits]);
  return lines;
}
