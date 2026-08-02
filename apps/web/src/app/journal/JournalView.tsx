'use client';

import {
  formatCost,
  formatIsoDate,
  formatMileage,
  getInvoice,
  monthKey,
  plural,
  sortByDateDesc,
  vehicleDisplayName,
  type MaintenanceRecord,
  type Vehicle,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

import { ExportVehicleCsvButton } from '@/components/ExportVehicleCsvButton';
import { InvoiceLink } from '@/components/InvoiceLink';
import { Icon } from '@/components/ui/Icon';
import { Card, FilterPill, SectionLabel, StatCard } from '@/components/ui/Surface';
import { useAllMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useVehicles } from '@/hooks/useVehicles';
import { buttonStyles } from '@/lib/ui';

/**
 * Everything that has been done to the fleet, newest first.
 *
 * This is where the header's search lands, so the query lives in the URL
 * rather than in this component: a search worth doing is worth being able
 * to bookmark, and the header can hand it over without either of them
 * holding the other's state.
 */
export function JournalView() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const selectedId = searchParams.get('vehicule') ?? undefined;

  const { data: records, isLoading } = useAllMaintenanceRecords();
  const { data: vehicles } = useVehicles();

  const vehiclesById = useMemo(
    () => new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  const shown = useMemo(() => {
    const needle = normalize(query);
    return sortByDateDesc(
      (records ?? []).filter((record) => {
        if (selectedId && record.vehicleId !== selectedId) return false;
        if (!needle) return true;
        return normalize(searchableText(record, vehiclesById.get(record.vehicleId))).includes(
          needle,
        );
      }),
    );
  }, [records, selectedId, query, vehiclesById]);

  const total = shown.reduce((sum, record) => sum + (record.cost ?? 0), 0);
  const months = new Set(shown.map((record) => monthKey(record.date))).size;

  /** Keeps whichever filter isn't being changed. */
  const hrefWith = (params: { vehicule?: string; q?: string }) => {
    const next = new URLSearchParams();
    const vehicule = 'vehicule' in params ? params.vehicule : selectedId;
    const q = 'q' in params ? params.q : query;
    if (vehicule) next.set('vehicule', vehicule);
    if (q) next.set('q', q);
    const search = next.toString();
    return search ? `/journal?${search}` : '/journal';
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          value={shown.length}
          label={`entretien${plural(shown.length)} enregistré${plural(shown.length)}`}
        />
        <StatCard value={formatCost(total)} label="cumul dépenses" />
        <StatCard
          value={formatCost(shown.length ? Math.round(total / shown.length) : 0)}
          label="coût moyen"
        />
        <StatCard value={months} label={`mois couvert${plural(months)}`} />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {vehicles && vehicles.length > 1 && (
          <>
            <FilterPill href={hrefWith({ vehicule: undefined })} active={!selectedId}>
              Tous
            </FilterPill>
            {vehicles.map((vehicle) => (
              <FilterPill
                key={vehicle.id}
                href={hrefWith({ vehicule: vehicle.id })}
                active={selectedId === vehicle.id}
              >
                {vehicleDisplayName(vehicle)}
              </FilterPill>
            ))}
          </>
        )}

        {query && (
          <Link
            href={hrefWith({ q: undefined })}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-accent-soft px-3.5 font-mono text-[11px] font-semibold text-accent"
          >
            « {query} »
            <Icon name="close" size={12} />
          </Link>
        )}

        <div className="flex-1" />

        {selectedId && (
          <ExportVehicleCsvButton
            vehicleId={selectedId}
            label="Exporter le carnet (CSV)"
            className={buttonStyles.secondary}
          />
        )}
      </div>

      {isLoading && <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}

      {!isLoading && shown.length === 0 && (
        <Card className="p-8">
          <p className="font-sans text-[13.5px] text-foreground-subtle">
            {query
              ? `Aucun entretien ne correspond à « ${query} ».`
              : 'Aucun entretien enregistré pour le moment.'}
          </p>
        </Card>
      )}

      {shown.length > 0 && (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[120px_minmax(0,1fr)_150px_130px_100px] gap-4 bg-surface-muted px-6 py-4 lg:grid">
            <SectionLabel>Date</SectionLabel>
            <SectionLabel>Intervention</SectionLabel>
            <SectionLabel>Véhicule</SectionLabel>
            <SectionLabel>Compteur</SectionLabel>
            <SectionLabel className="text-right">Coût</SectionLabel>
          </div>

          <ul className="flex flex-col">
            {shown.map((record) => {
              const vehicle = vehiclesById.get(record.vehicleId);
              const invoice = getInvoice(record);

              return (
                <li
                  key={record.id}
                  className="grid grid-cols-1 gap-2 border-t border-line px-6 py-4 first:border-t-0 lg:grid-cols-[120px_minmax(0,1fr)_150px_130px_100px] lg:items-center lg:gap-4"
                >
                  <span className="font-mono text-xs leading-none text-foreground-subtle">
                    {formatIsoDate(record.date)}
                  </span>

                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid h-8 w-8 flex-none place-items-center rounded-md bg-surface-muted text-accent">
                      <Icon name="wrench" size={15} />
                    </span>
                    <span className="flex min-w-0 flex-col items-start gap-1">
                      <Link
                        href={`/vehicles/${record.vehicleId}/maintenance/${record.id}/edit`}
                        className="truncate font-sans text-[13.5px] font-semibold leading-tight text-foreground hover:text-accent"
                      >
                        {record.title}
                      </Link>
                      {invoice && <InvoiceLink invoice={invoice} />}
                    </span>
                  </span>

                  <span className="truncate font-sans text-xs text-foreground-subtle">
                    {vehicle ? vehicleDisplayName(vehicle) : '—'}
                  </span>

                  <span className="font-mono text-xs leading-none text-foreground-subtle">
                    {formatMileage(record.mileageAtService)}
                  </span>

                  <span className="font-display text-[13px] font-bold leading-none text-foreground lg:text-right">
                    {record.cost != null ? formatCost(record.cost) : '—'}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

/** Lowercased and stripped of accents, so "chaine" finds "chaîne". */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

function searchableText(record: MaintenanceRecord, vehicle?: Vehicle): string {
  return [record.title, record.description, vehicle && vehicleDisplayName(vehicle)]
    .filter(Boolean)
    .join(' ');
}
