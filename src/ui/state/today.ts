import { useEffect, useState } from 'react';
import { isoDate } from '../../core/jump/dates';

/** Heutiges Datum; springt um, wenn die App nach Mitternacht wieder nach vorne kommt. */
export function useToday(): string {
  const [today, setToday] = useState(() => isoDate(new Date()));
  useEffect(() => {
    const refresh = () => setToday(isoDate(new Date()));
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);
  return today;
}
