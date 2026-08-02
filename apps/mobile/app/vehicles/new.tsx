import { useRouter } from 'expo-router';

import { useToast } from '../../src/components/ui/Toast';
import { VehicleOnboarding } from '../../src/components/VehicleOnboarding';
import { useCreateVehicle } from '../../src/hooks/useVehicles';

export default function NewVehicleScreen() {
  const router = useRouter();
  const createVehicle = useCreateVehicle();
  const toast = useToast();

  return (
    <VehicleOnboarding
      onSubmit={async (input) => {
        const vehicle = await createVehicle.mutateAsync(input);
        router.replace(`/vehicles/${vehicle.id}`);
        toast.show('Véhicule ajouté au garage');
      }}
    />
  );
}
