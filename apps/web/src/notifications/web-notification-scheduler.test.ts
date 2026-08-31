import { runNotificationSchedulerContractTests } from '@compagnon-meca/domain/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createDb } from '@/data/dexie-db';

import { WebNotificationScheduler } from './web-notification-scheduler';

/**
 * The adapter against the domain's contract suite, on `fake-indexeddb` —
 * the same arrangement as `dexie-repositories.test.ts`, and for the same
 * reason: it is the real Dexie table that is under test, not a stand-in.
 */

let counter = 0;
const nextScheduler = () => new WebNotificationScheduler(createDb(`notif-db-${counter++}`));

beforeEach(() => {
  // jsdom has neither, and `isSupported()` gates every method on them.
  vi.stubGlobal('Notification', {
    permission: 'granted' as NotificationPermission,
    requestPermission: () => Promise.resolve('granted' as NotificationPermission),
  });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {},
  });
});

runNotificationSchedulerContractTests(nextScheduler, { describe, it, expect });

describe('WebNotificationScheduler', () => {
  it('reads the browser permission, and maps "default" to undetermined', async () => {
    vi.stubGlobal('Notification', { permission: 'default' });
    expect(await nextScheduler().getPermission()).toBe('undetermined');

    vi.stubGlobal('Notification', { permission: 'denied' });
    expect(await nextScheduler().getPermission()).toBe('denied');

    vi.stubGlobal('Notification', { permission: 'granted' });
    expect(await nextScheduler().getPermission()).toBe('granted');
  });

  it('reports a browser without the Notification API as unsupported', async () => {
    vi.stubGlobal('Notification', undefined);
    // `'Notification' in window` is what the adapter checks, so the key
    // has to be gone rather than merely undefined.
    const original = Object.getOwnPropertyDescriptor(window, 'Notification');
    // @ts-expect-error deleting an optional global, on purpose
    delete window.Notification;

    const scheduler = nextScheduler();
    expect(scheduler.isSupported()).toBe(false);
    expect(await scheduler.getPermission()).toBe('unsupported');
    expect(await scheduler.listScheduled()).toEqual([]);

    if (original) Object.defineProperty(window, 'Notification', original);
  });

  it('keeps the whole notification, so showing it needs no second lookup', async () => {
    const db = createDb(`notif-db-${counter++}`);
    await new WebNotificationScheduler(db).schedule({
      key: 'maintenance:r1',
      channel: 'maintenance',
      title: 'Vidange moteur',
      body: 'Suzuki SV650S · à faire dans 3 jours',
      deliverAt: '2026-06-17T06:30:00.000Z',
      route: '/vehicles/v1',
    });

    const row = await db.notificationQueue.get('maintenance:r1');
    expect(row?.notification.title).toBe('Vidange moteur');
    expect(row?.notification.route).toBe('/vehicles/v1');
    expect(row?.deliverAt).toBe('2026-06-17T06:30:00.000Z');
  });
});
