import type { NewVehicleInput, UpdateVehicleInput } from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '../data/repository-context';

const vehiclesKey = ['vehicles'] as const;
const vehicleKey = (id: string) => ['vehicles', id] as const;

export function useVehicles() {
  const { vehicleRepository } = useRepositories();
  return useQuery({ queryKey: vehiclesKey, queryFn: () => vehicleRepository.list() });
}

export function useVehicle(id: string) {
  const { vehicleRepository } = useRepositories();
  return useQuery({ queryKey: vehicleKey(id), queryFn: () => vehicleRepository.getById(id) });
}

export function useCreateVehicle() {
  const { vehicleRepository } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewVehicleInput) => vehicleRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vehiclesKey }),
  });
}

export function useUpdateVehicle(id: string) {
  const { vehicleRepository } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateVehicleInput) => vehicleRepository.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehiclesKey });
      queryClient.invalidateQueries({ queryKey: vehicleKey(id) });
    },
  });
}

export function useDeleteVehicle() {
  const { vehicleRepository, maintenanceRecordRepository } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await maintenanceRecordRepository.deleteByVehicle(id);
      await vehicleRepository.delete(id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vehiclesKey }),
  });
}
