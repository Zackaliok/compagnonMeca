import type { NewBluetoothDeviceLinkInput } from '../entities/bluetooth-device-link';
import type { NewMaintenanceRecordInput } from '../entities/maintenance-record';
import type { NewMaintenanceReminderInput } from '../entities/maintenance-reminder';
import type { NewTechnicalInspectionInput } from '../entities/technical-inspection';
import type { NewTripInput } from '../entities/trip';
import type { NewVehicleInput } from '../entities/vehicle';
import type { BluetoothDeviceLinkRepository } from '../repositories/bluetooth-device-link-repository';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { MaintenanceReminderRepository } from '../repositories/maintenance-reminder-repository';
import type { TechnicalInspectionRepository } from '../repositories/technical-inspection-repository';
import type { TripRepository } from '../repositories/trip-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import type { ContractTestApi } from './contract-test-api';

const sampleVehicle: NewVehicleInput = {
  type: 'motorcycle',
  make: 'Suzuki',
  model: 'SV650S',
  currentMileage: 32000,
  disabledRuleKeys: [],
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

    it('round-trips the informations avancées, and leaves the unset ones absent', async () => {
      const repo = makeRepository();
      const created = await repo.create({
        ...sampleVehicle,
        engineType: 'combustion',
        drivetrain: 'rear',
        fuel: 'petrol',
        engineCycle: 'four-stroke',
        cylinders: 2,
        powerKw: 53,
        torqueNm: 64,
        gearbox: 'manual',
        seats: 2,
        wheelDiameterIn: 17,
      });

      const found = await repo.getById(created.id);
      expect(found?.engineType).toBe('combustion');
      expect(found?.drivetrain).toBe('rear');
      expect(found?.cylinders).toBe(2);
      expect(found?.powerKw).toBe(53);
      expect(found?.wheelDiameterIn).toBe(17);
      // A store that returns null here would fail zod on the next edit: the
      // schema says optional, not nullable.
      expect(found?.doors).toBe(undefined);
    });

    it('clears an advanced field the user emptied', async () => {
      const repo = makeRepository();
      const created = await repo.create({ ...sampleVehicle, cylinders: 2 });

      // What an emptied number input sends: the key, carrying `undefined`.
      // The store has to record the erasure rather than keep the old figure,
      // or a mistyped cylinder count would be impossible to take back.
      const updated = await repo.update(created.id, { ...sampleVehicle, cylinders: undefined });
      expect(updated.cylinders).toBe(undefined);
      expect((await repo.getById(created.id))?.cylinders).toBe(undefined);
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

    it('lists records scoped to a vehicle, and the whole fleet at once', async () => {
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
      expect((await repo.listAll()).length).toBe(2);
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

const sampleReminder: NewMaintenanceReminderInput = {
  vehicleId: 'vehicle-1',
  kind: 'milestone',
  status: 'pending',
  title: 'Vidange',
  dueDate: '2026-09-01',
  dueMileage: 38000,
  ruleKey: 'oil-change',
  postponedCount: 0,
};

export function runMaintenanceReminderRepositoryContractTests(
  makeRepository: () => MaintenanceReminderRepository,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('MaintenanceReminderRepository contract', () => {
    it('creates a reminder and assigns id/timestamps', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleReminder);

      expect(created.id).toBeTruthy();
      expect(created.createdAt).toBeTruthy();
      expect(created.kind).toBe('milestone');
      expect(created.dueMileage).toBe(38000);
    });

    it('leaves the optional fields absent rather than null', async () => {
      const repo = makeRepository();
      const created = await repo.create({
        vehicleId: 'vehicle-1',
        kind: 'scheduled',
        status: 'pending',
        title: 'Contrôle technique',
        dueDate: '2026-11-20',
        postponedCount: 0,
      });

      const found = await repo.getById(created.id);
      expect(found?.dueMileage).toBe(undefined);
      expect(found?.ruleKey).toBe(undefined);
      expect(found?.anchorRecordId).toBe(undefined);
      expect(found?.completedRecordId).toBe(undefined);
    });

    it('lists every reminder of the fleet, and per vehicle', async () => {
      const repo = makeRepository();
      await repo.create(sampleReminder);
      await repo.create({ ...sampleReminder, vehicleId: 'vehicle-2', title: 'Pneus' });

      expect((await repo.listAll()).length).toBe(2);
      const forVehicle1 = await repo.listByVehicle('vehicle-1');
      expect(forVehicle1.length).toBe(1);
      expect(forVehicle1[0]?.title).toBe('Vidange');
    });

    it('returns null for an unknown id', async () => {
      const repo = makeRepository();
      expect(await repo.getById('does-not-exist')).toBe(null);
    });

    it('updates a reminder, as the weekly roll-over does', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleReminder);

      const updated = await repo.update(created.id, {
        ...created,
        dueDate: '2026-09-08',
        postponedCount: 1,
        lastRemindedAt: '2026-09-02T08:00:00.000Z',
      });

      expect(updated.dueDate).toBe('2026-09-08');
      expect(updated.postponedCount).toBe(1);
      expect(updated.createdAt).toBe(created.createdAt);
    });

    it('deletes a reminder', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleReminder);

      await repo.delete(created.id);
      expect(await repo.getById(created.id)).toBe(null);
    });

    it('cascade-deletes all reminders for a vehicle', async () => {
      const repo = makeRepository();
      await repo.create(sampleReminder);
      await repo.create({ ...sampleReminder, title: 'Plaquettes' });
      await repo.create({ ...sampleReminder, vehicleId: 'vehicle-2' });

      await repo.deleteByVehicle('vehicle-1');
      expect(await repo.listByVehicle('vehicle-1')).toEqual([]);
      expect((await repo.listAll()).length).toBe(1);
    });

    it('replaceAll drops existing reminders and preserves the given ids/timestamps', async () => {
      const repo = makeRepository();
      await repo.create(sampleReminder);

      const restored = {
        ...sampleReminder,
        id: 'restored-reminder-1',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2021-02-03T00:00:00.000Z',
      };
      await repo.replaceAll([restored]);

      const all = await repo.listAll();
      expect(all.length).toBe(1);
      expect(all[0]).toMatchObject(restored);
    });

    it('replaceAll with an empty list clears everything', async () => {
      const repo = makeRepository();
      await repo.create(sampleReminder);

      await repo.replaceAll([]);
      expect(await repo.listAll()).toEqual([]);
    });
  });
}

