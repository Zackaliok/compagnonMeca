import { todayIsoDate, type IsoDate } from '@compagnon-meca/domain';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Today's date, kept honest across a night in the background.
 *
 * Everything on the tableau de bord is relative to it — en retard, dans 3
 * jours — and a phone app is rarely closed, only backgrounded. Re-read
 * when it comes back to the foreground, which is exactly when someone is
 * about to read those words again.
 */
export function useToday(): IsoDate {
  const [today, setToday] = useState(todayIsoDate);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(todayIsoDate());
    });
    return () => subscription.remove();
  }, []);

  return today;
}
