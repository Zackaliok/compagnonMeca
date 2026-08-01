import type {
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '@compagnon-meca/domain';
import { deleteAttachmentBytes, orphanedUris } from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '@/data/repository-context';
import { useMaintenancePlanner } from '@/hooks/useMaintenancePlanning';

const allRecordsKey = ['maintenance-records'] as const;
const recordsKey = (vehicleId: string) => ['vehicles', vehicleId, 'maintenance-records'] as const;
const recordKey = (id: string) => ['maintenance-records', id] as const;

/** The whole fleet's history, for the calendrier and the tableau de bord. */
export function useAllMaintenanceRecords() {
  const { maintenanceRecordRepository } = useRepositories();
  return useQuery({
    queryKey: allRecordsKey,
    queryFn: () => maintenanceRecordRepository.listAll(),
  });
}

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
  const runPlanning = useMaintenancePlanner();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NewMaintenanceRecordInput) => {
      const record = await maintenanceRecordRepository.create(input);
      // The history this vehicle's milestones are projected from just
      // changed: a vidange logged today moves the next one twelve months
      // out, and leaving that until the next launch would show the user
      // a jalon their own entry has already answered.
      await runPlanning();
      return record;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: allRecordsKey });
    },
  });
}

export function useUpdateMaintenanceRecord(id: string, vehicleId: string) {
  const { maintenanceRecordRepository, attachmentStorage } = useRepositories();
  const runPlanning = useMaintenancePlanner();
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
      // A corrected date or intervention re-anchors the projections.
      await runPlanning();
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: recordKey(id) });
      queryClient.invalidateQueries({ queryKey: allRecordsKey });
    },
  });
}

export function useDeleteMaintenanceRecord(vehicleId: string) {
  const { maintenanceRecordRepository, attachmentStorage } = useRepositories();
  const runPlanning = useMaintenancePlanner();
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
      // Milestones anchored on the deleted record are now orphaned.
      await runPlanning();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recordsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: allRecordsKey });
    },
  });
}