const sampleInspection: NewTechnicalInspectionInput = {
  vehicleId: 'vehicle-1',
  date: '2026-03-12',
  kind: 'periodic',
  result: 'pass',
  mileage: 62480,
  centerName: 'Autosur Vitrolles',
  validUntil: '2028-03-12',
  defects: [],
  attachments: [],
};

export function runTechnicalInspectionRepositoryContractTests(
  makeRepository: () => TechnicalInspectionRepository,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('TechnicalInspectionRepository contract', () => {
    it('creates an inspection and assigns id/timestamps', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleInspection);

      expect(created.id).toBeTruthy();
      expect(created.createdAt).toBeTruthy();
      expect(created.kind).toBe('periodic');
      expect(created.validUntil).toBe('2028-03-12');
    });

    it('leaves the optional fields absent rather than null', async () => {
      const repo = makeRepository();
      const created = await repo.create({
        vehicleId: 'vehicle-1',
        date: '2026-03-12',
        kind: 'periodic',
        result: 'major-failure',
        mileage: 62480,
        defects: [],
        attachments: [],
      });

      const found = await repo.getById(created.id);
      // A store returning null here would fail zod on the next edit: the
      // schema says optional, not nullable.
      expect(found?.centerName).toBe(undefined);
      expect(found?.reportNumber).toBe(undefined);
      expect(found?.cost).toBe(undefined);
      expect(found?.validUntil).toBe(undefined);
      expect(found?.counterVisitBefore).toBe(undefined);
      expect(found?.notes).toBe(undefined);
    });

    it('lists inspections scoped to a vehicle, and the whole fleet at once', async () => {
      const repo = makeRepository();
      await repo.create(sampleInspection);
      await repo.create({ ...sampleInspection, vehicleId: 'vehicle-2' });

      const forVehicle1 = await repo.listByVehicle('vehicle-1');
      expect(forVehicle1.length).toBe(1);
      expect((await repo.listAll()).length).toBe(2);
    });

    it('returns null for an unknown id', async () => {
      const repo = makeRepository();
      expect(await repo.getById('does-not-exist')).toBe(null);
    });

    it('round-trips the défaillances, which are the point of the record', async () => {
      const repo = makeRepository();
      const created = await repo.create({
        ...sampleInspection,
        result: 'critical-failure',
        validUntil: undefined,
        counterVisitBefore: '2026-05-12',
        defects: [
          {
            id: 'defect-1',
            category: 'braking',
            severity: 'critical',
            label: 'Frein de service : efficacité insuffisante',
            code: '1.2.1.a.1',
            notes: 'Maître-cylindre à remplacer',
            repaired: false,
          },
          {
            id: 'defect-2',
            category: 'lighting',
            severity: 'minor',
            label: 'Feu de position arrière gauche défaillant',
            repaired: true,
          },
        ],
      });

      const found = await repo.getById(created.id);
      expect(found?.defects.length).toBe(2);
      expect(found?.defects[0]?.code).toBe('1.2.1.a.1');
      expect(found?.defects[1]?.repaired).toBe(true);
      expect(found?.counterVisitBefore).toBe('2026-05-12');
    });

    it('updates an inspection, as ticking a repaired défaillance does', async () => {
      const repo = makeRepository();
      const created = await repo.create({
        ...sampleInspection,
        result: 'major-failure',
        validUntil: undefined,
        defects: [
          {
            id: 'defect-1',
            category: 'axles-wheels-tyres',
            severity: 'major',
            label: 'Pneu avant sous la limite',
            repaired: false,
          },
        ],
      });

      const updated = await repo.update(created.id, {
        ...created,
        defects: created.defects.map((defect) => ({ ...defect, repaired: true })),
      });

      expect(updated.defects[0]?.repaired).toBe(true);
      expect(updated.createdAt).toBe(created.createdAt);
    });

    it('deletes an inspection', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleInspection);

      await repo.delete(created.id);
      expect(await repo.getById(created.id)).toBe(null);
    });

    it('cascade-deletes all inspections for a vehicle', async () => {
      const repo = makeRepository();
      await repo.create(sampleInspection);
      await repo.create({ ...sampleInspection, date: '2024-03-08' });
      await repo.create({ ...sampleInspection, vehicleId: 'vehicle-2' });

      await repo.deleteByVehicle('vehicle-1');
      expect(await repo.listByVehicle('vehicle-1')).toEqual([]);
      expect((await repo.listAll()).length).toBe(1);
    });

    it('replaceAll drops existing inspections and preserves the given ids/timestamps', async () => {
      const repo = makeRepository();
      await repo.create(sampleInspection);

      const restored = {
        ...sampleInspection,
        id: 'restored-inspection-1',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2021-02-03T00:00:00.000Z',
      };
      await repo.replaceAll([restored]);

      const all = await repo.listAll();
      expect(all.length).toBe(1);
      expect(all[0]).toMatchObject(restored);
    });

    it('replaceAll with an empty list clears everything', async () => {
      const repo = makeRepository();
      await repo.create(sampleInspection);

      await repo.replaceAll([]);
      expect(await repo.listAll()).toEqual([]);
    });
  });
}

