import { describe, expect, it } from 'vitest';

import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { TechnicalInspection } from '../entities/technical-inspection';
import type { Vehicle } from '../entities/vehicle';

import { exportVehicleMaintenanceCsv } from './export-csv';

const BOM = String.fromCharCode(0xfeff);

const vehicleTypeLabels = {
  car: 'Voiture',
  motorcycle: 'Moto',
  bicycle: 'Vélo',
  other: 'Autre',
};

const exportedAt = new Date('2026-07-31T10:00:00.000Z');

function vehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'vehicle-1',
    type: 'motorcycle',
    make: 'Suzuki',
    model: 'SV650S',
    currentMileage: 32000,
    disabledRuleKeys: [],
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

function inspection(overrides: Partial<TechnicalInspection> = {}): TechnicalInspection {
  return {
    id: 'inspection-1',
    vehicleId: 'vehicle-1',
    date: '2026-03-12',
    kind: 'periodic',
    result: 'pass',
    mileage: 30500,
    defects: [],
    attachments: [],
    createdAt: '2026-03-12T10:00:00.000Z',
    updatedAt: '2026-03-12T10:00:00.000Z',
    ...overrides,
  };
}

/**
 * The file is a sequence of blocks separated by a blank line: identity,
 * history, then — for a vehicle that passes one — contrôles techniques and
 * their défaillances. Each block after the first opens with its own title
 * row, then a header row.
 */
function exportCsv(input: {
  vehicle?: Vehicle;
  maintenanceRecords?: MaintenanceRecord[];
  technicalInspections?: TechnicalInspection[];
}): {
  identity: string[];
  header: string;
  history: string[];
  inspections: string[];
  inspectionHeader: string;
  defects: string[];
  blocks: string[][];
} {
  const csv = exportVehicleMaintenanceCsv({
    vehicle: input.vehicle ?? vehicle(),
    maintenanceRecords: input.maintenanceRecords ?? [],
    technicalInspections: input.technicalInspections ?? [],
    vehicleTypeLabels,
    exportedAt,
  });

  const blocks = csv
    .replace(BOM, '')
    .split('\r\n\r\n')
    .map((block) => block.split('\r\n'));
  const [identity = [], history = [], inspections = [], defects = []] = blocks;

  return {
    identity,
    header: history[0] ?? '',
    history: history.slice(1),
    inspectionHeader: inspections[1] ?? '',
    inspections: inspections.slice(2),
    defects: defects.slice(2),
    blocks,
  };
}

