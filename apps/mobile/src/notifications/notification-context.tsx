import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  runNotificationSync,
  setChannelEnabled,
  type NotificationChannelId,
  type NotificationPermission,
  type NotificationPreferences,
  type NotificationSyncResult,
} from '@compagnon-meca/domain';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { useRepositories } from '../data/repository-context';

import { ExpoNotificationScheduler } from './expo-notification-scheduler';
import {
  readNotificationPreferences,
  storeNotificationPreferences,
} from './notification-preferences-storage';

export interface NotificationState {
  preferences: NotificationPreferences;
  permission: NotificationPermission;
  /** False on a platform that cannot schedule anything — see the settings copy. */
  isSupported: boolean;
  /** Still reading the saved preferences: the settings row shows nothing yet. */
  isLoading: boolean;
  /**
   * Asks the OS, then turns the feature on if the user agreed. Returns
   * what the OS answered, so the caller can explain a refusal.
   */
  enable(): Promise<NotificationPermission>;
  disable(): Promise<void>;
  setChannel(channel: NotificationChannelId, enabled: boolean): Promise<void>;
  setTimeOfDay(timeOfDay: string): Promise<void>;
  setLeadDays(leadDays: number): Promise<void>;
  /** Re-reads the fleet and rewrites the OS queue. Idempotent. */
  sync(): Promise<NotificationSyncResult>;
}

const NotificationContext = createContext<NotificationState | null>(null);

/**
 * Owns the notification settings and the one scheduler instance.
 *
 * Every change goes through here rather than through a screen, because
 * three different things have to agree afterwards: what is stored, what
 * the OS has queued, and what the settings screen is showing.
 */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const repositories = useRepositories();
  const scheduler = useMemo(() => new ExpoNotificationScheduler(), []);

  const [preferences, setPreferences] = useState(DEFAULT_NOTIFICATION_PREFERENCES);
  const [permission, setPermission] = useState<NotificationPermission>('undetermined');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([readNotificationPreferences(), scheduler.getPermission()])
      .then(([stored, current]) => {
        if (cancelled) return;
        setPreferences(stored);
        setPermission(current);
      })
      .catch(() => {
        // Defaults are already in state, and they are silent.
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scheduler]);

  const sync = useCallback(
    (next: NotificationPreferences = preferences) =>
      runNotificationSync({ scheduler, repositories, preferences: next }),
    [preferences, repositories, scheduler],
  );

  /** Store, apply, and rewrite the queue — in that order, so a crash leaves the two agreeing. */
  const apply = useCallback(
    async (next: NotificationPreferences) => {
      await storeNotificationPreferences(next);
      setPreferences(next);
      await sync(next).catch(() => {
        // The preference is saved either way; the next launch re-syncs.
      });
    },
    [sync],
  );

  const enable = useCallback(async () => {
    // The OS prompt is a one-shot on both platforms: only ever from a tap.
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
