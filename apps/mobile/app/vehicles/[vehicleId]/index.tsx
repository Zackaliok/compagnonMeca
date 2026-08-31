import {
  buildSpecSheet,
  describeDeviceLink,
  engineTypeLabels,
  formatCost,
  formatIsoDate,
  formatMileage,
  formatTripDistance,
  getTotalCost,
  linksForVehicle,
  sortByDateDesc,
  supportsTechnicalInspection,
  totalsByVehicle,
  vehicleDisplayName,
} from '@compagnon-meca/domain';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { MaintenanceEntryCard } from '../../../src/components/MaintenanceEntryCard';
import { OdometerSheet } from '../../../src/components/OdometerSheet';
import { Icon } from '../../../src/components/ui/Icon';
import { ScoreDial } from '../../../src/components/ui/ScoreRing';
import { SegmentedControl } from '../../../src/components/ui/SegmentedControl';
import { DetailList, DetailRow, SectionLabel } from '../../../src/components/ui/Surface';
import { VehicleSilhouette } from '../../../src/components/ui/VehicleSilhouette';
import { useVehicleHealth } from '../../../src/hooks/useFleetBriefing';
import {
  useDeleteMaintenanceRecord,
  useMaintenanceRecords,
} from '../../../src/hooks/useMaintenanceRecords';
import { useInspectionStanding } from '../../../src/hooks/useTechnicalInspections';
import { useBluetoothDeviceLinks, useTrips } from '../../../src/hooks/useTrips';
import { useDeleteVehicle, useVehicle } from '../../../src/hooks/useVehicles';
import {
  describeInspectionDeadline,
  inspectionStatusStyles,
} from '../../../src/lib/inspection-presentation';
import {
  describeEntryRemaining,
  entryProgress,
  statusStyles,
} from '../../../src/lib/maintenance-presentation';
import { vehicleTypeLabels } from '../../../src/lib/vehicle-type-labels';
import { useThemeColors } from '../../../src/theme/useThemeColors';

