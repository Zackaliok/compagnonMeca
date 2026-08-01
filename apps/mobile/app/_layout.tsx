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
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MaintenanceBriefingGate } from '../src/components/MaintenanceBriefingGate';
import { bootstrapDatabase } from '../src/db/client';
import { RepositoryProvider } from '../src/data/repository-context';
import { loadThemePreference, ThemeProvider } from '../src/theme/theme-context';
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
            {/* "auto" reads the app's color scheme, which the theme
                preference drives through NativeWind. */}
            <StatusBar style="auto" />
            <Stack
              screenOptions={{
                headerTitleAlign: 'center',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.foreground,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="calendrier" options={{ title: 'Calendrier' }} />
              <Stack.Screen name="vehicles/index" options={{ title: 'Ma flotte' }} />
              <Stack.Screen
                name="vehicles/new"
                options={{ title: 'Ajouter un véhicule', presentation: 'modal' }}
              />
              <Stack.Screen name="vehicles/[vehicleId]/index" options={{ title: 'Véhicule' }} />
              <Stack.Screen
                name="vehicles/[vehicleId]/edit"
                options={{ title: 'Modifier le véhicule' }}
              />
              <Stack.Screen
                name="vehicles/[vehicleId]/entretiens/planifier"
                options={{ title: 'Planifier un entretien', presentation: 'modal' }}
              />
              <Stack.Screen
                name="vehicles/[vehicleId]/maintenance/new"
                options={{ title: 'Ajouter un entretien', presentation: 'modal' }}
              />
              <Stack.Screen
                name="vehicles/[vehicleId]/maintenance/[recordId]/edit"
                options={{ title: "Modifier l'entretien" }}
              />
              <Stack.Screen name="sauvegarde" options={{ title: 'Réglages' }} />
            </Stack>
            {/* Outside the Stack: the summary is about the whole fleet,
                not about whichever screen the app happened to open on. */}
            <MaintenanceBriefingGate />
          </RepositoryProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
