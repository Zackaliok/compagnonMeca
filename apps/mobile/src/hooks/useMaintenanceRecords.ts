import type {
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '@compagnon-meca/domain';
import { deleteAttachmentBytes, orphanedUris } from '@compagnon-meca/domain';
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
  const { maintenanceRecordRepository, attachmentStorage } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateMaintenanceRecordInput) => {
      const previous = await maintenanceRecordRepository.getById(id);
      const updated = await maintenanceRecordRepository.update(id, input);

      // A replaced or removed invoice is unreachable once the record no
      // longer points at it, and a PDF is worth more than a stale row.
      if (previous) {
        await deleteAttachmentBytes(
          attachmentStorage,
          orphanedUris(previous.attachments, updated.attachments),
        );
      }
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: recordKey(id) });
    },
  });
}

export function useDeleteMaintenanceRecord(vehicleId: string) {
  const { maintenanceRecordRepository, attachmentStorage } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const record = await maintenanceRecordRepository.getById(id);
      await maintenanceRecordRepository.delete(id);
      // After the record is gone: nothing else references its invoice.
      await deleteAttachmentBytes(
        attachmentStorage,
        (record?.attachments ?? []).map((attachment) => attachment.uri),
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) }),
  });
}
