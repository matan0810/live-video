import { useEffect, useState } from 'react';
import type { MessageInput, SiteMessage } from '../../shared/siteMessage';
import { fetchMessage, removeMessage, saveMessage } from '../api/client';

/** The message to everyone as the admin sees it: undefined until it is known. */
export function useMessage(token: string) {
  const [message, setMessage] = useState<SiteMessage | null>();
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchMessage({ fresh: true })
      .then((now) => {
        if (!isCancelled) setMessage(now);
      })
      .catch(() => {
        if (!isCancelled) setError('ההודעה לא נטענה. רעננו את הדף.');
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  const run = (task: Promise<SiteMessage | null>) => {
    setIsBusy(true);
    setError(null);
    task
      .then(setMessage)
      .catch(() => setError('זה לא נשמר. נסו שוב.'))
      .finally(() => setIsBusy(false));
  };

  return {
    message,
    error,
    isBusy,
    show: (input: MessageInput) => run(saveMessage(token, input)),
    remove: () => run(removeMessage(token)),
  };
}
