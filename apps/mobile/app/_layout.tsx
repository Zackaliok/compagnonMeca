// Must be the first import: Hermes (React Native's JS engine) has no Web
// Crypto API, which @compagnon-meca/domain's generateId() (nanoid) needs.
// This patches global.crypto.getRandomValues before anything else runs.
import 'react-native-get-random-values';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bootstrapDatabase } from '../src/db/client';
import { RepositoryProvider } from '../src/data/repository-context';

import '../global.css';

export default function RootLayout() {
  const [isDbReady, setIsDbReady] = useState(false);
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    bootstrapDatabase()
      .then(() => setIsDbReady(true))
      .catch((error: unknown) => {
        console.error('Failed to initialize the database', error);
      });
  }, []);

  if (!isDbReady) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <RepositoryProvider>
          <Stack screenOptions={{ headerTitleAlign: 'center' }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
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
              name="vehicles/[vehicleId]/maintenance/new"
              options={{ title: 'Ajouter un entretien', presentation: 'modal' }}
            />
            <Stack.Screen
              name="vehicles/[vehicleId]/maintenance/[recordId]/edit"
              options={{ title: "Modifier l'entretien" }}
            />
            <Stack.Screen name="sauvegarde" options={{ title: 'Sauvegarde et export' }} />
          </Stack>
        </RepositoryProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
