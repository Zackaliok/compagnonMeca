import {
  BACKUP_MIME_TYPES,
  createBackup,
  exportVehicleMaintenanceCsv,
  parseBackup,
  restoreBackup,
  serializeBackup,
  vehicleExportFileName,
  type RestoreSummary,
} from '@compagnon-meca/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '../data/repository-context';
import { shareTextFile } from '../lib/share-file';
import { vehicleTypeLabels } from '../lib/vehicle-type-labels';

export function useExportBackupJson() {
  const repositories = useRepositories();
  return useMutation({
    mutationFn: async () => serializeBackup(await createBackup(repositories)),
  });
}

/**
 * One CSV per vehicle — see `exportVehicleMaintenanceCsv` for why. The
 * share sheet is opened from here rather than by the caller, because the
 * same button appears on two screens and there's nothing useful to do with
 * the file contents on mobile besides sharing them.
 */
export function useShareVehicleCsv() {
  const { vehicleRepository, maintenanceRecordRepository, technicalInspectionRepository } =
    useRepositories();
  return useMutation({
    mutationFn: async (vehicleId: string) => {
      const vehicle = await vehicleRepository.getById(vehicleId);
      if (!vehicle) throw new Error('Véhicule introuvable.');

      const maintenanceRecords = await maintenanceRecordRepository.listByVehicle(vehicleId);
      const technicalInspections = await technicalInspectionRepository.listByVehicle(vehicleId);
      const contents = exportVehicleMaintenanceCsv({
        vehicle,
        maintenanceRecords,
        technicalInspections,
        vehicleTypeLabels,
      });

      await shareTextFile(contents, vehicleExportFileName(vehicle), BACKUP_MIME_TYPES.csv);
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
