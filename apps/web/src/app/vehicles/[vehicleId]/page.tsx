'use client';

import { formatIsoDate, formatMileage } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { ExportVehicleCsvButton } from '@/components/ExportVehicleCsvButton';
import { HealthBadge } from '@/components/HealthBadge';
import { MaintenanceEntryCard } from '@/components/MaintenanceEntryCard';
import { MaintenanceList } from '@/components/MaintenanceList';
import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';
import { useVehicleHealth } from '@/hooks/useFleetBriefing';
import { useDeleteMaintenanceRecord, useMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useDeleteVehicle, useVehicle } from '@/hooks/useVehicles';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export default function VehicleDetailPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: records } = useMaintenanceRecords(vehicleId);
  const health = useVehicleHealth(vehicleId);
  const deleteVehicle = useDeleteVehicle();
  const deleteRecord = useDeleteMaintenanceRecord(vehicleId);
  const photoUrl = useAttachmentUrl(vehicle?.photoUri);

  if (isLoading) return <p className="p-6 text-foreground-subtle">Chargement…</p>;
  if (!vehicle) return <p className="p-6 text-danger">Véhicule introuvable.</p>;

  async function handleDeleteVehicle() {
    if (!vehicle || !confirm('Supprimer ce véhicule et tout son historique ?')) return;
    await deleteVehicle.mutateAsync(vehicle.id);
    router.push('/vehicles');
  }

  function handleDeleteRecord(id: string) {
    if (!confirm('Supprimer cet entretien ?')) return;
    deleteRecord.mutate(id);
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="" className="h-20 w-20 rounded-md object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-md bg-surface-muted text-2xl text-foreground-faint">
              {vehicleTypeLabels[vehicle.type][0]}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-semibold">
              {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
            </h1>
            <p className="text-foreground-subtle">
              {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
              {vehicle.year ? ` · ${vehicle.year}` : ''}
            </p>
            <p className="text-foreground-subtle">{formatMileage(vehicle.currentMileage)}</p>
            {vehicle.registration && (
              <p className="text-foreground-subtle">{vehicle.registration}</p>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <Link href={`/vehicles/${vehicle.id}/edit`} className="text-accent hover:underline">
            Modifier
          </Link>
          <ExportVehicleCsvButton
            vehicleId={vehicle.id}
            label="Exporter le carnet"
            className="text-left text-accent hover:underline disabled:opacity-50"
          />
          <button
            type="button"
            onClick={handleDeleteVehicle}
            className="text-danger hover:underline"
          >
            Supprimer
          </button>
        </div>
      </div>

      {vehicle.notes && <p className="text-foreground-muted">{vehicle.notes}</p>}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Entretiens à venir</h2>
          <div className="flex items-center gap-3">
            {health && <HealthBadge status={health.status} score={health.score} />}
            <Link
              href={`/vehicles/${vehicle.id}/entretiens/planifier`}
              className="text-sm text-accent hover:underline"
            >
              Planifier
            </Link>
          </div>
        </div>

        {health && health.pending.length === 0 && (
          <p className="text-foreground-subtle">
            Rien de prévu. L&apos;application proposera des jalons dès qu&apos;un entretien
            approchera.
          </p>
        )}

        {health && health.pending.length > 0 && (
          <ul className="flex flex-col gap-2">
            {health.pending.slice(0, 5).map((entry) => (
              <MaintenanceEntryCard
                key={`${entry.kind}-${entry.id}`}
                entry={entry}
                vehicle={vehicle}
              />
            ))}
          </ul>
        )}

        {health && health.pending.length > 5 && (
          <Link
            href={`/calendrier?vehicule=${vehicle.id}`}
            className="text-sm text-accent hover:underline"
          >
            Voir les {health.pending.length} entretiens du calendrier
          </Link>
        )}

        {health?.lastServiceDate && (
          <p className="text-sm text-foreground-faint">
            Dernier entretien enregistré le {formatIsoDate(health.lastServiceDate)}.
          </p>
        )}
      </section>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Historique mécanique</h2>
        <Link
          href={`/vehicles/${vehicle.id}/maintenance/new`}
          className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
        >
          Ajouter un entretien
        </Link>
      </div>

      <MaintenanceList
        vehicleId={vehicle.id}
        records={records ?? []}
        onDelete={handleDeleteRecord}
      />
    </main>
  );
}
