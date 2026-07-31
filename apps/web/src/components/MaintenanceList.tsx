'use client';

import type { MaintenanceRecord } from '@compagnon-meca/domain';
import { formatCost, formatMileage, getInvoice, sortByDateDesc } from '@compagnon-meca/domain';
import Link from 'next/link';

import { InvoiceLink } from '@/components/InvoiceLink';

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
    return <p className="text-foreground-subtle">Aucun entretien enregistré pour ce véhicule.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {sortByDateDesc(records).map((record) => {
        const invoice = getInvoice(record);

        return (
          <li
            key={record.id}
            className="flex items-center justify-between rounded-lg border border-line p-3"
          >
            <div className="flex flex-col items-start">
              <span className="font-medium">{record.title}</span>
              <span className="text-sm text-foreground-subtle">
                {record.date} · {formatMileage(record.mileageAtService)}
                {record.cost != null ? ` · ${formatCost(record.cost)}` : ''}
              </span>
              {record.description && (
                <span className="text-sm text-foreground-muted">{record.description}</span>
              )}
              {invoice && <InvoiceLink invoice={invoice} />}
            </div>
            <div className="flex gap-3 text-sm">
              <Link
                href={`/vehicles/${vehicleId}/maintenance/${record.id}/edit`}
                className="text-accent hover:underline"
              >
                Modifier
              </Link>
              <button
                type="button"
                onClick={() => onDelete(record.id)}
                className="text-danger hover:underline"
              >
                Supprimer
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
