import { Link, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColors } from '../theme/useThemeColors';

import { Icon, type IconName } from './ui/Icon';

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Accueil', icon: 'home' },
  { href: '/vehicles', label: 'Garage', icon: 'garage' },
  { href: '/calendrier', label: 'Agenda', icon: 'agenda' },
  { href: '/sauvegarde', label: 'Profil', icon: 'profile' },
];

/** The four roots the bar is shown on; every other screen is pushed over it. */
const ROOTS = new Set(TABS.map((tab) => tab.href));

export function isTabRoot(pathname: string): boolean {
  return ROOTS.has(pathname);
}

/**
 * The maquette's bottom bar, rendered by the root layout rather than by
 * an Expo Router `Tabs` navigator.
 *
 * Keeping the existing stack means every route and every `href` in the app
 * stays exactly where it was, and it matches the drawing more closely
 * anyway: the bar belongs to the four root screens and is simply absent
 * from a vehicle sheet or a form, which is awkward to express with a tab
 * navigator and trivial here.
 */
export function AppTabBar() {
  const pathname = usePathname();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  if (!isTabRoot(pathname)) return null;

  return (
    <View
      className="flex-row items-start justify-between border-t border-line bg-surface px-4 pt-2.5"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link key={tab.href} href={tab.href} asChild>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              className="w-16 items-center gap-1.5 pt-1.5"
            >
              <Icon name={tab.icon} color={active ? colors.accent : colors['foreground-subtle']} />
              <Text
                className={`text-[10px] font-semibold ${
                  active ? 'text-accent' : 'text-foreground-subtle'
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}
