'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';

import { MaintenanceBriefingGate } from '@/components/MaintenanceBriefingGate';
import { RepositoryProvider } from '@/data/repository-context';
import { NotificationProvider } from '@/notifications/notification-context';
import { DeviceThemeWatcher } from '@/theme/theme';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    // Asks the browser not to evict IndexedDB under storage pressure.
    // Best-effort: unsupported browsers, and the user can still say no.
    // There's no cloud backup in v1 (see ADR 0003), so this is the only
    // thing standing between the user and losing their maintenance
    // history to normal browser storage cleanup.
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <DeviceThemeWatcher />
      <RepositoryProvider>
        <NotificationProvider>
          <MaintenanceBriefingGate />
          {children}
        </NotificationProvider>
      </RepositoryProvider>
    </QueryClientProvider>
  );
}
