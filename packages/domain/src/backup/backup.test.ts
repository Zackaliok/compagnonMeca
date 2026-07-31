import { describe, expect, it } from 'vitest';

import type { VehicleInput } from '../schemas/vehicle.schema';
import { InMemoryAttachmentStorage } from '../testing/in-memory-attachment-storage';
import { InMemoryMaintenanceRecordRepository } from '../testing/in-memory-maintenance-record-repository';
import { InMemoryVehicleRepository } from '../testing/in-memory-vehicle-repository';

import { BACKUP_FORMAT, BACKUP_VERSION } from './backup-schema';
import { createBackup, serializeBackup, type BackupSources } from './create-backup';
import { InvalidBackupError, parseBackup, restoreBackup } from './restore-backup';

const sampleVehicle: VehicleInput = {
  type: 'motorcycle',
  make: 'Suzuki',
  model: 'SV650S',
  currentMileage: 32000,
};

function makeSources(): BackupSources & { attachmentStorage: InMemoryAttachmentStorage } {
  return {
    vehicleRepository: new InMemoryVehicleRepository(),
    maintenanceRecordRepository: new InMemoryMaintenanceRecordRepository(),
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
      photos: {},
    });

    expect(() => parseBackup(future)).toThrow(/unsupported-version/);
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

    expect(summary).toEqual({ vehicles: 1, maintenanceRecords: 1, photosSkipped: 0 });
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
