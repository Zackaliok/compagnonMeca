'use client';

import type {
  AttachmentStorage,
  MaintenanceRecordRepository,
  MaintenanceReminderRepository,
  TechnicalInspectionRepository,
  VehicleRepository,
} from '@compagnon-meca/domain';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { DexieAttachmentStorage } from './dexie-attachment-storage';
import { createDb } from './dexie-db';
import { DexieMaintenanceRecordRepository } from './dexie-maintenance-record-repository';
import { DexieMaintenanceReminderRepository } from './dexie-maintenance-reminder-repository';
import { DexieTechnicalInspectionRepository } from './dexie-technical-inspection-repository';
import { DexieVehicleRepository } from './dexie-vehicle-repository';

export interface Repositories {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  maintenanceReminderRepository: MaintenanceReminderRepository;
  technicalInspectionRepository: TechnicalInspectionRepository;
  attachmentStorage: AttachmentStorage;
}

const RepositoryContext = createContext<Repositories | null>(null);

/**
 * Instantiates the Dexie-backed repositories once per app load. UI code
 * never imports Dexie directly — only `useRepositories()` — so swapping in
 * a remote backend later means changing this one provider.
 *
 * `dbName` is only for tests, so each render gets an isolated database
 * instead of sharing the one persistent browser database.
 */
export function RepositoryProvider({ children, dbName }: { children: ReactNode; dbName?: string }) {
  const repositories = useMemo<Repositories>(() => {
    const db = createDb(dbName);
    return {
      vehicleRepository: new DexieVehicleRepository(db),
      maintenanceRecordRepository: new DexieMaintenanceRecordRepository(db),
      maintenanceReminderRepository: new DexieMaintenanceReminderRepository(db),
      technicalInspectionRepository: new DexieTechnicalInspectionRepository(db),
      attachmentStorage: new DexieAttachmentStorage(db),
    };
  }, [dbName]);

  return <RepositoryContext.Provider value={repositories}>{children}</RepositoryContext.Provider>;
}

export function useRepositories(): Repositories {
  const repositories = useContext(RepositoryContext);
  if (!repositories) throw new Error('useRepositories must be used within a RepositoryProvider');
  return repositories;
}
