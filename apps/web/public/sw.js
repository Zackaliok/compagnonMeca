/**
 * compagnonMeca — service worker.
 *
 * Two jobs, and deliberately no third: it does not cache the app, does
 * not intercept `fetch`, and stores nothing. Adding an offline cache here
 * would be a separate decision with its own failure modes (a stale build
 * served after a deploy), and this file exists only so notifications can
 * be shown and acted upon.
 *
 *   1. `notificationclick` — take the user where the notification pointed,
 *      reusing the tab he already has open rather than piling up a new
 *      one every morning.
 *   2. `push` — render a notification pushed by a server.
 *
 * The second one has nothing to push to it today: the application stores
 * everything locally and has no backend (ADR 0003), so its reminders are
 * scheduled by the page itself. The handler is here because it is the
 * whole of the client side of Web Push: the day there is a server, it
 * sends the same JSON shape and this already works. See ADR 0014.
 */

self.addEventListener('install', () => {
  // Take over straight away rather than waiting for every tab to close:
  // there is no cached app to invalidate, so nothing can go stale.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    // A push whose body is not our JSON: better a bare notification than
    // a service worker that throws and shows the browser's own
    // "site updated in the background" placeholder.
  }

  const title = payload.title || 'compagnonMeca';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || '',
      tag: payload.key || undefined,
      data: { route: payload.route || '/', key: payload.key || null },
      badge: '/icons/notification-badge.svg',
      icon: '/icons/notification.svg',
      renotify: Boolean(payload.key),
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const route = (event.notification.data && event.notification.data.route) || '/';
  const target = new URL(route, self.location.origin);

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        // Same origin and already open: navigate it and bring it forward,
        // rather than opening a second copy of the app beside it.
        if (new URL(client.url).origin === target.origin && 'focus' in client) {
          return client.navigate
            ? client.navigate(target.href).then((c) => c && c.focus())
            : client.focus();
        }
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
