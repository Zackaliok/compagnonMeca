import type {
  AttachmentStorage,
  MaintenanceRecordRepository,
  VehicleRepository,
} from '@compagnon-meca/domain';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { db } from '../db/client';
import { DrizzleMaintenanceRecordRepository } from './drizzle-maintenance-record-repository';
import { DrizzleVehicleRepository } from './drizzle-vehicle-repository';
import { FileSystemAttachmentStorage } from './file-system-attachment-storage';

export interface Repositories {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  attachmentStorage: AttachmentStorage;
}

const RepositoryContext = createContext<Repositories | null>(null);

/**
 * Mirrors apps/web/src/data/repository-context.tsx: instantiates the
 * Drizzle-backed repositories once, so UI code only ever depends on the
 * domain interfaces via useRepositories().
 */
export function RepositoryProvider({ children }: { children: ReactNode }) {
  const repositories = useMemo<Repositories>(
    () => ({
      vehicleRepository: new DrizzleVehicleRepository(db),
      maintenanceRecordRepository: new DrizzleMaintenanceRecordRepository(db),
      attachmentStorage: new FileSystemAttachmentStorage(),
    }),
    [],
  );

  return <RepositoryContext.Provider value={repositories}>{children}</RepositoryContext.Provider>;
}

export function useRepositories(): Repositories {
  const repositories = useContext(RepositoryContext);
  if (!repositories) throw new Error('useRepositories must be used within a RepositoryProvider');
  return repositories;
}
