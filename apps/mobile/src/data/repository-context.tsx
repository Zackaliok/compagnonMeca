import type {
  AttachmentStorage,
  BluetoothDeviceLinkRepository,
  MaintenanceRecordRepository,
  MaintenanceReminderRepository,
  TechnicalInspectionRepository,
  TripRepository,
  VehicleRepository,
} from '@compagnon-meca/domain';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { db } from '../db/client';
import { DrizzleBluetoothDeviceLinkRepository } from './drizzle-bluetooth-device-link-repository';
import { DrizzleMaintenanceRecordRepository } from './drizzle-maintenance-record-repository';
import { DrizzleMaintenanceReminderRepository } from './drizzle-maintenance-reminder-repository';
import { DrizzleTechnicalInspectionRepository } from './drizzle-technical-inspection-repository';
import { DrizzleTripRepository } from './drizzle-trip-repository';
import { DrizzleVehicleRepository } from './drizzle-vehicle-repository';
import { FileSystemAttachmentStorage } from './file-system-attachment-storage';

export interface Repositories {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  maintenanceReminderRepository: MaintenanceReminderRepository;
  technicalInspectionRepository: TechnicalInspectionRepository;
  bluetoothDeviceLinkRepository: BluetoothDeviceLinkRepository;
  tripRepository: TripRepository;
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
      maintenanceReminderRepository: new DrizzleMaintenanceReminderRepository(db),
      technicalInspectionRepository: new DrizzleTechnicalInspectionRepository(db),
      bluetoothDeviceLinkRepository: new DrizzleBluetoothDeviceLinkRepository(db),
      tripRepository: new DrizzleTripRepository(db),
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