describe('exportVehicleMaintenanceCsv', () => {
  it('starts with a BOM so spreadsheets read the accents correctly', () => {
    const csv = exportVehicleMaintenanceCsv({
      vehicle: vehicle(),
      maintenanceRecords: [],
      technicalInspections: [],
      vehicleTypeLabels,
    });

    expect(csv.startsWith(BOM)).toBe(true);
  });

  it('opens with the vehicle it covers, so the reader knows what the file is', () => {
    const { identity } = exportCsv({
      vehicle: vehicle({ nickname: 'La bleue', year: 2003, registration: 'AB-123-CD' }),
    });

    expect(identity).toEqual([
      "Carnet d'entretien;La bleue",
      'Type;Moto',
      'Marque;Suzuki',
      'Modèle;SV650S',
      'Année;2003',
      'Immatriculation;AB-123-CD',
      'Kilométrage actuel (km);32000',
      'Entretiens enregistrés;0',
      'Premier entretien;',
      'Dernier entretien;',
      'Coût total (€);0',
      'Dernier contrôle technique;',
      'Résultat du dernier contrôle;',
      "Contrôle technique valable jusqu'au;",
      'Notes sur le véhicule;',
      'Export du;2026-07-31',
    ]);
  });

  it('carries the informations avancées, which is half of what a buyer asks', () => {
    const { identity } = exportCsv({
      vehicle: vehicle({ engineType: 'combustion', cylinders: 2, powerKw: 53, gearbox: 'manual' }),
    });

    expect(identity).toContain('Type de moteur;Thermique');
    expect(identity).toContain('Cylindres;2');
    expect(identity).toContain('Puissance;53 kW (72 ch)');
    expect(identity).toContain('Boîte de vitesses;Manuelle');
  });

  it('lists the history most recent first, under its own header', () => {
    const { header, history } = exportCsv({
      maintenanceRecords: [
        record({ id: 'a', title: 'Vidange', date: '2026-01-10', mileageAtService: 28000 }),
        record({ id: 'b', title: 'Plaquettes', date: '2026-06-10', mileageAtService: 31500 }),
      ],
    });

    expect(header).toBe('Date;Kilométrage (km);Intervention;Coût (€);Notes');
    expect(history).toEqual(['2026-06-10;31500;Plaquettes;;', '2026-01-10;28000;Vidange;;']);
  });

  it('leaves out every other vehicle, whatever it is handed', () => {
    const { identity, history } = exportCsv({
      maintenanceRecords: [
        record({ id: 'mine', title: 'Vidange' }),
        record({ id: 'not-mine', vehicleId: 'vehicle-2', title: 'Pneus' }),
      ],
    });

    expect(history).toHaveLength(1);
    expect(history[0]).toContain('Vidange');
    expect(identity).toContain('Entretiens enregistrés;1');
  });

  it('sums the costs and dates the span covered, so the document stands alone', () => {
    const { identity } = exportCsv({
      maintenanceRecords: [
        record({ id: 'a', date: '2024-03-02', cost: 89.9 }),
        record({ id: 'b', date: '2026-05-10', cost: 210 }),
        record({ id: 'c', date: '2025-01-20' }),
      ],
    });

    expect(identity).toContain('Entretiens enregistrés;3');
    expect(identity).toContain('Premier entretien;2024-03-02');
    expect(identity).toContain('Dernier entretien;2026-05-10');
    // Decimal comma, to match the semicolon separator.
    expect(identity).toContain('Coût total (€);299,9');
  });

  it('rounds the total, so float noise never reaches the document', () => {
    const { identity } = exportCsv({
      maintenanceRecords: [record({ id: 'a', cost: 0.1 }), record({ id: 'b', cost: 0.2 })],
    });

    expect(identity).toContain('Coût total (€);0,3');
  });

  it('uses a decimal comma for costs, to match the semicolon separator', () => {
    const { history } = exportCsv({ maintenanceRecords: [record({ cost: 89.9 })] });
    expect(history[0]).toContain(';89,9;');
  });

  it('keeps a vehicle with no maintenance yet, rather than exporting nothing', () => {
    const { identity, header, history } = exportCsv({ maintenanceRecords: [] });

    expect(identity[0]).toBe("Carnet d'entretien;Suzuki SV650S");
    expect(header).toBe('Date;Kilométrage (km);Intervention;Coût (€);Notes');
    expect(history).toEqual([]);
  });

  it('quotes values containing a separator, quote or newline', () => {
    const { history } = exportCsv({
      maintenanceRecords: [record({ description: 'Fuite ; côté droit, dit "léger"' })],
    });

    expect(history[0]).toContain('"Fuite ; côté droit, dit ""léger"""');
  });

  it('carries the vehicle notes, quoted across their line breaks', () => {
    const { identity } = exportCsv({
      vehicle: vehicle({ notes: 'Bruit à froid.\nPneus à changer.' }),
    });

    expect(identity.join('\r\n')).toContain(
      'Notes sur le véhicule;"Bruit à froid.\nPneus à changer."',
    );
  });

  it('leaves optional fields blank instead of writing undefined', () => {
    const { identity, history } = exportCsv({
      vehicle: vehicle({ year: undefined, registration: undefined, notes: undefined }),
      maintenanceRecords: [record({ cost: undefined, description: undefined })],
    });

    expect(identity.join('\r\n')).not.toContain('undefined');
    expect(history[0]).toBe('2026-05-10;31000;Vidange;;');
  });

  it('lists the contrôles techniques, most recent first, in their own table', () => {
    const { inspectionHeader, inspections } = exportCsv({
      technicalInspections: [
        inspection({ id: 'a', date: '2023-03-08', validUntil: '2026-03-08' }),
        inspection({
          id: 'b',
          date: '2026-03-12',
          validUntil: '2029-03-12',
          centerName: 'Autosur Vitrolles',
          reportNumber: 'PV-2026-0412',
          cost: 78,
        }),
      ],
    });

    expect(inspectionHeader).toBe(
      "Date;Nature;Résultat;Kilométrage (km);Valable jusqu'au;Contre-visite avant le;Centre;N° de PV;Coût (€);Observations",
    );
    expect(inspections).toEqual([
      '2026-03-12;Visite périodique;Favorable;30500;2029-03-12;;Autosur Vitrolles;PV-2026-0412;78;',
      '2023-03-08;Visite périodique;Favorable;30500;2026-03-08;;;;;',
    ]);
  });

  it('spells out every défaillance relevée, which is the point of keeping the PV', () => {
    const { defects } = exportCsv({
      technicalInspections: [
        inspection({
          result: 'major-failure',
          validUntil: undefined,
          counterVisitBefore: '2026-05-12',
          defects: [
            {
              id: 'd1',
              category: 'braking',
              severity: 'major',
              label: 'Frein arrière : efficacité insuffisante',
              code: '1.2.1.a.1',
              notes: 'Plaquettes à changer',
              repaired: true,
            },
            {
              id: 'd2',
              category: 'lighting',
              severity: 'minor',
              label: 'Feu de position arrière défaillant',
              repaired: false,
            },
          ],
        }),
      ],
    });

    expect(defects).toEqual([
      '2026-03-12;Freinage;Majeure;1.2.1.a.1;Frein arrière : efficacité insuffisante;Oui;Plaquettes à changer',
      '2026-03-12;Éclairage et signalisation;Mineure;;Feu de position arrière défaillant;Non;',
    ]);
  });

  it('sums up the latest contrôle at the top, where a buyer looks first', () => {
    const { identity } = exportCsv({
      technicalInspections: [
        inspection({ id: 'periodic', validUntil: '2029-03-12' }),
        // A visite volontaire changes nothing to the vehicle's standing.
        inspection({ id: 'before-sale', date: '2026-06-01', kind: 'voluntary' }),
      ],
    });

    expect(identity).toContain('Dernier contrôle technique;2026-03-12');
    expect(identity).toContain('Résultat du dernier contrôle;Favorable');
    expect(identity).toContain("Contrôle technique valable jusqu'au;2029-03-12");
  });

  it('leaves the contrôle technique out entirely for a vehicle that passes none', () => {
    const { identity, blocks } = exportCsv({ vehicle: vehicle({ type: 'bicycle' }) });

    expect(identity.join('\r\n')).not.toContain('contrôle technique');
    // Identity and history only — no empty tables to explain.
    expect(blocks).toHaveLength(2);
  });

  it('leaves out inspections belonging to another vehicle', () => {
    const { inspections } = exportCsv({
      technicalInspections: [
        inspection({ id: 'mine' }),
        inspection({ id: 'not-mine', vehicleId: 'vehicle-2', centerName: 'Ailleurs' }),
      ],
    });

    expect(inspections).toHaveLength(1);
    expect(inspections[0]).not.toContain('Ailleurs');
  });
});
