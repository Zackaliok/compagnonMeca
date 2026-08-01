import {
  BACKUP_MIME_TYPES,
  backupFileName,
  vehicleDisplayName,
  type RestoreSummary,
} from '@compagnon-meca/domain';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { ExportVehicleCsvButton } from '../src/components/ExportVehicleCsvButton';
import { ThemeSwitcher } from '../src/components/ThemeSwitcher';
import { useExportBackupJson, useImportBackupJson } from '../src/hooks/useBackup';
import { useVehicles } from '../src/hooks/useVehicles';
import { describeImportError } from '../src/lib/backup-error-messages';
import { shareTextFile } from '../src/lib/share-file';
import { vehicleTypeLabels } from '../src/lib/vehicle-type-labels';

export default function BackupScreen() {
  const exportJson = useExportBackupJson();
  const importJson = useImportBackupJson();
  const { data: vehicles } = useVehicles();

  const [restored, setRestored] = useState<RestoreSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExportJson() {
    setError(null);
    setRestored(null);
    try {
      const contents = await exportJson.mutateAsync();
      await shareTextFile(contents, backupFileName(), BACKUP_MIME_TYPES.json);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "L'export a échoué.");
    }
  }

  async function handleImport() {
    setError(null);
    setRestored(null);

    const picked = await DocumentPicker.getDocumentAsync({
      type: ['application/json'],
      copyToCacheDirectory: true,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return;

    Alert.alert(
      'Restaurer cette sauvegarde ?',
      'Toutes les données actuellement dans l’application seront remplacées par le contenu du fichier.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Restaurer',
          style: 'destructive',
          onPress: async () => {
            try {
              setRestored(await importJson.mutateAsync(await new File(asset.uri).text()));
            } catch (cause) {
              setError(describeImportError(cause));
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView className="flex-1 bg-background p-4" contentContainerClassName="gap-8 pb-8">
      <View className="gap-3">
        <Text className="text-lg font-semibold text-foreground">Apparence</Text>
        <Text className="text-foreground-muted">
          L&apos;application suit le thème de votre appareil. Choisissez Clair ou Sombre pour le
          forcer.
        </Text>
        <ThemeSwitcher />
      </View>

      <View className="gap-3">
        <Text className="text-lg font-semibold text-foreground">Sauvegarder</Text>
        <Text className="text-foreground-muted">
          Le fichier de sauvegarde contient tous vos véhicules, leur historique d&apos;entretien,
          leurs entretiens à venir et leurs photos. Conservez-le en lieu sûr : c&apos;est votre
          seule copie, l&apos;application ne stocke rien en ligne.
        </Text>
        <Pressable
          onPress={handleExportJson}
          disabled={exportJson.isPending}
          className="items-center rounded-md bg-accent px-4 py-3 disabled:opacity-50"
        >
          <Text className="font-medium text-on-accent">
            {exportJson.isPending ? 'Préparation…' : 'Exporter la sauvegarde (JSON)'}
          </Text>
        </Pressable>
      </View>

      <View className="gap-3">
        <Text className="text-lg font-semibold text-foreground">
          Le carnet d&apos;entretien d&apos;un véhicule
        </Text>
        <Text className="text-foreground-muted">
          Un fichier CSV par véhicule : sa fiche et tout son historique, à ouvrir dans Excel ou
          LibreOffice, à imprimer ou à envoyer à un acheteur ou au garage qui va travailler dessus.
          Chaque fichier ne parle que du véhicule choisi. Il ne peut pas être réimporté — c&apos;est
          la sauvegarde JSON qui sert à ça.
        </Text>

        {vehicles?.length === 0 && (
          <Text className="text-foreground-subtle">
            Aucun véhicule à exporter pour l&apos;instant.
          </Text>
        )}

        {vehicles?.map((vehicle) => (
          <View key={vehicle.id} className="gap-2 rounded-md border border-line p-3">
            <View>
              <Text className="font-medium text-foreground">{vehicleDisplayName(vehicle)}</Text>
              <Text className="text-foreground-subtle">
                {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
                {vehicle.registration ? ` · ${vehicle.registration}` : ''}
              </Text>
            </View>
            <ExportVehicleCsvButton vehicleId={vehicle.id} label="Envoyer le carnet (CSV)" />
          </View>
        ))}
      </View>

      <View className="gap-3">
        <Text className="text-lg font-semibold text-foreground">Restaurer</Text>
        <Text className="text-foreground-muted">
          Charger une sauvegarde JSON remplace intégralement les données actuellement dans
          l&apos;application. Une confirmation vous sera demandée. Les factures PDF ne sont pas dans
          le fichier de sauvegarde : une restauration les efface.
        </Text>
        <Pressable
          onPress={handleImport}
          disabled={importJson.isPending}
          className="items-center rounded-md border border-danger px-4 py-3 disabled:opacity-50"
        >
          <Text className="font-medium text-danger">
            {importJson.isPending ? 'Restauration…' : 'Choisir un fichier de sauvegarde'}
          </Text>
        </Pressable>
      </View>

      {restored && (
        <View className="gap-1 rounded-md border border-success bg-success-soft p-3">
          <Text>
            Sauvegarde restaurée : {restored.vehicles} véhicule
            {restored.vehicles > 1 ? 's' : ''}, {restored.maintenanceRecords} entretien
            {restored.maintenanceRecords > 1 ? 's' : ''} et {restored.maintenanceReminders}{' '}
            entretien{restored.maintenanceReminders > 1 ? 's' : ''} à venir.
          </Text>
          {restored.photosSkipped > 0 && (
            <Text className="text-foreground-muted">
              {restored.photosSkipped} photo{restored.photosSkipped > 1 ? 's' : ''} n&apos;
              {restored.photosSkipped > 1 ? 'ont' : 'a'} pas pu être restaurée
              {restored.photosSkipped > 1 ? 's' : ''}.
            </Text>
          )}
        </View>
      )}
      {error && <Text className="text-danger">{error}</Text>}
    </ScrollView>
  );
}
