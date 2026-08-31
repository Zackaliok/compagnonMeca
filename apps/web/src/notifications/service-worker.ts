/**
 * Registering the service worker, once per page load.
 *
 * It is what actually shows a notification: `new Notification()` from a
 * page dies with the tab and is deprecated on Android outright, whereas
 * `registration.showNotification()` outlives the page and gives the
 * notification somewhere to be clicked back to.
 */
let registration: Promise<ServiceWorkerRegistration | null> | null = null;

export function notificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }

  // Memoised: two callers on the same load share one registration rather
  // than racing to install the same script twice.
  registration ??= navigator.serviceWorker
    // `updateViaCache: 'none'`: the browser re-fetches the worker itself
    // on every check rather than serving it from the HTTP cache, so a
    // deployed fix reaches an already-installed tab.
    .register('/sw.js', { scope: '/', updateViaCache: 'none' })
    .then((result) => result)
    .catch((error: unknown) => {
      // A blocked or unsupported registration (a browser in private mode,
      // an origin without HTTPS) is not an error the user can act on:
      // notifications simply stay off, and the settings screen says so.
      console.warn('Service worker registration failed', error);
      return null;
    });

  return registration;
}

/** Test seam: forget the memoised registration between cases. */
export function resetNotificationServiceWorker(): void {
  registration = null;
}
