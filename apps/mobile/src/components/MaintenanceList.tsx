import type { Attachment, MaintenanceRecord } from '@compagnon-meca/domain';
import { formatCost, formatMileage, getInvoice, sortByDateDesc } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';

import { openInvoice } from '../lib/open-invoice';

export function MaintenanceList({
  vehicleId,
  records,
  onDelete,
}: {
  vehicleId: string;
  records: MaintenanceRecord[];
  onDelete: (id: string) => void;
}) {
  if (records.length === 0) {
    return <Text className="text-neutral-500">Aucun entretien enregistré pour ce véhicule.</Text>;
  }

  return (
    <View className="gap-3">
      {sortByDateDesc(records).map((record) => (
        <View
          key={record.id}
          className="flex-row items-center justify-between rounded-lg border border-neutral-200 p-3"
        >
          <View className="flex-1 gap-0.5">
            <Text className="font-medium text-neutral-900">{record.title}</Text>
            <Text className="text-sm text-neutral-500">
              {record.date} · {formatMileage(record.mileageAtService)}
              {record.cost != null ? ` · ${formatCost(record.cost)}` : ''}
            </Text>
            {record.description && (
              <Text className="text-sm text-neutral-600">{record.description}</Text>
            )}
            <InvoiceButton invoice={getInvoice(record)} />
          </View>
          <View className="flex-row gap-3">
            <Link href={`/vehicles/${vehicleId}/maintenance/${record.id}/edit`} asChild>
              <Pressable>
                <Text className="text-primary-600">Modifier</Text>
              </Pressable>
            </Link>
            <Pressable onPress={() => onDelete(record.id)}>
              <Text className="text-danger-600">Supprimer</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

function InvoiceButton({ invoice }: { invoice: Attachment | undefined }) {
  if (!invoice) return null;
  const { uri, fileName } = invoice;

  async function handlePress() {
    try {
      await openInvoice(uri, fileName);
    } catch (cause) {
      Alert.alert(
        'Facture',
        cause instanceof Error ? cause.message : "La facture n'a pas pu être ouverte.",
      );
    }
  }

  return (
    <Pressable onPress={handlePress} className="self-start pt-0.5">
      <Text className="text-sm text-primary-600">📄 Facture</Text>
    </Pressable>
  );
}