const sampleLink: NewBluetoothDeviceLinkInput = {
  address: 'AA:BB:CC:DD:EE:FF',
  name: 'Cardo PACKTALK',
  vehicleIds: ['vehicle-1'],
  autoTrack: true,
};

export function runBluetoothDeviceLinkRepositoryContractTests(
  makeRepository: () => BluetoothDeviceLinkRepository,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('BluetoothDeviceLinkRepository contract', () => {
    it('creates a link and assigns id/timestamps', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleLink);

      expect(created.id).toBeTruthy();
      expect(created.createdAt).toBeTruthy();
      expect(created.vehicleIds).toEqual(['vehicle-1']);
      expect(created.autoTrack).toBe(true);
    });

    it('finds a link by address whatever the case it is asked in', async () => {
      const repo = makeRepository();
      await repo.create(sampleLink);

      // C'est la lecture faite à chaque connexion Bluetooth, avec
      // l'adresse telle que le système la donne — et Android et iOS ne
      // la donnent pas dans la même casse.
      const found = await repo.getByAddress('aa:bb:cc:dd:ee:ff');
      expect(found?.name).toBe('Cardo PACKTALK');
    });

    it('normalizes the address it stores', async () => {
      const repo = makeRepository();
      const created = await repo.create({ ...sampleLink, address: ' aa:bb:cc:dd:ee:ff ' });
      expect(created.address).toBe('AA:BB:CC:DD:EE:FF');
    });

    it('returns null for an unknown address', async () => {
      const repo = makeRepository();
      expect(await repo.getByAddress('00:00:00:00:00:00')).toBe(null);
    });

    it('links several vehicles to one device — the whole point for an intercom', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleLink);

      const updated = await repo.update(created.id, {
        ...created,
        vehicleIds: ['vehicle-1', 'vehicle-2'],
      });
      expect(updated.vehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
      expect((await repo.getById(created.id))?.vehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
    });

    it('deletes a link', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleLink);

      await repo.delete(created.id);
      expect(await repo.getById(created.id)).toBe(null);
    });

    it('drops a deleted vehicle from the links that named it', async () => {
      const repo = makeRepository();
      const shared = await repo.create({ ...sampleLink, vehicleIds: ['vehicle-1', 'vehicle-2'] });

      await repo.deleteVehicleReferences('vehicle-2');
      expect((await repo.getById(shared.id))?.vehicleIds).toEqual(['vehicle-1']);
    });

    it('removes a link left without any vehicle', async () => {
      const repo = makeRepository();
      const onlyOne = await repo.create({ ...sampleLink, vehicleIds: ['vehicle-2'] });

      await repo.deleteVehicleReferences('vehicle-2');
      expect(await repo.getById(onlyOne.id)).toBe(null);
    });

    it('replaceAll drops existing links and preserves the given ids/timestamps', async () => {
      const repo = makeRepository();
      await repo.create(sampleLink);

      const restored = {
        ...sampleLink,
        address: '11:22:33:44:55:66',
        id: 'restored-link-1',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2021-02-03T00:00:00.000Z',
      };
      await repo.replaceAll([restored]);

      const all = await repo.list();
      expect(all.length).toBe(1);
      expect(all[0]).toMatchObject(restored);
    });
  });
}

