import type { AppNotification, NotificationScheduler } from '../notifications';
import { NOTIFICATION_CHANNEL_LIST, notificationDigest } from '../notifications';

import type { ContractTestApi } from './contract-test-api';

/**
 * Fixed once, not recomputed per call: two calls a millisecond apart
 * would otherwise produce two different digests for what the suite means
 * as the same notification. Far enough ahead that a real scheduler will
 * accept it.
 */
const DELIVER_AT = new Date(Date.now() + 3 * 86_400_000).toISOString();

function notification(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    key: 'maintenance:reminder-1',
    channel: 'maintenance',
    title: 'Vidange moteur',
    body: 'Suzuki SV650S · à faire dans 3 jours',
    deliverAt: DELIVER_AT,
    route: '/vehicles/v1',
    data: { vehicleId: 'v1' },
    threadKey: 'v1',
    ...overrides,
  };
}

/**
 * Runs against any NotificationScheduler implementation — the in-memory
 * fake, the expo-notifications adapter, the service-worker one — so that
 * the planner's assumptions hold identically behind the interface.
 *
 * The assumptions that matter: a key identifies a notification across
 * restarts, and the digest comes back exactly as it went in. Everything
 * the sync does rests on those two, and they are precisely what a
 * platform adapter can get wrong by dropping a payload field.
 *
 * Call from each app's own test file, passing its describe/it/expect.
 * Implementations that need permission granted first should hand back a
 * scheduler already in that state.
 */
export function runNotificationSchedulerContractTests(
  makeScheduler: () => NotificationScheduler,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('NotificationScheduler contract', () => {
    it('starts with an empty queue', async () => {
      const scheduler = makeScheduler();
      expect(await scheduler.listScheduled()).toEqual([]);
    });

    it('lists a scheduled notification by key, with its digest intact', async () => {
      const scheduler = makeScheduler();
      const wanted = notification();
      await scheduler.schedule(wanted);

      expect(await scheduler.listScheduled()).toEqual([
        { key: wanted.key, digest: notificationDigest(wanted) },
      ]);
    });

    it('replaces rather than duplicates when the same key is scheduled twice', async () => {
      const scheduler = makeScheduler();
      await scheduler.schedule(notification());
      await scheduler.schedule(notification({ title: 'Vidange moteur et filtre' }));

      const pending = await scheduler.listScheduled();
      expect(pending).toHaveLength(1);
      expect(pending[0]?.digest).toBe(
        notificationDigest(notification({ title: 'Vidange moteur et filtre' })),
      );
    });

    it('keeps notifications with different keys apart', async () => {
      const scheduler = makeScheduler();
      await scheduler.schedule(notification());
      await scheduler.schedule(notification({ key: 'inspection:v1', channel: 'inspection' }));

      const keys = (await scheduler.listScheduled()).map((ref) => ref.key).sort();
      expect(keys).toEqual(['inspection:v1', 'maintenance:reminder-1']);
    });

    it('cancels one without touching the others', async () => {
      const scheduler = makeScheduler();
      await scheduler.schedule(notification());
      await scheduler.schedule(notification({ key: 'inspection:v1', channel: 'inspection' }));
      await scheduler.cancel('maintenance:reminder-1');

      const keys = (await scheduler.listScheduled()).map((ref) => ref.key);
      expect(keys).toEqual(['inspection:v1']);
    });

    it('ignores cancelling something that is not pending', async () => {
      const scheduler = makeScheduler();
      await scheduler.schedule(notification());
      await scheduler.cancel('maintenance:never-scheduled');

      expect(await scheduler.listScheduled()).toHaveLength(1);
    });

    it('empties the queue on cancelAll', async () => {
      const scheduler = makeScheduler();
      await scheduler.schedule(notification());
      await scheduler.schedule(notification({ key: 'inspection:v1', channel: 'inspection' }));
      await scheduler.cancelAll();

      expect(await scheduler.listScheduled()).toEqual([]);
    });

    it('accepts the channel catalogue', async () => {
      const scheduler = makeScheduler();
      await scheduler.configureChannels(NOTIFICATION_CHANNEL_LIST);
      // Nothing to assert beyond "it did not throw": on iOS and on the web
      // this is a no-op, and only Android has channels to show for it.
      expect(await scheduler.listScheduled()).toEqual([]);
    });
  });
}
