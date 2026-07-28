import { useRouter } from 'expo-router';

import { VehicleForm } from '../../src/components/VehicleForm';
import { useCreateVehicle } from '../../src/hooks/useVehicles';

export default function NewVehicleScreen() {
  const router = useRouter();
  const createVehicle = useCreateVehicle();

  return (
    <VehicleForm
      submitLabel="Ajouter"
      onSubmit={async (input) => {
        const vehicle = await createVehicle.mutateAsync(input);
        router.replace(`/vehicles/${vehicle.id}`);
      }}
    />
  );
}
