import { describe, expect, it } from 'vitest';

import type { VehicleInput } from '../schemas/vehicle.schema';
import { InMemoryAttachmentStorage } from '../testing/in-memory-attachment-storage';
import { InMemoryBluetoothDeviceLinkRepository } from '../testing/in-memory-bluetooth-device-link-repository';
import { InMemoryMaintenanceRecordRepository } from '../testing/in-memory-maintenance-record-repository';
import { InMemoryMaintenanceReminderRepository } from '../testing/in-memory-maintenance-reminder-repository';
import { InMemoryTechnicalInspectionRepository } from '../testing/in-memory-technical-inspection-repository';
import { InMemoryTripRepository } from '../testing/in-memory-trip-repository';
import { InMemoryVehicleRepository } from '../testing/in-memory-vehicle-repository';

import { BACKUP_FORMAT, BACKUP_VERSION } from './backup-schema';
import { createBackup, serializeBackup, type BackupSources } from './create-backup';
import { InvalidBackupError, parseBackup, restoreBackup } from './restore-backup';

const sampleVehicle: VehicleInput = {
  type: 'motorcycle',
  make: 'Suzuki',
  model: 'SV650S',
  currentMileage: 32000,
  disabledRuleKeys: [],
};

function makeSources(): BackupSources & { attachmentStorage: InMemoryAttachmentStorage } {
  return {
    vehicleRepository: new InMemoryVehicleRepository(),
    maintenanceRecordRepository: new InMemoryMaintenanceRecordRepository(),
    maintenanceReminderRepository: new InMemoryMaintenanceReminderRepository(),
    technicalInspectionRepository: new InMemoryTechnicalInspectionRepository(),
    bluetoothDeviceLinkRepository: new InMemoryBluetoothDeviceLinkRepository(),
    tripRepository: new InMemoryTripRepository(),
    attachmentStorage: new InMemoryAttachmentStorage(),
  };
}

