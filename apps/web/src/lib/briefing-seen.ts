import type { IsoDate } from '@compagnon-meca/domain';

const STORAGE_KEY = 'compagnon-meca:briefing-seen-on';

/**
 * The day the launch summary was last dismissed.
 *
 * Once a day, not once a session: someone who keeps the app in a tab and
 * comes back to it four times an afternoon has already read it, and a
 * popup that reappears on every visit gets closed without being read —
 * which is exactly the failure mode a reminder cannot afford.
 */
export function briefingSeenOn(): IsoDate | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private browsing with storage denied: the popup shows every time,
    // which is the safe side to fail on.
    return null;
  }
}

export function rememberBriefingSeen(date: IsoDate): void {
  try {
    localStorage.setItem(STORAGE_KEY, date);
  } catch {
    // Nothing to do — it will simply be shown again.
  }
}
