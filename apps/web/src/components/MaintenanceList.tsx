'use client';

import type { MaintenanceRecord } from '@compagnon-meca/domain';
import {
  formatCost,
  formatIsoDate,
  formatMileage,
  getInvoice,
  sortByDateDesc,
} from '@compagnon-meca/domain';
import Link from 'next/link';

import { InvoiceLink } from '@/components/InvoiceLink';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Surface';

/**
 * One véhicule's history, as the maquette's table: a header row of
 * monospaced caps, then one line per entretien.
 *
 * It stays a `<ul>` rather than a `<table>` — the rows carry actions and
 * a wrapping notes line, which a table cell handles badly, and a list of
 * entretiens is what this is. The columns are a grid, and they stack on
 * narrow screens.
 */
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
    return (
      <p className="font-sans text-[13.5px] text-foreground-subtle">
        Aucun entretien enregistré pour ce véhicule.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="hidden grid-cols-[104px_minmax(0,1fr)_120px_92px_76px] gap-3.5 border-b border-line px-3.5 pb-3 md:grid">
        <SectionLabel>Date</SectionLabel>
        <SectionLabel>Intervention</SectionLabel>
        <SectionLabel>Compteur</SectionLabel>
        <SectionLabel className="text-right">Coût</SectionLabel>
        <span />
      </div>

      <ul className="flex flex-col">
        {sortByDateDesc(records).map((record) => {
          const invoice = getInvoice(record);

          return (
            <li
              key={record.id}
              className="grid grid-cols-1 gap-2 border-b border-line px-3.5 py-4 md:grid-cols-[104px_minmax(0,1fr)_120px_92px_76px] md:items-center md:gap-3.5"
            >
              <span className="font-mono text-xs leading-none text-foreground-subtle">
                {formatIsoDate(record.date)}
              </span>

              <span className="flex min-w-0 flex-col items-start gap-1">
                <span className="font-sans text-[13.5px] font-semibold leading-tight text-foreground">
                  {record.title}
                </span>
                {record.description && (
                  <span className="font-sans text-xs leading-snug text-foreground-subtle">
                    {record.description}
                  </span>
                )}
                {invoice && <InvoiceLink invoice={invoice} />}
              </span>

              <span className="font-mono text-xs leading-none text-foreground-subtle">
                {formatMileage(record.mileageAtService)}
              </span>

              <span className="font-display text-[13px] font-bold leading-none text-foreground md:text-right">
                {record.cost != null ? formatCost(record.cost) : '—'}
              </span>

              <span className="flex items-center gap-1 md:justify-end">
                <Link
                  href={`/vehicles/${vehicleId}/maintenance/${record.id}/edit`}
                  aria-label={`Modifier « ${record.title} »`}
                  title="Modifier"
                  className="grid h-8 w-8 place-items-center rounded-sm text-foreground-subtle transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <Icon name="edit" size={15} />
                </Link>
                <button
                  type="button"
                  onClick={() => onDelete(record.id)}
                  aria-label={`Supprimer « ${record.title} »`}
                  title="Supprimer"
                  className="grid h-8 w-8 place-items-center rounded-sm text-foreground-subtle transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Icon name="trash" size={15} />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
