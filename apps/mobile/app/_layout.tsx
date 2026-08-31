// Must be the first import: Hermes (React Native's JS engine) has no Web
// Crypto API, which @compagnon-meca/domain's generateId() (nanoid) needs.
// This patches global.crypto.getRandomValues before anything else runs.
import 'react-native-get-random-values';

import type { ThemePreference } from '@compagnon-meca/design-tokens';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AppTabBar } from '../src/components/AppTabBar';
import { MaintenanceBriefingGate } from '../src/components/MaintenanceBriefingGate';
import { TripAttributionGate } from '../src/components/TripAttributionGate';
import { ToastProvider } from '../src/components/ui/Toast';
import { RepositoryProvider } from '../src/data/repository-context';
import { bootstrapDatabase } from '../src/db/client';
import { loadThemePreference, ThemeProvider } from '../src/theme/theme-context';
import { TripTrackingProvider } from '../src/tracking/trip-tracker-context';
import { useThemeColors } from '../src/theme/useThemeColors';

import '../global.css';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  // Both halves of startup gate the first screen: the saved theme is
  // applied before anything paints, so the app doesn't flash light on a
  // device set to dark.
  const [startup, setStartup] = useState<{ themePreference: ThemePreference } | null>(null);
  const colors = useThemeColors();

  useEffect(() => {
    Promise.all([bootstrapDatabase(), loadThemePreference()])
      .then(([, themePreference]) => setStartup({ themePreference }))
      .catch((error: unknown) => {
        console.error('Failed to start the app', error);
      });
  }, []);

  if (!startup) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors['foreground-subtle']} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialPreference={startup.themePreference}>
        <QueryClientProvider client={queryClient}>
          <RepositoryProvider>
            {/* Le suivi des trajets est monté à la racine : une connexion
                Bluetooth arrive pendant qu'on regarde n'importe quel
                écran, ou aucun. */}
            <TripTrackingProvider>
              <ToastProvider>
                {/* "auto" reads the app's color scheme, which the theme
                  preference drives through NativeWind. */}
                <StatusBar style="auto" />
                {/* Every screen draws its own header — the maquette's are
                  part of the content (a rounded surface bleeding under
                  the status bar on a vehicle sheet, a plain title
                  elsewhere), which a stack header cannot express. */}
                <SafeAreaView className="flex-1 bg-background" edges={['top']}>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: colors.background },
                    }}
                  >
                    <Stack.Screen name="vehicles/new" options={{ presentation: 'modal' }} />
                    <Stack.Screen
                      name="vehicles/[vehicleId]/maintenance/new"
                      options={{ presentation: 'modal' }}
                    />
                    <Stack.Screen
                      name="vehicles/[vehicleId]/entretiens/planifier"
                      options={{ presentation: 'modal' }}
                    />
                  </Stack>
                </SafeAreaView>
                <AppTabBar />
                {/* Outside the stack: the summary is about the whole fleet,
                  not about whichever screen the app happened to open on. */}
                <MaintenanceBriefingGate />
                {/* Idem : « quel véhicule avez-vous utilisé ? » se pose au
                  retour dans l'application, pas sur un écran précis. */}
                <TripAttributionGate />
              </ToastProvider>
            </TripTrackingProvider>
          </RepositoryProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
