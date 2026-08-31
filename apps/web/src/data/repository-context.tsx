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
import { createDb, type CompagnonMecaDb } from './dexie-db';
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
 * The database itself, for the one thing that is not fleet data: the
 * notification queue. Exposed separately rather than added to
 * `Repositories`, so UI code still cannot reach Dexie by accident — only
 * the notification adapter asks for it.
 */
const DbContext = createContext<CompagnonMecaDb | null>(null);

/**
 * Instantiates the Dexie-backed repositories once per app load. UI code
 * never imports Dexie directly — only `useRepositories()` — so swapping in
 * a remote backend later means changing this one provider.
 *
 * `dbName` is only for tests, so each render gets an isolated database
 * instead of sharing the one persistent browser database.
 */
export function RepositoryProvider({ children, dbName }: { children: ReactNode; dbName?: string }) {
  const db = useMemo(() => createDb(dbName), [dbName]);

  const repositories = useMemo<Repositories>(() => {
    return {
      vehicleRepository: new DexieVehicleRepository(db),
      maintenanceRecordRepository: new DexieMaintenanceRecordRepository(db),
      maintenanceReminderRepository: new DexieMaintenanceReminderRepository(db),
      technicalInspectionRepository: new DexieTechnicalInspectionRepository(db),
      attachmentStorage: new DexieAttachmentStorage(db),
    };
  }, [db]);

  return (
    <DbContext.Provider value={db}>
      <RepositoryContext.Provider value={repositories}>{children}</RepositoryContext.Provider>
    </DbContext.Provider>
  );
}

export function useRepositories(): Repositories {
  const repositories = useContext(RepositoryContext);
  if (!repositories) throw new Error('useRepositories must be used within a RepositoryProvider');
  return repositories;
}

export function useDb(): CompagnonMecaDb {
  const db = useContext(DbContext);
  if (!db) throw new Error('useDb must be used within a RepositoryProvider');
  return db;
}