describe('createBackup', () => {
  it('captures vehicles and their maintenance records', async () => {
    const sources = makeSources();
    const vehicle = await sources.vehicleRepository.create(sampleVehicle);
    await sources.maintenanceRecordRepository.create({
      vehicleId: vehicle.id,
      date: '2026-05-10',
      mileageAtService: 31000,
      title: 'Vidange',
      attachments: [],
    });

    const backup = await createBackup(sources);

    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.version).toBe(BACKUP_VERSION);
    expect(backup.vehicles).toHaveLength(1);
    expect(backup.maintenanceRecords).toHaveLength(1);
  });

  it('captures the entretiens à venir, postponements included', async () => {
    const sources = makeSources();
    const vehicle = await sources.vehicleRepository.create(sampleVehicle);
    await sources.maintenanceReminderRepository.create({
      vehicleId: vehicle.id,
      kind: 'milestone',
      status: 'pending',
      title: 'Vidange + filtre à huile',
      dueDate: '2026-09-15',
      ruleKey: 'oil-change',
      postponedCount: 3,
    });

    const backup = await createBackup(sources);

    expect(backup.maintenanceReminders).toHaveLength(1);
    expect(backup.maintenanceReminders[0]?.postponedCount).toBe(3);
  });

  it('embeds the bytes of a referenced photo', async () => {
    const sources = makeSources();
    const photo = await sources.attachmentStorage.saveData(
      { mimeType: 'image/png', base64: 'AAAA' },
      'photo',
    );
    await sources.vehicleRepository.create({ ...sampleVehicle, photoUri: photo.uri });

    const backup = await createBackup(sources);

    expect(backup.photos[photo.uri]).toEqual({ mimeType: 'image/png', base64: 'AAAA' });
  });

  it('leaves invoices out entirely — reference and bytes alike', async () => {
    const sources = makeSources();
    const vehicle = await sources.vehicleRepository.create(sampleVehicle);
    const photo = await sources.attachmentStorage.saveData(
      { mimeType: 'image/png', base64: 'AAAA' },
      'photo',
    );
    const invoice = await sources.attachmentStorage.saveData(
      { mimeType: 'application/pdf', base64: 'JVBER' },
      'invoice',
    );
    await sources.maintenanceRecordRepository.create({
      vehicleId: vehicle.id,
      date: '2026-05-10',
      mileageAtService: 31000,
      title: 'Vidange',
      attachments: [photo, invoice],
    });

    const backup = await createBackup(sources);

    // A reference without its bytes would restore as an invoice link that
    // opens nothing, so the attachment entry goes too.
    expect(backup.maintenanceRecords[0]?.attachments).toEqual([photo]);
    expect(backup.photos).toEqual({ [photo.uri]: { mimeType: 'image/png', base64: 'AAAA' } });
    expect(serializeBackup(backup)).not.toContain('JVBER');
  });

  it('captures the contrôles techniques, défaillances included', async () => {
    const sources = makeSources();
    const vehicle = await sources.vehicleRepository.create(sampleVehicle);
    await sources.technicalInspectionRepository.create({
      vehicleId: vehicle.id,
      date: '2026-03-12',
      kind: 'periodic',
      result: 'major-failure',
      mileage: 30500,
      counterVisitBefore: '2026-05-12',
      defects: [
        {
          id: 'defect-1',
          category: 'braking',
          severity: 'major',
          label: 'Frein arrière : efficacité insuffisante',
          repaired: false,
        },
      ],
      attachments: [],
    });

    const backup = await createBackup(sources);

    expect(backup.technicalInspections).toHaveLength(1);
    expect(backup.technicalInspections[0]?.defects[0]?.label).toBe(
      'Frein arrière : efficacité insuffisante',
    );
  });

  it("leaves an inspection's report PDF out, reference and bytes alike", async () => {
    const sources = makeSources();
    const vehicle = await sources.vehicleRepository.create(sampleVehicle);
    const report = await sources.attachmentStorage.saveData(
      { mimeType: 'application/pdf', base64: 'JVBER' },
      'inspection-report',
    );
    await sources.technicalInspectionRepository.create({
      vehicleId: vehicle.id,
      date: '2026-03-12',
      kind: 'periodic',
      result: 'pass',
      mileage: 30500,
      defects: [],
      attachments: [report],
    });

    const backup = await createBackup(sources);

    expect(backup.technicalInspections[0]?.attachments).toEqual([]);
    expect(serializeBackup(backup)).not.toContain('JVBER');
  });

  it('still exports a vehicle whose photo bytes have gone missing', async () => {
    const sources = makeSources();
    await sources.vehicleRepository.create({ ...sampleVehicle, photoUri: 'dangling-uri' });

    const backup = await createBackup(sources);

    expect(backup.vehicles).toHaveLength(1);
    expect(backup.photos).toEqual({});
  });
});

describe('parseBackup', () => {
  it('accepts a file produced by createBackup', async () => {
    const sources = makeSources();
    await sources.vehicleRepository.create(sampleVehicle);

    const parsed = parseBackup(serializeBackup(await createBackup(sources)));
    expect(parsed.vehicles).toHaveLength(1);
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('pas du json')).toThrow(InvalidBackupError);
    expect(() => parseBackup('pas du json')).toThrow(/not-json/);
  });

  it('rejects unrelated JSON', () => {
    expect(() => parseBackup('{"hello":"world"}')).toThrow(/not-a-backup/);
  });

  it('rejects a backup written by a newer version of the app', () => {
    const future = JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION + 1,
      exportedAt: '2026-07-29T00:00:00.000Z',
      vehicles: [],
      maintenanceRecords: [],
      maintenanceReminders: [],
      technicalInspections: [],
      photos: {},
    });

    expect(() => parseBackup(future)).toThrow(/unsupported-version/);
  });

  it('still reads a v1 file, and gives it an empty list of entretiens à venir', () => {
    const v1 = JSON.stringify({
      format: BACKUP_FORMAT,
      version: 1,
      exportedAt: '2026-07-29T00:00:00.000Z',
      vehicles: [
        {
          ...sampleVehicle,
          id: 'vehicle-1',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      maintenanceRecords: [],
      photos: {},
    });

    const parsed = parseBackup(v1);

    expect(parsed.version).toBe(BACKUP_VERSION);
    expect(parsed.vehicles).toHaveLength(1);
    expect(parsed.maintenanceReminders).toEqual([]);
    expect(parsed.technicalInspections).toEqual([]);
    expect(parsed.trips).toEqual([]);
    expect(parsed.bluetoothDeviceLinks).toEqual([]);
  });

  it('still reads a v2 file, and gives it an empty list of contrôles techniques', () => {
    const v2 = JSON.stringify({
      format: BACKUP_FORMAT,
      version: 2,
      exportedAt: '2026-07-29T00:00:00.000Z',
      vehicles: [],
      maintenanceRecords: [],
      maintenanceReminders: [],
      photos: {},
    });

    const parsed = parseBackup(v2);

    expect(parsed.version).toBe(BACKUP_VERSION);
    expect(parsed.technicalInspections).toEqual([]);
  });

  it('still reads a v3 file, and gives it no trip and no linked device', () => {
    const v3 = JSON.stringify({
      format: BACKUP_FORMAT,
      version: 3,
      exportedAt: '2026-07-29T00:00:00.000Z',
      vehicles: [],
      maintenanceRecords: [],
      maintenanceReminders: [],
      technicalInspections: [],
      photos: {},
    });

    const parsed = parseBackup(v3);

    expect(parsed.version).toBe(BACKUP_VERSION);
    expect(parsed.trips).toEqual([]);
    expect(parsed.bluetoothDeviceLinks).toEqual([]);
  });
});

