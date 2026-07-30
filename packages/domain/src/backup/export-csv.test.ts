import { describe, expect, it } from 'vitest';

import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { Vehicle } from '../entities/vehicle';

import { exportMaintenanceCsv } from './export-csv';

const BOM = String.fromCharCode(0xfeff);

const vehicleTypeLabels = {
  car: 'Voiture',
  motorcycle: 'Moto',
  bicycle: 'Vélo',
  other: 'Autre',
};

function vehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'vehicle-1',
    type: 'motorcycle',
    make: 'Suzuki',
    model: 'SV650S',
    currentMileage: 32000,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function record(overrides: Partial<MaintenanceRecord> = {}): MaintenanceRecord {
  return {
    id: 'record-1',
    vehicleId: 'vehicle-1',
    date: '2026-05-10',
    mileageAtService: 31000,
    title: 'Vidange',
    attachments: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function rowsOf(csv: string): string[] {
  return csv.replace(BOM, '').split('\r\n');
}

describe('exportMaintenanceCsv', () => {
  it('starts with a BOM so spreadsheets read the accents correctly', () => {
    const csv = exportMaintenanceCsv({ vehicles: [], maintenanceRecords: [], vehicleTypeLabels });
    expect(csv.startsWith(BOM)).toBe(true);
  });

  it('writes a header even with no data', () => {
    const csv = exportMaintenanceCsv({ vehicles: [], maintenanceRecords: [], vehicleTypeLabels });
    expect(rowsOf(csv)).toEqual([
      'Véhicule;Type;Marque;Modèle;Année;Immatriculation;Date;Kilométrage (km);Intervention;Coût (€);Notes',
    ]);
  });

  it('repeats vehicle details on every maintenance row', () => {
    const csv = exportMaintenanceCsv({
      vehicles: [vehicle({ registration: 'AB-123-CD' })],
      maintenanceRecords: [
        record({ id: 'a', title: 'Vidange', date: '2026-01-10' }),
        record({ id: 'b', title: 'Plaquettes', date: '2026-06-10' }),
      ],
      vehicleTypeLabels,
    });

    const [, first, second] = rowsOf(csv);
    // Most recent first, matching how the app lists history.
    expect(first).toContain('Plaquettes');
    expect(second).toContain('Vidange');
    expect(first).toContain('Suzuki;SV650S');
    expect(second).toContain('AB-123-CD');
  });

  it('uses a decimal comma for costs, to match the semicolon separator', () => {
    const csv = exportMaintenanceCsv({
      vehicles: [vehicle()],
      maintenanceRecords: [record({ cost: 89.9 })],
      vehicleTypeLabels,
    });

    expect(rowsOf(csv)[1]).toContain(';89,9;');
  });

  it('keeps a vehicle with no maintenance yet, rather than dropping it', () => {
    const csv = exportMaintenanceCsv({
      vehicles: [vehicle({ nickname: 'La bleue' })],
      maintenanceRecords: [],
      vehicleTypeLabels,
    });

    const rows = rowsOf(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain('La bleue');
  });

  it('quotes values containing a separator, quote or newline', () => {
    const csv = exportMaintenanceCsv({
      vehicles: [vehicle()],
      maintenanceRecords: [record({ description: 'Fuite ; côté droit, dit "léger"' })],
      vehicleTypeLabels,
    });

    expect(rowsOf(csv)[1]).toContain('"Fuite ; côté droit, dit ""léger"""');
  });

  it('leaves optional fields blank instead of writing undefined', () => {
    const csv = exportMaintenanceCsv({
      vehicles: [vehicle({ year: undefined, registration: undefined })],
      maintenanceRecords: [record({ cost: undefined, description: undefined })],
      vehicleTypeLabels,
    });

    expect(rowsOf(csv)[1]).not.toContain('undefined');
    expect(rowsOf(csv)[1]).toBe('Suzuki SV650S;Moto;Suzuki;SV650S;;;2026-05-10;31000;Vidange;;');
  });
});
