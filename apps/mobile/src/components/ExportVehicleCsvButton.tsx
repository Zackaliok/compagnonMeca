import { Pressable, Text, View } from 'react-native';

import { useShareVehicleCsv } from '../hooks/useBackup';

interface ExportVehicleCsvButtonProps {
  vehicleId: string;
  label?: string;
  className?: string;
  textClassName?: string;
}

/** Shares one vehicle's maintenance log as a CSV document. */
export function ExportVehicleCsvButton({
  vehicleId,
  label = 'Exporter le carnet (CSV)',
  className = 'items-center rounded-md border border-line-strong px-4 py-3 disabled:opacity-50',
  textClassName = 'font-medium text-foreground-muted',
}: ExportVehicleCsvButtonProps) {
  const exportCsv = useShareVehicleCsv();

  return (
    <View className="gap-1">
      <Pressable
        onPress={() => exportCsv.mutate(vehicleId)}
        disabled={exportCsv.isPending}
        className={className}
      >
        <Text className={textClassName}>{exportCsv.isPending ? 'Préparation…' : label}</Text>
      </Pressable>
      {exportCsv.isError && (
        <Text className="text-danger">
          {exportCsv.error instanceof Error ? exportCsv.error.message : "L'export a échoué."}
        </Text>
      )}
    </View>
  );
}
