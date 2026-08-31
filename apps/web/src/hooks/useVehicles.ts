import type { NewVehicleInput, UpdateVehicleInput } from '@compagnon-meca/domain';
import { deleteAttachmentBytes } from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '@/data/repository-context';
import { useMaintenancePlanner } from '@/hooks/useMaintenancePlanning';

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
  const runPlanning = useMaintenancePlanner();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NewVehicleInput) => {
      const vehicle = await vehicleRepository.create(input);
      // So a new vehicle lands on the tableau de bord with its entretiens
      // à venir already worked out, instead of looking suspiciously
      // perfect until the next launch.
      await runPlanning();
      return vehicle;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vehiclesKey }),
  });
}

export function useUpdateVehicle(id: string) {
  const { vehicleRepository } = useRepositories();
  const runPlanning = useMaintenancePlanner();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateVehicleInput) => {
      const vehicle = await vehicleRepository.update(id, input);
      // A corrected odometer changes when every km-based jalon falls due.
      await runPlanning();
      return vehicle;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehiclesKey });
      queryClient.invalidateQueries({ queryKey: vehicleKey(id) });
    },
  });
}

export function useDeleteVehicle() {
  const {
    vehicleRepository,
    maintenanceRecordRepository,
    maintenanceReminderRepository,
    technicalInspectionRepository,
    bluetoothDeviceLinkRepository,
    tripRepository,
    attachmentStorage,
  } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Read the references before the rows holding them are gone.
      const vehicle = await vehicleRepository.getById(id);
      const records = await maintenanceRecordRepository.listByVehicle(id);
      const inspections = await technicalInspectionRepository.listByVehicle(id);

      await maintenanceRecordRepository.deleteByVehicle(id);
      await maintenanceReminderRepository.deleteByVehicle(id);
      await technicalInspectionRepository.deleteByVehicle(id);
      // Les trajets qui lui étaient attribués s'en vont avec lui ; les
      // appareils qui le désignaient le perdent, et ceux qui ne
      // désignaient que lui disparaissent.
      await tripRepository.deleteByVehicle(id);
      await bluetoothDeviceLinkRepository.deleteVehicleReferences(id);
      await vehicleRepository.delete(id);

      await deleteAttachmentBytes(attachmentStorage, [
        vehicle?.photoUri,
        ...records.flatMap((record) => record.attachments.map((attachment) => attachment.uri)),
        ...inspections.flatMap((inspection) =>
          inspection.attachments.map((attachment) => attachment.uri),
        ),
      ]);
    },
    // A vehicle disappearing takes its history and its entretiens à venir
    // with it, which is more than the fleet list.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
