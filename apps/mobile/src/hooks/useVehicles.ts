import type { NewVehicleInput, UpdateVehicleInput } from '@compagnon-meca/domain';
import { deleteAttachmentBytes } from '@compagnon-meca/domain';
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
  const { vehicleRepository, maintenanceRecordRepository, attachmentStorage } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // Read the references before the rows holding them are gone.
      const vehicle = await vehicleRepository.getById(id);
      const records = await maintenanceRecordRepository.listByVehicle(id);

      await maintenanceRecordRepository.deleteByVehicle(id);
      await vehicleRepository.delete(id);

      await deleteAttachmentBytes(attachmentStorage, [
        vehicle?.photoUri,
        ...records.flatMap((record) => record.attachments.map((attachment) => attachment.uri)),
      ]);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vehiclesKey }),
  });
}
