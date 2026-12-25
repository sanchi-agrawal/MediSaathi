import { useCallback, useEffect, useRef, useState } from 'react';

import { userMessage } from '@/api/errors';
import { waitForServer, type Health } from '@/api/health';

export type ServerPhase = 'checking' | 'waking' | 'ready' | 'offline';

export function useServerStatus() {
  const [phase, setPhase] = useState<ServerPhase>('checking');
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Each poll gets an id; results from an older poll (or after unmount) are ignored.
  const run = useRef(0);

  // Only sets state after an await, so it is safe to start from an effect.
  const poll = useCallback(async (id: number) => {
    try {
      const result = await waitForServer({ onWaiting: () => id === run.current && setPhase('waking') });
      if (id !== run.current) return;
      setHealth(result);
      setPhase('ready');
    } catch (e) {
      if (id !== run.current) return;
      setError(userMessage(e));
      setPhase('offline');
    }
  }, []);

  useEffect(() => {
    const counter = run;
    void poll(++counter.current);
    return () => {
      counter.current++;
    };
  }, [poll]);

  // Called from a button press.
  const retry = useCallback(() => {
    setPhase('checking');
    setError(null);
    void poll(++run.current);
  }, [poll]);

  return { phase, health, error, retry };
}