describe('trips and linked devices in a backup', () => {
  it('carries the trips and the device links across, applied mileage included', async () => {
    const source = makeSources();
    const vehicle = await source.vehicleRepository.create(sampleVehicle);
    await source.bluetoothDeviceLinkRepository.create({
      address: 'AA:BB:CC:DD:EE:FF',
      name: 'Cardo PACKTALK',
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });
    const trip = await source.tripRepository.create({
      deviceAddress: 'AA:BB:CC:DD:EE:FF',
      vehicleId: vehicle.id,
      candidateVehicleIds: [vehicle.id],
      startedAt: '2026-04-12T08:00:00.000Z',
      endedAt: '2026-04-12T08:40:00.000Z',
      distanceKm: 12.4,
      status: 'attributed',
      source: 'bluetooth',
      appliedMileage: 32012,
    });

    const file = serializeBackup(await createBackup(source));
    const target = makeSources();
    const summary = await restoreBackup(parseBackup(file), target);

    expect(summary.trips).toBe(1);
    expect(summary.bluetoothDeviceLinks).toBe(1);
    // Sans `appliedMileage`, l'appareil restauré recompterait ces
    // kilomètres au premier lancement.
    expect(await target.tripRepository.getById(trip.id)).toMatchObject({
      distanceKm: 12.4,
      appliedMileage: 32012,
      vehicleId: vehicle.id,
    });
    expect(
      (await target.bluetoothDeviceLinkRepository.getByAddress('AA:BB:CC:DD:EE:FF'))?.vehicleIds,
    ).toEqual([vehicle.id]);
  });

  it('keeps a trip still waiting for an answer', async () => {
    const source = makeSources();
    await source.tripRepository.create({
      deviceAddress: 'AA:BB:CC:DD:EE:FF',
      vehicleId: null,
      candidateVehicleIds: ['vehicle-1', 'vehicle-2'],
      startedAt: '2026-04-12T08:00:00.000Z',
      endedAt: '2026-04-12T08:40:00.000Z',
      distanceKm: 12.4,
      status: 'pending',
      source: 'bluetooth',
    });

    const target = makeSources();
    await restoreBackup(parseBackup(serializeBackup(await createBackup(source))), target);

    const pending = await target.tripRepository.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.candidateVehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
  });
});

