import { useCallback, useRef, useState } from 'react';
import { checkStream, type StreamCheck } from './checkStream';

export type StreamCheckState = StreamCheck | 'checking';

/** A whole list at once would time out links that are fine. */
const AT_ONCE = 8;

/** Runs stream checks and remembers the latest result per address. */
export function useStreamChecks() {
  const [results, setResults] = useState<ReadonlyMap<string, StreamCheckState>>(() => new Map());

  const queue = useRef<string[]>([]);
  const running = useRef(0);

  const check = useCallback((urls: readonly string[]) => {
    const setResult = (url: string, state: StreamCheckState) =>
      setResults((current) => new Map(current).set(url, state));

    const next = () => {
      while (running.current < AT_ONCE) {
        const url = queue.current.shift();
        if (url === undefined) return;
        running.current += 1;
        void checkStream(url).then((result) => {
          setResult(url, result);
          running.current -= 1;
          next();
        });
      }
    };

    for (const url of urls) {
      setResult(url, 'checking');
      if (!queue.current.includes(url)) queue.current.push(url);
    }
    next();
  }, []);

  return { results, check };
}
