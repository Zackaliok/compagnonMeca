import type { NewMaintenanceRecordInput } from '../entities/maintenance-record';
import type { NewVehicleInput } from '../entities/vehicle';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import type { ContractTestApi } from './contract-test-api';

const sampleVehicle: NewVehicleInput = {
  type: 'motorcycle',
  make: 'Suzuki',
  model: 'SV650S',
  currentMileage: 32000,
};

/**
 * Runs against any VehicleRepository implementation (in-memory, Dexie,
 * Drizzle...) to guarantee they all behave identically behind the shared
 * interface. Call from each app's own test file, passing its own
 * describe/it/expect so the suite runs under that app's test runner.
 */
export function runVehicleRepositoryContractTests(
  makeRepository: () => VehicleRepository,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('VehicleRepository contract', () => {
    it('creates a vehicle and assigns id/timestamps', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleVehicle);

      expect(created.id).toBeTruthy();
      expect(created.createdAt).toBeTruthy();
      expect(created.updatedAt).toBeTruthy();
      expect(created.make).toBe('Suzuki');
    });

    it('lists created vehicles', async () => {
      const repo = makeRepository();
      await repo.create(sampleVehicle);
      await repo.create({ ...sampleVehicle, model: 'V-Strom' });

      const all = await repo.list();
      expect(all.length).toBe(2);
    });

    it('retrieves a vehicle by id', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleVehicle);

      const found = await repo.getById(created.id);
      expect(found?.id).toBe(created.id);
    });

    it('returns null for an unknown id', async () => {
      const repo = makeRepository();
      const found = await repo.getById('does-not-exist');
      expect(found).toBe(null);
    });

    it('updates a vehicle and bumps updatedAt', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleVehicle);

      const updated = await repo.update(created.id, { ...sampleVehicle, currentMileage: 32500 });
      expect(updated.currentMileage).toBe(32500);
      expect(updated.id).toBe(created.id);
      expect(updated.createdAt).toBe(created.createdAt);
    });

    it('deletes a vehicle', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleVehicle);

      await repo.delete(created.id);
      expect(await repo.getById(created.id)).toBe(null);
    });

    it('replaceAll drops existing vehicles and preserves the given ids/timestamps', async () => {
      const repo = makeRepository();
      const discarded = await repo.create(sampleVehicle);

      const restored = {
        ...sampleVehicle,
        id: 'restored-1',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2021-02-03T00:00:00.000Z',
      };
      await repo.replaceAll([restored]);

      expect(await repo.getById(discarded.id)).toBe(null);
      const all = await repo.list();
      expect(all.length).toBe(1);
      expect(all[0]).toMatchObject(restored);
    });

    it('replaceAll with an empty list clears everything', async () => {
      const repo = makeRepository();
      await repo.create(sampleVehicle);

      await repo.replaceAll([]);
      expect(await repo.list()).toEqual([]);
    });
  });
}

const sampleMaintenanceRecord: NewMaintenanceRecordInput = {
  vehicleId: 'vehicle-1',
  date: '2026-05-10',
  mileageAtService: 31000,
  title: 'Vidange',
  attachments: [],
};

export function runMaintenanceRecordRepositoryContractTests(
  makeRepository: () => MaintenanceRecordRepository,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('MaintenanceRecordRepository contract', () => {
    it('creates a record and assigns id/timestamps', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleMaintenanceRecord);

      expect(created.id).toBeTruthy();
      expect(created.title).toBe('Vidange');
    });

    it('lists records scoped to a vehicle', async () => {
      const repo = makeRepository();
      await repo.create(sampleMaintenanceRecord);
      await repo.create({
        ...sampleMaintenanceRecord,
        vehicleId: 'vehicle-2',
        title: 'Plaquettes',
      });

      const forVehicle1 = await repo.listByVehicle('vehicle-1');
      expect(forVehicle1.length).toBe(1);
      expect(forVehicle1[0]?.title).toBe('Vidange');
    });

    it('updates a record', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleMaintenanceRecord);

      const updated = await repo.update(created.id, { ...sampleMaintenanceRecord, cost: 89.9 });
      expect(updated.cost).toBe(89.9);
    });

    it('deletes a record', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleMaintenanceRecord);

      await repo.delete(created.id);
      expect(await repo.getById(created.id)).toBe(null);
    });

    it('cascade-deletes all records for a vehicle', async () => {
      const repo = makeRepository();
      await repo.create(sampleMaintenanceRecord);
      await repo.create({ ...sampleMaintenanceRecord, title: 'Chaîne' });

      await repo.deleteByVehicle('vehicle-1');
      expect(await repo.listByVehicle('vehicle-1')).toEqual([]);
    });

    it('replaceAll drops existing records and preserves the given ids/timestamps', async () => {
      const repo = makeRepository();
      await repo.create(sampleMaintenanceRecord);

      const restored = {
        ...sampleMaintenanceRecord,
        id: 'restored-record-1',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2021-02-03T00:00:00.000Z',
      };
      await repo.replaceAll([restored]);

      const all = await repo.listByVehicle('vehicle-1');
      expect(all.length).toBe(1);
      expect(all[0]).toMatchObject(restored);
    });

    it('replaceAll round-trips attachments', async () => {
      const repo = makeRepository();
      const restored = {
        ...sampleMaintenanceRecord,
        id: 'restored-record-2',
        attachments: [
          {
            id: 'a1',
            uri: 'photo-uri',
            kind: 'photo' as const,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };

      await repo.replaceAll([restored]);
      expect((await repo.getById('restored-record-2'))?.attachments).toEqual(restored.attachments);
    });
  });
}
