'use client';

import type { MaintenanceRecord } from '@compagnon-meca/domain';
import { formatCost, formatMileage, sortByDateDesc } from '@compagnon-meca/domain';
import Link from 'next/link';

export function MaintenanceList({
  vehicleId,
  records,
  onDelete,
}: {
  vehicleId: string;
  records: MaintenanceRecord[];
  onDelete: (id: string) => void;
}) {
  if (records.length === 0) {
    return <p className="text-neutral-500">Aucun entretien enregistré pour ce véhicule.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {sortByDateDesc(records).map((record) => (
        <li
          key={record.id}
          className="flex items-center justify-between rounded-lg border border-neutral-200 p-3"
        >
          <div className="flex flex-col">
            <span className="font-medium">{record.title}</span>
            <span className="text-sm text-neutral-500">
              {record.date} · {formatMileage(record.mileageAtService)}
              {record.cost != null ? ` · ${formatCost(record.cost)}` : ''}
            </span>
            {record.description && (
              <span className="text-sm text-neutral-600">{record.description}</span>
            )}
          </div>
          <div className="flex gap-3 text-sm">
            <Link
              href={`/vehicles/${vehicleId}/maintenance/${record.id}/edit`}
              className="text-primary-600 hover:underline"
            >
              Modifier
            </Link>
            <button
              type="button"
              onClick={() => onDelete(record.id)}
              className="text-danger-600 hover:underline"
            >
              Supprimer
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
