'use client';

import { BACKUP_MIME_TYPES } from '@compagnon-meca/domain';

import { useExportVehicleCsv } from '@/hooks/useBackup';
import { downloadTextFile } from '@/lib/download-file';

interface ExportVehicleCsvButtonProps {
  vehicleId: string;
  label?: string;
  className?: string;
}

/** Downloads one vehicle's maintenance log as a CSV document. */
export function ExportVehicleCsvButton({
  vehicleId,
  label = 'Exporter le carnet (CSV)',
  className,
}: ExportVehicleCsvButtonProps) {
  const exportCsv = useExportVehicleCsv();

  function handleClick() {
    exportCsv.mutate(vehicleId, {
      onSuccess: ({ fileName, contents }) =>
        downloadTextFile(contents, fileName, BACKUP_MIME_TYPES.csv),
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={exportCsv.isPending}
        className={className}
      >
        {exportCsv.isPending ? 'Préparation…' : label}
      </button>
      {exportCsv.isError && (
        <p className="text-sm text-danger-600">L&apos;export n&apos;a pas pu être créé.</p>
      )}
    </>
  );
}
