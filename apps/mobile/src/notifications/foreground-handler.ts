import * as Notifications from 'expo-notifications';

/**
 * What to do with a notification that fires while the app is open.
 *
 * Without a handler, both platforms silently swallow it — the user would
 * see a rappel only if he happened to have the app closed at 8h30, which
 * is the kind of "sometimes" that makes a feature untrustworthy. Shown as
 * a banner and kept in the tray, so it is still there when he comes back
 * to the phone.
 *
 * The badge is deliberately left alone: it would have to be cleared
 * somewhere, and an app that keeps a red 3 on its icon after the user has
 * read everything is worse than one with no badge at all.
 */
export function configureForegroundNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
  });
}