export default function VehicleDetailScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const [tab, setTab] = useState<'apercu' | 'journal'>('apercu');
  const [odometerOpen, setOdometerOpen] = useState(false);

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: records } = useMaintenanceRecords(vehicleId);
  const health = useVehicleHealth(vehicleId);
  const inspectionStanding = useInspectionStanding(vehicleId);
  const { data: trips } = useTrips();
  const { data: deviceLinks } = useBluetoothDeviceLinks();
  const deleteVehicle = useDeleteVehicle();
  const deleteRecord = useDeleteMaintenanceRecord(vehicleId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors['foreground-subtle']} />
      </View>
    );
  }
  if (!vehicle) {
    return (
      <View className="flex-1 bg-background p-5">
        <Text className="text-danger">Véhicule introuvable.</Text>
      </View>
    );
  }

  function handleDeleteVehicle() {
    Alert.alert('Supprimer ce véhicule ?', 'Tout son historique sera aussi supprimé.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteVehicle.mutateAsync(vehicleId);
          router.replace('/vehicles');
        },
      },
    ]);
  }

  function handleDeleteRecord(id: string) {
    Alert.alert('Supprimer cet entretien ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteRecord.mutate(id) },
    ]);
  }

  const next = health?.next;
  const history = sortByDateDesc(records ?? []);
  const totalCost = getTotalCost(records ?? []);
  const specSheet = buildSpecSheet(vehicle);
  const tripTotals = totalsByVehicle(trips ?? []).get(vehicle.id);
  const vehicleLinks = linksForVehicle(deviceLinks ?? [], vehicle.id);

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="pb-32">
        {/* The maquette's raised header block, rounded off at the bottom. */}
        <View className="gap-4 rounded-b-3xl bg-surface px-5 pb-6">
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Retour"
              className="h-11 w-11 items-center justify-center rounded-md bg-surface-raised"
            >
              <View style={{ transform: [{ rotate: '180deg' }] }}>
                <Icon name="chevron" size={18} color={colors.foreground} />
              </View>
            </Pressable>
            <View className="flex-row gap-2">
              <Link href={`/vehicles/${vehicle.id}/edit`} asChild>
                <Pressable className="h-11 items-center justify-center rounded-md bg-surface-raised px-4">
                  <Text className="text-[13px] font-semibold text-foreground">Modifier</Text>
                </Pressable>
              </Link>
              <Pressable
                onPress={handleDeleteVehicle}
                className="h-11 items-center justify-center rounded-md bg-surface-raised px-4"
              >
                <Text className="text-[13px] font-semibold text-danger">Supprimer</Text>
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-end justify-between gap-3.5">
            <View className="flex-1 gap-1.5">
              <Text className="font-display text-[27px] font-bold tracking-tight text-foreground">
                {vehicleDisplayName(vehicle)}
              </Text>
              <Text className="font-mono text-xs text-foreground-subtle">
                {[vehicle.year, vehicle.registration ?? vehicleTypeLabels[vehicle.type]]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            {health && <ScoreDial score={health.score} status={health.status} size={62} />}
          </View>

          <View className="h-36 items-center justify-center overflow-hidden rounded-2xl">
            {vehicle.photoUri ? (
              <Image source={{ uri: vehicle.photoUri }} className="h-full w-full" />
            ) : (
              <VehicleSilhouette type={vehicle.type} width={280} />
            )}
          </View>
        </View>

        <View className="gap-4 px-5 pt-5">
          <View className="flex-row gap-2.5">
            <SpecTile
              label="Compteur"
              value={formatMileage(vehicle.currentMileage)}
              onPress={() => setOdometerOpen(true)}
              actionLabel="Relever le compteur"
            />
            <SpecTile
              label="Moteur"
              value={
                vehicle.engine ??
                (vehicle.engineType && engineTypeLabels[vehicle.engineType]) ??
                '—'
              }
            />
            <SpecTile label="Huile" value={vehicle.oilGrade ?? '—'} />
          </View>

          {next && (
            <View className="gap-3 rounded-2xl bg-accent-soft p-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 font-display text-[15px] font-bold text-foreground">
                  {next.title}
                </Text>
                <Text className="font-mono text-[11px] font-semibold text-accent">
                  {describeEntryRemaining(next, vehicle.currentMileage)}
                </Text>
              </View>
              <View className="h-1.5 overflow-hidden rounded-full bg-line">
                <View
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${Math.round(entryProgress(next) * 100)}%` }}
                />
              </View>
              <View className="flex-row items-center justify-between gap-3">
                <Text className="font-mono text-[11px] text-foreground-subtle">
                  {statusStyles[next.status].label}
                </Text>
                <Text className="font-mono text-[11px] text-foreground-subtle">
                  {next.reminder?.dueMileage != null
                    ? `${formatMileage(next.reminder.dueMileage)} / ${formatIsoDate(next.date)}`
                    : formatIsoDate(next.date)}
                </Text>
              </View>
            </View>
          )}

          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'apercu', label: 'Aperçu' },
              { value: 'journal', label: 'Journal' },
            ]}
          />

          {tab === 'apercu' && (
            <>
              <DetailList>
                <DetailRow
                  label="Dernier entretien"
                  value={health?.lastServiceDate ? formatIsoDate(health.lastServiceDate) : 'Jamais'}
                />
                <DetailRow label="Dépenses cumulées" value={formatCost(totalCost)} />
                <DetailRow
                  label="Entretiens enregistrés"
                  value={String(health?.recordCount ?? 0)}
                />
                {vehicle.insuranceUntil && (
                  <DetailRow
                    label="Assurance"
                    value={`Jusqu'au ${formatIsoDate(vehicle.insuranceUntil)}`}
                  />
                )}
              </DetailList>

              {supportsTechnicalInspection(vehicle.type) && (
                <View className="gap-2.5">
                  <SectionLabel>Contrôle technique</SectionLabel>
                  <Link href={`/vehicles/${vehicle.id}/controle-technique`} asChild>
                    <Pressable
                      className={`gap-2 rounded-2xl p-4 ${inspectionStatusStyles[inspectionStanding?.status ?? 'none'].fill}`}
                    >
                      <Text
                        className={`font-display text-[15px] font-bold ${inspectionStatusStyles[inspectionStanding?.status ?? 'none'].text}`}
                      >
                        {inspectionStatusStyles[inspectionStanding?.status ?? 'none'].label}
                      </Text>
                      {inspectionStanding && (
                        <Text className="font-mono text-[11px] leading-4 text-foreground-muted">
                          {describeInspectionDeadline(inspectionStanding)}
                        </Text>
                      )}
                      {inspectionStanding && inspectionStanding.outstandingDefects > 0 && (
                        <Text className="text-[13px] leading-5 text-foreground-muted">
                          {inspectionStanding.outstandingDefects === 1
                            ? '1 défaillance à réparer'
                            : `${inspectionStanding.outstandingDefects} défaillances à réparer`}{' '}
                          avant la contre-visite.
                        </Text>
                      )}
                    </Pressable>
                  </Link>
                </View>
              )}

              <View className="gap-2.5">
                <SectionLabel>Trajets mesurés</SectionLabel>
                <Link href="/trajets" asChild>
                  <Pressable className="gap-2 rounded-2xl border border-line bg-surface p-4">
                    <Text className="font-display text-[15px] font-bold text-foreground">
                      {tripTotals
                        ? `${formatTripDistance(tripTotals.km)} sur ${tripTotals.count} trajet${
                            tripTotals.count > 1 ? 's' : ''
                          }`
                        : 'Aucun trajet mesuré'}
                    </Text>
                    <Text className="font-mono text-[11px] leading-4 text-foreground-muted">
                      {vehicleLinks.length === 0
                        ? "Aucun appareil Bluetooth n'est lié à ce véhicule."
                        : vehicleLinks
                            .map(
                              (link) =>
                                `${link.name ?? link.address} → ${describeDeviceLink(
                                  link,
                                  vehicle ? [vehicle] : [],
                                )}`,
                            )
                            .join(' · ')}
                    </Text>
                  </Pressable>
                </Link>
              </View>

              <View className="gap-2.5">
                <SectionLabel>Fiche technique · ce véhicule</SectionLabel>
                <DetailList>
                  {specSheet.identity.map((row) => (
                    <DetailRow key={row.label} label={row.label} value={row.value} />
                  ))}
                </DetailList>
              </View>

              {specSheet.mechanical.length > 0 && (
                <View className="gap-2.5">
                  <SectionLabel>Fiche technique · mécanique</SectionLabel>
                  <DetailList>
                    {specSheet.mechanical.map((row) => (
                      <DetailRow key={row.label} label={row.label} value={row.value} />
                    ))}
                  </DetailList>
                </View>
              )}

              {specSheet.manufacturer.length > 0 && (
                <View className="gap-2.5">
                  <SectionLabel>Fiche technique · le modèle</SectionLabel>
                  <DetailList>
                    {specSheet.manufacturer.map((row) => (
                      <DetailRow key={row.label} label={row.label} value={row.value} />
                    ))}
                  </DetailList>
                  <Text className="font-mono text-[10px] leading-[14px] text-foreground-faint">
                    Source : registre néerlandais d&apos;immatriculation (RDW, open data). Valeurs
                    communes à tous les exemplaires du modèle, pas relevées sur le vôtre.
                  </Text>
                </View>
              )}

              {health && health.pending.length > 0 && (
                <View className="gap-2.5">
                  <Text className="font-mono text-[11px] font-semibold uppercase tracking-[1.1px] text-foreground-subtle">
                    Entretiens à venir
                  </Text>
                  {health.pending.slice(0, 4).map((entry) => (
                    <MaintenanceEntryCard
                      key={`${entry.kind}-${entry.id}`}
                      entry={entry}
                      vehicle={vehicle}
                    />
                  ))}
                </View>
              )}

              <Link href={`/vehicles/${vehicle.id}/entretiens/planifier`} asChild>
                <Pressable className="h-13 flex-row items-center justify-center rounded-xl border-[1.5px] border-dashed border-line py-4">
                  <Text className="text-sm font-semibold text-foreground-subtle">
                    Planifier un entretien
                  </Text>
                </Pressable>
              </Link>
            </>
          )}

          {tab === 'journal' && (
            <View className="gap-2.5">
              {history.length === 0 && (
                <Text className="text-foreground-subtle">
                  Aucun entretien enregistré pour ce véhicule.
                </Text>
              )}
              {history.map((record) => (
                <View
                  key={record.id}
                  className="flex-row items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-md bg-surface-raised">
                    <View className="h-3 w-3 rotate-45 rounded-sm border-2 border-accent" />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="text-sm font-semibold text-foreground">{record.title}</Text>
                    <Text className="font-mono text-[11px] text-foreground-subtle">
                      {formatIsoDate(record.date)} · {formatMileage(record.mileageAtService)}
                    </Text>
                  </View>
                  <View className="items-end gap-2">
                    {record.cost != null && (
                      <Text className="font-display text-[13px] font-semibold text-foreground">
                        {formatCost(record.cost)}
                      </Text>
                    )}
                    <View className="flex-row gap-3">
                      <Link href={`/vehicles/${vehicle.id}/maintenance/${record.id}/edit`} asChild>
                        <Pressable hitSlop={6}>
                          <Text className="text-[11px] font-semibold text-accent">Modifier</Text>
                        </Pressable>
                      </Link>
                      <Pressable hitSlop={6} onPress={() => handleDeleteRecord(record.id)}>
                        <Text className="text-[11px] font-semibold text-danger">Suppr.</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky, like the maquette: the running total on the left, the one
          action this screen exists for on the right. */}
      <View className="absolute inset-x-0 bottom-0 flex-row items-center gap-3 border-t border-line bg-background px-5 pb-7 pt-3.5">
        <View className="flex-1 gap-1">
          <Text className="font-mono text-[10px] uppercase tracking-[1px] text-foreground-subtle">
            Coût total
          </Text>
          <Text className="font-display text-[19px] font-bold text-foreground">
            {formatCost(totalCost)}
          </Text>
        </View>
        <Link href={`/vehicles/${vehicle.id}/maintenance/new`} asChild>
          <Pressable className="h-14 flex-row items-center gap-2.5 rounded-xl bg-accent px-5">
            <Text className="font-display text-sm font-bold text-on-accent">
              Ajouter un entretien
            </Text>
            <Icon name="chevron" size={14} color={colors['on-accent']} />
          </Pressable>
        </Link>
      </View>

      {odometerOpen && (
        <OdometerSheet
          vehicle={vehicle}
          records={records ?? []}
          onClose={() => setOdometerOpen(false)}
        />
      )}
    </View>
  );
}

/**
 * One of the three figures under the portrait. The compteur one can be
 * tapped: it is the single field of the fiche that changes on its own
 * between two entretiens, so it gets updated where it is read.
 */
function SpecTile({
  label,
  value,
  onPress,
  actionLabel,
}: {
  label: string;
  value: string;
  onPress?: () => void;
  actionLabel?: string;
}) {
  const colors = useThemeColors();

  const inside = (
    <>
      <View className="flex-row items-center justify-between gap-1">
        <Text className="font-mono text-[9px] uppercase tracking-[0.9px] text-foreground-subtle">
          {label}
        </Text>
        {onPress && <Icon name="chevron" size={10} color={colors['foreground-subtle']} />}
      </View>
      <Text numberOfLines={1} className="font-display text-sm font-bold text-foreground">
        {value}
      </Text>
    </>
  );

  const shape = 'flex-1 gap-1.5 rounded-lg border border-line bg-surface px-3 py-3';

  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={actionLabel}
      className={shape}
    >
      {inside}
    </Pressable>
  ) : (
    <View className={shape}>{inside}</View>
  );
}
