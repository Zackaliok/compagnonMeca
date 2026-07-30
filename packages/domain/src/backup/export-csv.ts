import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { Vehicle } from '../entities/vehicle';
import { sortByDateDesc } from '../logic/aggregate';

/**
 * Semicolon rather than comma, and a UTF-8 BOM: that's what French
 * spreadsheet software expects when a .csv is opened by double-click.
 * With a comma separator it drops everything into one column, and
 * without the BOM the accented headers come out mojibake.
 */
const SEPARATOR = ';';
const BOM = String.fromCharCode(0xfeff);

const COLUMNS = [
  'Véhicule',
  'Type',
  'Marque',
  'Modèle',
  'Année',
  'Immatriculation',
  'Date',
  'Kilométrage (km)',
  'Intervention',
  'Coût (€)',
  'Notes',
] as const;

export interface CsvExportInput {
  vehicles: readonly Vehicle[];
  maintenanceRecords: readonly MaintenanceRecord[];
  /** Localized labels for VehicleType, owned by each app's UI layer. */
  vehicleTypeLabels: Record<Vehicle['type'], string>;
}

/**
 * One row per maintenance record, with its vehicle's details repeated on
 * each line — denormalized on purpose so the file sorts, filters and sums
 * in a spreadsheet without any joining.
 *
 * Vehicles with no maintenance yet still get a row (with the intervention
 * columns blank) rather than being silently absent from the export.
 */
export function exportMaintenanceCsv({
  vehicles,
  maintenanceRecords,
  vehicleTypeLabels,
}: CsvExportInput): string {
  const rows = vehicles.flatMap((vehicle) => {
    const vehicleColumns = [
      vehicle.nickname || `${vehicle.make} ${vehicle.model}`,
      vehicleTypeLabels[vehicle.type],
      vehicle.make,
      vehicle.model,
      vehicle.year,
      vehicle.registration,
    ];

    const records = sortByDateDesc(
      maintenanceRecords.filter((record) => record.vehicleId === vehicle.id),
    );
    if (records.length === 0) return [vehicleColumns];

    return records.map((record) => [
      ...vehicleColumns,
      record.date,
      record.mileageAtService,
      record.title,
      record.cost,
      record.description,
    ]);
  });

  return BOM + [COLUMNS, ...rows].map(formatRow).join('\r\n');
}

function formatRow(cells: readonly unknown[]): string {
  return cells.map(formatCell).join(SEPARATOR);
}

function formatCell(value: unknown): string {
  if (value == null) return '';
  // Decimal comma, to match the semicolon separator's locale.
  const text = typeof value === 'number' ? String(value).replace('.', ',') : String(value);

  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
