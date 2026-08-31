'use client';

import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  runNotificationSync,
  setChannelEnabled,
  type NotificationChannelId,
  type NotificationPermission,
  type NotificationPreferences,
  type NotificationSyncResult,
} from '@compagnon-meca/domain';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useDb, useRepositories } from '@/data/repository-context';

import {
  readNotificationPreferences,
  storeNotificationPreferences,
} from './notification-preferences-storage';
import { flushDueNotifications, startNotificationRunner } from './notification-runner';
import { notificationServiceWorker } from './service-worker';
import { WebNotificationScheduler } from './web-notification-scheduler';

export interface NotificationState {
  preferences: NotificationPreferences;
  permission: NotificationPermission;
  isSupported: boolean;
  isLoading: boolean;
  /** Asks the browser, then turns the feature on if it said yes. */
  enable(): Promise<NotificationPermission>;
  disable(): Promise<void>;
  setChannel(channel: NotificationChannelId, enabled: boolean): Promise<void>;
  setTimeOfDay(timeOfDay: string): Promise<void>;
  setLeadDays(leadDays: number): Promise<void>;
  sync(): Promise<NotificationSyncResult>;
}

const NotificationContext = createContext<NotificationState | null>(null);

/**
 * Owns the notification settings, the scheduler and the runner.
 *
 * Mirrors apps/mobile/src/notifications/notification-context.tsx: same
 * state, same operations, same order of writes — only the platform
 * underneath differs.
 */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const repositories = useRepositories();
  const scheduler = useMemo(() => new WebNotificationScheduler(db), [db]);

  const [preferences, setPreferences] = useState(DEFAULT_NOTIFICATION_PREFERENCES);
  const [permission, setPermission] = useState<NotificationPermission>('undetermined');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    // Both reads happen here rather than during render: there is no
    // `localStorage` and no `Notification` on the server, and what they
    // say decides what the settings card shows.
    scheduler
      .getPermission()
      .then((current) => {
        if (cancelled) return;
        setPreferences(readNotificationPreferences());
        setPermission(current);
      })
      .catch(() => {
        if (!cancelled) setPermission('unsupported');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scheduler]);

  // The queue is drained by the tab, so the runner lives as long as it
  // does. Started unconditionally: it is a no-op on an empty queue, and
  // turning notifications off empties the queue.
  useEffect(() => startNotificationRunner(db), [db]);

  const sync = useCallback(
    async (next: NotificationPreferences = preferences) => {
      // Drain before re-planning, and in that order deliberately: a
      // rappel that came due while the browser was closed is still worth
      // showing, and the plan about to be computed no longer contains it
      // — its instant has passed, so the sync would simply cancel it.
      // Skipped when switching off, so the last act of disabling
      // notifications is never to fire one.
      if (next.enabled) {
        await flushDueNotifications(db).catch((error: unknown) => {
          console.warn('Could not flush the notification queue', error);
        });
      }
      return runNotificationSync({ scheduler, repositories, preferences: next });
    },
    [db, preferences, repositories, scheduler],
  );

  const apply = useCallback(
    async (next: NotificationPreferences) => {
      storeNotificationPreferences(next);
      setPreferences(next);
      await sync(next).catch(() => {
        // The preference is saved either way; the next load re-syncs.
      });
    },
    [sync],
  );

  const enable = useCallback(async () => {
    // The service worker has to exist before the first notification can
    // be shown, and registering it is also the honest moment to fail if
    // the browser refuses.
    await notificationServiceWorker();

    const granted = await scheduler.requestPermission();
    setPermission(granted);
    if (granted === 'granted') await apply({ ...preferences, enabled: true });
    return granted;
  }, [apply, preferences, scheduler]);

  const value = useMemo<NotificationState>(
    () => ({
      preferences,
      permission,
      isSupported: scheduler.isSupported(),
      isLoading,
      enable,
      disable: () => apply({ ...preferences, enabled: false }),
      setChannel: (channel, enabled) => apply(setChannelEnabled(preferences, channel, enabled)),
      setTimeOfDay: (timeOfDay) => apply({ ...preferences, timeOfDay }),
      setLeadDays: (leadDays) => apply({ ...preferences, leadDays }),
      sync: () => sync(),
    }),
    [apply, enable, isLoading, permission, preferences, scheduler, sync],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationState {
  const state = useContext(NotificationContext);
  if (!state) throw new Error('useNotifications must be used within a NotificationProvider');
  return state;
}