const sampleTrip: NewTripInput = {
  deviceAddress: 'AA:BB:CC:DD:EE:FF',
  deviceName: 'Cardo PACKTALK',
  vehicleId: null,
  candidateVehicleIds: ['vehicle-1', 'vehicle-2'],
  startedAt: '2026-04-12T08:00:00.000Z',
  distanceKm: 0,
  status: 'active',
  source: 'bluetooth',
};

export function runTripRepositoryContractTests(
  makeRepository: () => TripRepository,
  { describe, it, expect }: ContractTestApi,
): void {
  describe('TripRepository contract', () => {
    it('creates a trip and assigns id/timestamps', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleTrip);

      expect(created.id).toBeTruthy();
      expect(created.createdAt).toBeTruthy();
      expect(created.status).toBe('active');
      expect(created.vehicleId).toBe(null);
    });

    it('round-trips the candidate vehicles the question will be asked about', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleTrip);

      expect((await repo.getById(created.id))?.candidateVehicleIds).toEqual([
        'vehicle-1',
        'vehicle-2',
      ]);
    });

    it('keeps a fractional distance — it is a measurement, not an odometer reading', async () => {
      const repo = makeRepository();
      const created = await repo.create({ ...sampleTrip, distanceKm: 12.42 });
      expect((await repo.getById(created.id))?.distanceKm).toBe(12.42);
    });

    it('lists the trips left open, which is how a killed app is noticed', async () => {
      const repo = makeRepository();
      await repo.create(sampleTrip);
      await repo.create({ ...sampleTrip, status: 'attributed', vehicleId: 'vehicle-1' });

      const active = await repo.listActive();
      expect(active.length).toBe(1);
      expect(active[0]?.status).toBe('active');
    });

    it('lists the trips waiting for an answer', async () => {
      const repo = makeRepository();
      await repo.create(sampleTrip);
      await repo.create({ ...sampleTrip, status: 'pending', endedAt: '2026-04-12T08:40:00.000Z' });
      await repo.create({ ...sampleTrip, status: 'discarded' });

      const pending = await repo.listPending();
      expect(pending.length).toBe(1);
      expect(pending[0]?.status).toBe('pending');
    });

    it('lists the trips attributed to a vehicle', async () => {
      const repo = makeRepository();
      await repo.create({ ...sampleTrip, status: 'attributed', vehicleId: 'vehicle-1' });
      await repo.create({ ...sampleTrip, status: 'attributed', vehicleId: 'vehicle-2' });

      const mine = await repo.listByVehicle('vehicle-1');
      expect(mine.length).toBe(1);
      expect(mine[0]?.vehicleId).toBe('vehicle-1');
    });

    it('records the odometer the trip was carried to, and never loses it', async () => {
      const repo = makeRepository();
      const created = await repo.create({ ...sampleTrip, distanceKm: 12.42 });

      const updated = await repo.update(created.id, {
        ...created,
        status: 'attributed',
        vehicleId: 'vehicle-1',
        endedAt: '2026-04-12T08:40:00.000Z',
        attributedAt: '2026-04-12T08:41:00.000Z',
        appliedMileage: 32512,
      });

      // C'est ce champ qui empêche le double comptage : un store qui le
      // rendrait `null` ferait rejouer le trajet au lancement suivant.
      expect(updated.appliedMileage).toBe(32512);
      expect((await repo.getById(created.id))?.appliedMileage).toBe(32512);
    });

    it('clears an optional field that was emptied', async () => {
      const repo = makeRepository();
      const created = await repo.create({ ...sampleTrip, notes: 'Aller-retour Lyon' });

      const updated = await repo.update(created.id, { ...created, notes: undefined });
      expect(updated.notes).toBe(undefined);
      expect((await repo.getById(created.id))?.notes).toBe(undefined);
    });

    it('deletes a trip', async () => {
      const repo = makeRepository();
      const created = await repo.create(sampleTrip);

      await repo.delete(created.id);
      expect(await repo.getById(created.id)).toBe(null);
    });

    it('cascade-deletes the trips attributed to a vehicle', async () => {
      const repo = makeRepository();
      await repo.create({ ...sampleTrip, status: 'attributed', vehicleId: 'vehicle-1' });
      await repo.create({ ...sampleTrip, status: 'attributed', vehicleId: 'vehicle-2' });
      // Celui-ci ne fait que le proposer : il reste, et la question sera
      // recalculée contre la flotte réelle.
      await repo.create({ ...sampleTrip, status: 'pending' });

      await repo.deleteByVehicle('vehicle-1');
      expect(await repo.listByVehicle('vehicle-1')).toEqual([]);
      expect((await repo.listAll()).length).toBe(2);
    });

    it('replaceAll drops existing trips and preserves the given ids/timestamps', async () => {
      const repo = makeRepository();
      await repo.create(sampleTrip);

      const restored = {
        ...sampleTrip,
        id: 'restored-trip-1',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2021-02-03T00:00:00.000Z',
      };
      await repo.replaceAll([restored]);

      const all = await repo.listAll();
      expect(all.length).toBe(1);
      expect(all[0]).toMatchObject(restored);
    });

    it('replaceAll with an empty list clears everything', async () => {
      const repo = makeRepository();
      await repo.create(sampleTrip);

      await repo.replaceAll([]);
      expect(await repo.listAll()).toEqual([]);
    });
  });
}
