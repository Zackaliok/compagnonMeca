import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';

import { NOTIFICATION_ROUTE_FIELD, supportsNotifications } from './expo-notification-scheduler';

/**
 * Takes the user where a tapped notification pointed.
 *
 * Two cases, and they are genuinely different: the app was already
 * running (a listener fires), or the notification is what launched it
 * (there is no listener yet, and the response has to be asked for). Both
 * end on the same `push`, and both are guarded by a ref so a cold start
 * whose response also reaches the listener doesn't navigate twice.
 */
export function useNotificationRouting(): void {
  const router = useRouter();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!supportsNotifications()) return;

    const go = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;

      const { identifier, content } = response.notification.request;
      if (handled.current === identifier) return;

      const route = (content.data as Record<string, unknown> | null | undefined)?.[
        NOTIFICATION_ROUTE_FIELD
      ];
      if (typeof route !== 'string' || !route.startsWith('/')) return;

      handled.current = identifier;
      // `push`, not `replace`: the user is arriving from outside the app,
      // and the back gesture should leave him on the screen he would have
      // landed on had he opened it himself.
      router.push(route as never);
    };

    // The notification that woke the app, if that is how it started.
    Notifications.getLastNotificationResponseAsync()
      .then(go)
      .catch(() => {
        // Nothing to route to; the app opens on its usual screen.
      });

    const subscription = Notifications.addNotificationResponseReceivedListener(go);
    return () => subscription.remove();
  }, [router]);
}
