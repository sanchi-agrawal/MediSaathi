// After a 429, keep the submit button disabled for a while so the user doesn't
// spend more of the server's shared sign-in attempts (30 per 15 minutes).
import { useEffect, useState } from 'react';

const COOLDOWN_SECONDS = 60;

export function useRateLimitCooldown() {
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (until === null) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= until) setUntil(null);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);

  const secondsLeft = until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
  return {
    coolingDown: secondsLeft > 0,
    secondsLeft,
    start: () => {
      const t = Date.now();
      setNow(t);
      setUntil(t + COOLDOWN_SECONDS * 1000);
    },
  };
}
