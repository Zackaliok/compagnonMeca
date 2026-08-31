import type { AppNotification } from '@compagnon-meca/domain';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDb, type CompagnonMecaDb } from '@/data/dexie-db';

import {
  MISSED_NOTIFICATION_GRACE_MS,
  flushDueNotifications,
  startNotificationRunner,
} from './notification-runner';
import { resetNotificationServiceWorker } from './service-worker';

const showNotification = vi.fn(() => Promise.resolve());

function notification(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    key: 'maintenance:r1',
    channel: 'maintenance',
    title: 'Vidange moteur',
    body: 'Suzuki SV650S · en retard depuis le 12 août 2026',
    deliverAt: '2026-06-17T06:30:00.000Z',
    route: '/vehicles/v1',
    ...overrides,
  };
}

let counter = 0;
let db: CompagnonMecaDb;

async function queue(...notifications: AppNotification[]): Promise<void> {
  await db.notificationQueue.bulkPut(
    notifications.map((item) => ({
      key: item.key,
      digest: item.key,
      deliverAt: item.deliverAt,
      notification: item,
    })),
  );
}

beforeEach(() => {
  db = createDb(`runner-db-${counter++}`);
  showNotification.mockClear();
  resetNotificationServiceWorker();
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register: () => Promise.resolve({ showNotification }) },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('flushDueNotifications', () => {
  const now = new Date('2026-06-17T07:00:00.000Z');

  it('leaves a notification that is not due yet alone', async () => {
    await queue(notification({ deliverAt: '2026-06-18T06:30:00.000Z' }));

    expect(await flushDueNotifications(db, now)).toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
    expect(await db.notificationQueue.count()).toBe(1);
  });

  it('shows a due notification and takes it out of the queue', async () => {
    await queue(notification());

    const shown = await flushDueNotifications(db, now);

    expect(shown).toHaveLength(1);
    expect(showNotification).toHaveBeenCalledWith(
      'Vidange moteur',
      expect.objectContaining({
        body: 'Suzuki SV650S · en retard depuis le 12 août 2026',
        // Tagged by key: next week's rappel replaces this one in the tray
        // rather than stacking a second copy of the same sentence.
        tag: 'maintenance:r1',
        data: expect.objectContaining({ route: '/vehicles/v1' }),
      }),
    );
    expect(await db.notificationQueue.count()).toBe(0);
  });

  it('still shows one missed overnight — that is the whole point', async () => {
    await queue(notification({ deliverAt: '2026-06-17T06:30:00.000Z' }));

    const shown = await flushDueNotifications(db, new Date('2026-06-17T16:00:00.000Z'));

    expect(shown).toHaveLength(1);
  });

  it('drops one too old to mean anything, without showing it', async () => {
    await queue(notification());
    const muchLater = new Date(
      Date.parse('2026-06-17T06:30:00.000Z') + MISSED_NOTIFICATION_GRACE_MS + 60_000,
    );

    expect(await flushDueNotifications(db, muchLater)).toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
    // Gone either way: a stale row would fire on the next tab that opens.
    expect(await db.notificationQueue.count()).toBe(0);
  });

  it('keeps a notification queued when the browser refuses to show it', async () => {
    showNotification.mockRejectedValueOnce(new Error('permission revoked'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await queue(notification());

    expect(await flushDueNotifications(db, now)).toEqual([]);
    expect(await db.notificationQueue.count()).toBe(1);
  });

  it('handles several at once, and empties the queue of all of them', async () => {
    await queue(
      notification(),
      notification({ key: 'inspection:v1', deliverAt: '2026-06-17T06:31:00.000Z' }),
    );

    expect(await flushDueNotifications(db, now)).toHaveLength(2);
    expect(await db.notificationQueue.count()).toBe(0);
  });
});

describe('startNotificationRunner', () => {
  it('checks straight away and then on a timer, and stops when told', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-06-17T07:00:00.000Z'));
    await queue(notification());

    const stop = startNotificationRunner(db);
    await vi.advanceTimersByTimeAsync(10);
    expect(showNotification).toHaveBeenCalledTimes(1);

    await queue(notification({ key: 'inspection:v1' }));
    await vi.advanceTimersByTimeAsync(61_000);
    expect(showNotification).toHaveBeenCalledTimes(2);

    stop();
    await queue(notification({ key: 'maintenance:r2' }));
    await vi.advanceTimersByTimeAsync(61_000);
    expect(showNotification).toHaveBeenCalledTimes(2);
  });
});

describe('the missed-rappel window', () => {
  it('shows one that came due while the browser was closed, then leaves the queue clean', async () => {
    // The case the grace window exists for: due at 8h30, machine off,
    // opened at 9h. The sync that follows would have cancelled it — its
    // instant has passed — which is why the flush runs first.
    await queue(notification({ deliverAt: '2026-06-17T06:30:00.000Z' }));

    const shown = await flushDueNotifications(db, new Date('2026-06-17T07:00:00.000Z'));

    expect(shown.map((item) => item.key)).toEqual(['maintenance:r1']);
    expect(await db.notificationQueue.count()).toBe(0);
  });
});
