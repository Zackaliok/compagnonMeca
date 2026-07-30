import {
  createBackup,
  exportMaintenanceCsv,
  parseBackup,
  restoreBackup,
  serializeBackup,
  type RestoreSummary,
} from '@compagnon-meca/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '../data/repository-context';
import { vehicleTypeLabels } from '../lib/vehicle-type-labels';

export function useExportBackupJson() {
  const repositories = useRepositories();
  return useMutation({
    mutationFn: async () => serializeBackup(await createBackup(repositories)),
  });
}

export function useExportCsv() {
  const { vehicleRepository, maintenanceRecordRepository } = useRepositories();
  return useMutation({
    mutationFn: async () => {
      const vehicles = await vehicleRepository.list();
      const maintenanceRecords = (
        await Promise.all(vehicles.map((v) => maintenanceRecordRepository.listByVehicle(v.id)))
      ).flat();

      return exportMaintenanceCsv({ vehicles, maintenanceRecords, vehicleTypeLabels });
    },
  });
}

export function useImportBackupJson() {
  const repositories = useRepositories();
  const queryClient = useQueryClient();

  return useMutation<RestoreSummary, Error, string>({
    mutationFn: (fileContents) => restoreBackup(parseBackup(fileContents), repositories),
    // Everything on screen was just replaced wholesale, so drop the whole
    // cache rather than trying to name each affected key.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
