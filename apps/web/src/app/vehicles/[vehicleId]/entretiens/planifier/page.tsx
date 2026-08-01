'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { PlannedMaintenanceForm } from '@/components/PlannedMaintenanceForm';
import { usePlanMaintenance } from '@/hooks/useMaintenanceReminders';
import { useVehicle } from '@/hooks/useVehicles';

export default function PlanMaintenancePage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();
  const { data: vehicle } = useVehicle(vehicleId);
  const planMaintenance = usePlanMaintenance(vehicleId);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <Link href={`/vehicles/${vehicleId}`} className="text-sm text-accent hover:underline">
        ← Retour au véhicule
      </Link>
      <h1 className="text-2xl font-semibold">Planifier un entretien</h1>
      {vehicle && (
        <p className="text-foreground-muted">
          {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
        </p>
      )}

      <PlannedMaintenanceForm
        submitLabel="Ajouter au calendrier"
        onSubmit={async (values) => {
          await planMaintenance.mutateAsync(values);
          router.push(`/calendrier?vehicule=${vehicleId}`);
        }}
      />

      {planMaintenance.isError && (
        <p className="text-sm text-danger">L&apos;entretien n&apos;a pas pu être enregistré.</p>
      )}
    </main>
  );
}
