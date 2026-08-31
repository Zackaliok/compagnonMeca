import {
  BACKUP_MIME_TYPES,
  backupFileName,
  formatCost,
  getTotalCost,
  plural,
  vehicleDisplayName,
  type RestoreSummary,
} from '@compagnon-meca/domain';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { ExportVehicleCsvButton } from '../src/components/ExportVehicleCsvButton';
import { ThemeSwitcher } from '../src/components/ThemeSwitcher';
import { SectionLabel, StatTile } from '../src/components/ui/Surface';
import { useExportBackupJson, useImportBackupJson } from '../src/hooks/useBackup';
import { useAllMaintenanceRecords } from '../src/hooks/useMaintenanceRecords';
import { useVehicles } from '../src/hooks/useVehicles';
import { describeImportError } from '../src/lib/backup-error-messages';
import { shareTextFile } from '../src/lib/share-file';
import { vehicleTypeLabels } from '../src/lib/vehicle-type-labels';

export default function ProfileScreen() {
  const exportJson = useExportBackupJson();
  const importJson = useImportBackupJson();
  const { data: vehicles } = useVehicles();
  const { data: records } = useAllMaintenanceRecords();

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
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-6 px-5 pb-8 pt-1">
      <Text className="font-display text-[26px] font-bold tracking-tight text-foreground">
        Profil
      </Text>

      <View className="flex-row gap-2.5">
        <StatTile
          value={String(vehicles?.length ?? 0)}
          label={`véhicule${plural(vehicles?.length ?? 0)}`}
        />
        <StatTile
          value={String(records?.length ?? 0)}
          label={`entretien${plural(records?.length ?? 0)}`}
        />
        <StatTile value={formatCost(getTotalCost(records ?? []))} label="dépensés" />
      </View>

      <View className="gap-3">
        <SectionLabel>Trajets</SectionLabel>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          Les kilomètres se comptent tout seuls pendant que vous roulez, dès qu&apos;un appareil
          Bluetooth lié à un véhicule est connecté.
        </Text>
        <View className="flex-row gap-3">
          <Link href="/trajets" asChild>
            <Pressable className="h-12 flex-1 items-center justify-center rounded-xl border border-line bg-surface">
              <Text className="text-sm font-semibold text-foreground">Mes trajets</Text>
            </Pressable>
          </Link>
          <Link href="/appareils" asChild>
            <Pressable className="h-12 flex-1 items-center justify-center rounded-xl border border-line bg-surface">
              <Text className="text-sm font-semibold text-foreground">Appareils</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      <View className="gap-3">
        <SectionLabel>Apparence</SectionLabel>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          L&apos;application suit le thème de votre appareil. Choisissez Clair ou Sombre pour le
          forcer.
        </Text>
        <ThemeSwitcher />
      </View>

      <View className="gap-3">
        <SectionLabel>Sauvegarder</SectionLabel>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          Le fichier contient tous vos véhicules, leur historique d&apos;entretien, leurs entretiens
          à venir et leurs photos. Conservez-le en lieu sûr : c&apos;est votre seule copie,
          l&apos;application ne stocke rien en ligne.
        </Text>
        <Pressable
          onPress={handleExportJson}
          disabled={exportJson.isPending}
          className="items-center rounded-xl bg-accent px-4 py-4"
        >
          <Text className="font-display text-sm font-bold text-on-accent">
            {exportJson.isPending ? 'Préparation…' : 'Exporter la sauvegarde (JSON)'}
          </Text>
        </Pressable>
      </View>

      <View className="gap-3">
        <SectionLabel>Carnet d&apos;un véhicule</SectionLabel>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          Un CSV par véhicule : sa fiche et tout son historique, à envoyer à un acheteur ou au
          garage. Il ne peut pas être réimporté — c&apos;est la sauvegarde JSON qui sert à ça.
        </Text>

        {vehicles?.length === 0 && (
          <Text className="text-foreground-subtle">
            Aucun véhicule à exporter pour l&apos;instant.
          </Text>
        )}

        {vehicles?.map((vehicle) => (
          <View key={vehicle.id} className="gap-2.5 rounded-xl border border-line bg-surface p-4">
            <View className="gap-1">
              <Text className="font-display text-[15px] font-bold text-foreground">
                {vehicleDisplayName(vehicle)}
              </Text>
              <Text className="font-mono text-[11px] text-foreground-subtle">
                {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
                {vehicle.registration ? ` · ${vehicle.registration}` : ''}
              </Text>
            </View>
            <ExportVehicleCsvButton
              vehicleId={vehicle.id}
              label="Envoyer le carnet (CSV)"
              className="items-center rounded-lg border border-line-strong px-4 py-3"
              textClassName="text-[13px] font-semibold text-foreground"
            />
          </View>
        ))}
      </View>

      <View className="gap-3">
        <SectionLabel>Restaurer</SectionLabel>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          Charger une sauvegarde remplace intégralement les données actuelles. Une confirmation vous
          sera demandée. Les factures PDF ne sont pas dans le fichier : une restauration les efface.
        </Text>
        <Pressable
          onPress={handleImport}
          disabled={importJson.isPending}
          className="items-center rounded-xl border border-danger px-4 py-4"
        >
          <Text className="text-sm font-semibold text-danger">
            {importJson.isPending ? 'Restauration…' : 'Choisir un fichier de sauvegarde'}
          </Text>
        </Pressable>
      </View>

      {restored && (
        <View className="gap-1 rounded-xl border border-success bg-success-soft p-4">
          <Text className="text-[13px] text-foreground">
            Sauvegarde restaurée : {restored.vehicles} véhicule
            {plural(restored.vehicles)}, {restored.maintenanceRecords} entretien
            {plural(restored.maintenanceRecords)} et {restored.maintenanceReminders} entretien
            {plural(restored.maintenanceReminders)} à venir.
          </Text>
          {restored.trips > 0 && (
            <Text className="text-[13px] text-foreground">
              {restored.trips} trajet{plural(restored.trips)} mesuré{plural(restored.trips)} et{' '}
              {restored.bluetoothDeviceLinks} appareil{plural(restored.bluetoothDeviceLinks)} lié
              {plural(restored.bluetoothDeviceLinks)}.
            </Text>
          )}
          {restored.photosSkipped > 0 && (
            <Text className="text-[13px] text-foreground-muted">
              {restored.photosSkipped} photo{plural(restored.photosSkipped)} n&apos;
              {restored.photosSkipped > 1 ? 'ont' : 'a'} pas pu être restaurée
              {plural(restored.photosSkipped)}.
            </Text>
          )}
        </View>
      )}
      {error && <Text className="text-danger">{error}</Text>}

      <Text className="text-center font-mono text-[10px] text-foreground-faint">
        compagnonMeca — vos données restent sur cet appareil.
      </Text>
    </ScrollView>
  );
}
