'use client';

import { vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { Page } from '@/components/Page';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import { VehicleForm } from '@/components/VehicleForm';
import { useUpdateVehicle, useVehicle } from '@/hooks/useVehicles';

export default function EditVehiclePage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const updateVehicle = useUpdateVehicle(vehicleId);

  if (isLoading) {
    return (
      <Page title="Modifier le véhicule">
        <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>
      </Page>
    );
  }

  if (!vehicle) {
    return (
      <Page title="Modifier le véhicule">
        <p className="font-sans text-sm text-danger">Véhicule introuvable.</p>
      </Page>
    );
  }

  return (
    <Page title="Modifier le véhicule" subtitle={vehicleDisplayName(vehicle)}>
      <div className="flex max-w-[820px] flex-col gap-5">
        <Link
          href={`/vehicles/${vehicleId}`}
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour au véhicule
        </Link>

        <Card className="p-6">
          <VehicleForm
            defaultValues={vehicle}
            submitLabel="Enregistrer"
            onSubmit={async (input) => {
              await updateVehicle.mutateAsync(input);
              router.push(`/vehicles/${vehicleId}`);
            }}
          />
        </Card>
      </div>
    </Page>
  );
}
