import { todayIsoDate, type IsoDate } from '@compagnon-meca/domain';
import { useEffect, useState } from 'react';

/**
 * Today's date, kept honest for a tab that stays open.
 *
 * Everything on the tableau de bord is relative to it — en retard, dans 3
 * jours — so a page left open overnight would keep saying "aujourd'hui"
 * about yesterday. Re-read whenever the tab comes back to the foreground,
 * which is when someone is about to look at it again.
 */
export function useToday(): IsoDate {
  const [today, setToday] = useState(todayIsoDate);

  useEffect(() => {
    const sync = () => setToday(todayIsoDate());
    // Also on mount: the server rendered its own date into the markup.
    sync();

    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  return today;
}