describe('restoreBackup', () => {
  it('round-trips vehicles and records, ids included', async () => {
    const source = makeSources();
    const vehicle = await source.vehicleRepository.create(sampleVehicle);
    const record = await source.maintenanceRecordRepository.create({
      vehicleId: vehicle.id,
      date: '2026-05-10',
      mileageAtService: 31000,
      title: 'Vidange',
      cost: 89.9,
      attachments: [],
    });
    const file = serializeBackup(await createBackup(source));

    const target = makeSources();
    const summary = await restoreBackup(parseBackup(file), target);

    expect(summary).toEqual({
      vehicles: 1,
      maintenanceRecords: 1,
      maintenanceReminders: 0,
      technicalInspections: 0,
      bluetoothDeviceLinks: 0,
      trips: 0,
      photosSkipped: 0,
    });
    expect(await target.vehicleRepository.getById(vehicle.id)).toMatchObject({
      id: vehicle.id,
      make: 'Suzuki',
      createdAt: vehicle.createdAt,
    });
    expect(await target.maintenanceRecordRepository.getById(record.id)).toMatchObject({
      id: record.id,
      cost: 89.9,
    });
  });

  it('restores a dismissed milestone as dismissed, so it stays refused', async () => {
    const source = makeSources();
    const vehicle = await source.vehicleRepository.create(sampleVehicle);
    const reminder = await source.maintenanceReminderRepository.create({
      vehicleId: vehicle.id,
      kind: 'milestone',
      status: 'dismissed',
      title: 'Contrôle technique',
      dueDate: '2026-09-15',
      ruleKey: 'technical-inspection',
      postponedCount: 0,
    });
    const file = serializeBackup(await createBackup(source));

    const target = makeSources();
    await restoreBackup(parseBackup(file), target);

    expect(await target.maintenanceReminderRepository.getById(reminder.id)).toMatchObject({
      id: reminder.id,
      status: 'dismissed',
    });
  });

  it('round-trips a contrôle technique, its défaillances and its échéance', async () => {
    const source = makeSources();
    const vehicle = await source.vehicleRepository.create(sampleVehicle);
    const inspection = await source.technicalInspectionRepository.create({
      vehicleId: vehicle.id,
      date: '2026-03-12',
      kind: 'periodic',
      result: 'critical-failure',
      mileage: 30500,
      centerName: 'Autosur Vitrolles',
      counterVisitBefore: '2026-05-12',
      defects: [
        {
          id: 'defect-1',
          category: 'axles-wheels-tyres',
          severity: 'critical',
          label: 'Pneu avant : toile apparente',
          code: '5.2.3.a.1',
          repaired: false,
        },
      ],
      attachments: [],
    });
    const file = serializeBackup(await createBackup(source));

    const target = makeSources();
    const summary = await restoreBackup(parseBackup(file), target);

    expect(summary.technicalInspections).toBe(1);
    expect(await target.technicalInspectionRepository.getById(inspection.id)).toMatchObject({
      id: inspection.id,
      counterVisitBefore: '2026-05-12',
      centerName: 'Autosur Vitrolles',
    });
  });

  it('replaces whatever was already there', async () => {
    const source = makeSources();
    await source.vehicleRepository.create(sampleVehicle);
    const file = serializeBackup(await createBackup(source));

    const target = makeSources();
    await target.vehicleRepository.create({ ...sampleVehicle, make: 'Honda', model: 'CB500' });
    await restoreBackup(parseBackup(file), target);

    const vehicles = await target.vehicleRepository.list();
    expect(vehicles).toHaveLength(1);
    expect(vehicles[0]?.make).toBe('Suzuki');
  });

  it('re-saves photos locally and rewrites the now-meaningless uris', async () => {
    const source = makeSources();
    const photo = await source.attachmentStorage.saveData(
      { mimeType: 'image/png', base64: 'AAAA' },
      'photo',
    );
    await source.vehicleRepository.create({ ...sampleVehicle, photoUri: photo.uri });
    const file = serializeBackup(await createBackup(source));

    const target = makeSources();
    await restoreBackup(parseBackup(file), target);

    const [restored] = await target.vehicleRepository.list();
    expect(restored?.photoUri).toBeTruthy();
    // A fresh local uri, not the exporting device's.
    expect(restored?.photoUri).not.toBe(photo.uri);
    expect(await target.attachmentStorage.read(restored!.photoUri!)).toEqual({
      mimeType: 'image/png',
      base64: 'AAAA',
    });
  });

  it('drops photo bytes the restored data no longer points at', async () => {
    const source = makeSources();
    await source.vehicleRepository.create(sampleVehicle);
    const file = serializeBackup(await createBackup(source));

    const target = makeSources();
    const superseded = await target.attachmentStorage.saveData(
      { mimeType: 'image/png', base64: 'BBBB' },
      'photo',
    );
    await target.vehicleRepository.create({ ...sampleVehicle, photoUri: superseded.uri });

    await restoreBackup(parseBackup(file), target);

    expect(await target.attachmentStorage.read(superseded.uri)).toBe(null);
    expect(target.attachmentStorage.size).toBe(0);
  });
});
