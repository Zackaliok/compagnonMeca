import { buildTechRows } from '../catalog/vehicle-specs';
import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { TechnicalInspection } from '../entities/technical-inspection';
import type { Vehicle } from '../entities/vehicle';
import { supportsTechnicalInspection } from '../inspections/eligibility';
import { sortInspectionsByDateDesc } from '../inspections/validity';
import { getTotalCost, sortByDateDesc } from '../logic/aggregate';
import { vehicleDisplayName } from '../logic/format';
import {
  defectCategoryLabels,
  defectSeverityLabels,
  inspectionKindLabels,
  inspectionResultLabels,
} from '../schemas/technical-inspection.schema';

/**
 * Semicolon rather than comma, and a UTF-8 BOM: that's what French
 * spreadsheet software expects when a .csv is opened by double-click.
 * With a comma separator it drops everything into one column, and
 * without the BOM the accented headers come out mojibake.
 */
const SEPARATOR = ';';
const BOM = String.fromCharCode(0xfeff);

const COLUMNS = ['Date', 'Kilométrage (km)', 'Intervention', 'Coût (€)', 'Notes'] as const;

const INSPECTION_COLUMNS = [
  'Date',
  'Nature',
  'Résultat',
  'Kilométrage (km)',
  "Valable jusqu'au",
  'Contre-visite avant le',
  'Centre',
  'N° de PV',
  'Coût (€)',
  'Observations',
] as const;

const DEFECT_COLUMNS = [
  'Date du contrôle',
  'Fonction',
  'Gravité',
  'Code',
  'Défaillance',
  'Réparée',
  'Notes',
] as const;

export interface VehicleCsvExportInput {
  vehicle: Vehicle;
  /** Records for any vehicle; only this one's are kept. */
  maintenanceRecords: readonly MaintenanceRecord[];
  /** Inspections for any vehicle; only this one's are kept. */
  technicalInspections: readonly TechnicalInspection[];
  /** Localized labels for VehicleType, owned by each app's UI layer. */
  vehicleTypeLabels: Record<Vehicle['type'], string>;
  exportedAt?: Date;
}

/**
 * The maintenance log of a *single* vehicle, as a document to hand to a
 * buyer or to the shop about to work on it. One file per vehicle: the
 * reader gets that vehicle's history and nothing else — no need to filter
 * out someone else's car, and no accidental sharing of the rest of the
 * fleet.
 *
 * Hence the shape: an identity block naming the vehicle and summing up its
 * history, a blank line, then the history table. The vehicle's details sit
 * at the top once instead of being repeated on every row — with a single
 * vehicle per file those columns would be the same value all the way down,
 * pure noise on a printed page. The tables below each blank line stay a
 * plain header + rows, so they still sort and sum once selected in a
 * spreadsheet.
 *
 * A voiture or une moto adds two more tables: ses contrôles techniques,
 * puis les défaillances relevées à chacun. C'est la première chose qu'un
 * acheteur demande, et la seule qui ne se déduit pas de l'entretien.
 */
export function exportVehicleMaintenanceCsv({
  vehicle,
  maintenanceRecords,
  technicalInspections,
  vehicleTypeLabels,
  exportedAt = new Date(),
}: VehicleCsvExportInput): string {
  const records = sortByDateDesc(
    maintenanceRecords.filter((record) => record.vehicleId === vehicle.id),
  );
  const newest = records[0];
  const oldest = records[records.length - 1];

  const inspectable = supportsTechnicalInspection(vehicle.type);
  const inspections = inspectable
    ? sortInspectionsByDateDesc(
        technicalInspections.filter((inspection) => inspection.vehicleId === vehicle.id),
      )
    : [];
  const lastInspection = inspections.find((inspection) => inspection.kind !== 'voluntary');

  const identity = [
    ["Carnet d'entretien", vehicleDisplayName(vehicle)],
    ['Type', vehicleTypeLabels[vehicle.type]],
    ['Marque', vehicle.make],
    ['Modèle', vehicle.model],
    ['Année', vehicle.year],
    ['Immatriculation', vehicle.registration],
    // The informations avancées, when there are any — a buyer reading this
    // document wants the mechanics as much as the history, and the rows are
    // already formatted with their units by the fiche technique.
    ...buildTechRows(vehicle).map((row) => [row.label, row.value]),
    ['Kilométrage actuel (km)', vehicle.currentMileage],
    ['Entretiens enregistrés', records.length],
    ['Premier entretien', oldest?.date],
    ['Dernier entretien', newest?.date],
    // Rounded: individual costs are cents at worst, but their float sum
    // isn't, and "362,4000000000001 €" on a document handed to a buyer
    // would be hard to explain.
    ['Coût total (€)', Math.round(getTotalCost(records) * 100) / 100],
    // Only for the vehicles that pass one at all: an empty "contrôle
    // technique" line on a bicycle's carnet says nothing true.
    ...(inspectable
      ? [
          ['Dernier contrôle technique', lastInspection?.date],
          [
            'Résultat du dernier contrôle',
            lastInspection && inspectionResultLabels[lastInspection.result],
          ],
          ["Contrôle technique valable jusqu'au", lastInspection?.validUntil],
        ]
      : []),
    ['Notes sur le véhicule', vehicle.notes],
    ['Export du', toIsoDay(exportedAt)],
  ];

  const history = records.map((record) => [
    record.date,
    record.mileageAtService,
    record.title,
    record.cost,
    record.description,
  ]);

  const inspectionRows = inspections.map((inspection) => [
    inspection.date,
    inspectionKindLabels[inspection.kind],
    inspectionResultLabels[inspection.result],
    inspection.mileage,
    inspection.validUntil,
    inspection.counterVisitBefore,
    inspection.centerName,
    inspection.reportNumber,
    inspection.cost,
    inspection.notes,
  ]);

  const defectRows = inspections.flatMap((inspection) =>
    inspection.defects.map((defect) => [
      inspection.date,
      defectCategoryLabels[defect.category],
      defectSeverityLabels[defect.severity],
      defect.code,
      defect.label,
      defect.repaired ? 'Oui' : 'Non',
      defect.notes,
    ]),
  );

  const blocks: Row[][] = [
    identity,
    [[...COLUMNS], ...history],
    ...(inspectable
      ? [
          [['Contrôles techniques'], [...INSPECTION_COLUMNS], ...inspectionRows],
          [['Défaillances relevées'], [...DEFECT_COLUMNS], ...defectRows],
        ]
      : []),
  ];

  // A blank line between two blocks: it's what tells a reader (and Excel's
  // own import preview) that a new table starts below.
  return (
    BOM +
    blocks
      .flatMap((block, index) => (index === 0 ? block : [[], ...block]))
      .map(formatRow)
      .join('\r\n')
  );
}

type Row = readonly unknown[];

function toIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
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
