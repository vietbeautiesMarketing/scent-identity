import { useEffect, useState } from 'react';
import { getDailyKey, getDailyNow } from '../engine/dailyOrder';

/** Today's Vietnam day key; re-renders when midnight passes while the game is open. */
export function useDayKey(): string {
  const [key, setKey] = useState(() => getDailyKey(getDailyNow()));
  useEffect(() => {
    const id = window.setInterval(() => setKey(getDailyKey(getDailyNow())), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return key;
}
