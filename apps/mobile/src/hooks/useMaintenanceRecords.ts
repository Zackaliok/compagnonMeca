import type {
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '../data/repository-context';

const recordsKey = (vehicleId: string) => ['vehicles', vehicleId, 'maintenance-records'] as const;
const recordKey = (id: string) => ['maintenance-records', id] as const;

export function useMaintenanceRecords(vehicleId: string) {
  const { maintenanceRecordRepository } = useRepositories();
  return useQuery({
    queryKey: recordsKey(vehicleId),
    queryFn: () => maintenanceRecordRepository.listByVehicle(vehicleId),
  });
}

export function useMaintenanceRecord(id: string) {
  const { maintenanceRecordRepository } = useRepositories();
  return useQuery({
    queryKey: recordKey(id),
    queryFn: () => maintenanceRecordRepository.getById(id),
  });
}

export function useCreateMaintenanceRecord(vehicleId: string) {
  const { maintenanceRecordRepository } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewMaintenanceRecordInput) => maintenanceRecordRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) }),
  });
}

export function useUpdateMaintenanceRecord(id: string, vehicleId: string) {
  const { maintenanceRecordRepository } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMaintenanceRecordInput) =>
      maintenanceRecordRepository.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: recordKey(id) });
    },
  });
}

export function useDeleteMaintenanceRecord(vehicleId: string) {
  const { maintenanceRecordRepository } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => maintenanceRecordRepository.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) }),
  });
}
