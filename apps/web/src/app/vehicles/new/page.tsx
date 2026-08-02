'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Page } from '@/components/Page';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import { VehicleForm } from '@/components/VehicleForm';
import { useCreateVehicle } from '@/hooks/useVehicles';

export default function NewVehiclePage() {
  const router = useRouter();
  const createVehicle = useCreateVehicle();

  return (
    <Page
      title="Ajouter un véhicule"
      subtitle="type, carte d'identité, kilométrage — les rappels en découlent"
    >
      <div className="flex max-w-[820px] flex-col gap-5">
        <Link
          href="/vehicles"
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour au garage
        </Link>

        <Card className="p-6">
          <VehicleForm
            submitLabel="Ajouter"
            onSubmit={async (input) => {
              const vehicle = await createVehicle.mutateAsync(input);
              router.push(`/vehicles/${vehicle.id}`);
            }}
          />
        </Card>
      </div>
    </Page>
  );
}
