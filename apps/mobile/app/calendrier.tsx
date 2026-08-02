import {
  formatCost,
  formatIsoDate,
  formatMonth,
  getTotalCost,
  groupByMonth,
  monthKey,
  plural,
  vehicleDisplayName,
} from '@compagnon-meca/domain';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { MaintenanceEntryCard } from '../src/components/MaintenanceEntryCard';
import { MonthCalendar } from '../src/components/MonthCalendar';
import { ChipButton } from '../src/components/ui/Chip';
import { SegmentedControl } from '../src/components/ui/SegmentedControl';
import { SectionLabel } from '../src/components/ui/Surface';
import { useFleetCalendar } from '../src/hooks/useFleetBriefing';
import { useAllMaintenanceRecords } from '../src/hooks/useMaintenanceRecords';
import { useToday } from '../src/hooks/useToday';
import { useVehicles } from '../src/hooks/useVehicles';
import { useThemeColors } from '../src/theme/useThemeColors';

export default function AgendaScreen() {
  const today = useToday();
  const colors = useThemeColors();
  const [segment, setSegment] = useState<'up' | 'hist'>('up');
  const [month, setMonth] = useState(() => monthKey(today));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [vehicleFilter, setVehicleFilter] = useState<string | null>(null);

  const { data: vehicles } = useVehicles();
  const { data: records } = useAllMaintenanceRecords();
  const { entries, isLoading } = useFleetCalendar(vehicleFilter ?? undefined);

  const vehiclesById = useMemo(
    () => new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  const pending = entries.filter((entry) => entry.kind !== 'record');
  const history = entries.filter((entry) => entry.kind === 'record').reverse();
  const shown = selectedDay ? pending.filter((entry) => entry.date === selectedDay) : pending;

  const filteredRecords = (records ?? []).filter(
    (record) => !vehicleFilter || record.vehicleId === vehicleFilter,
  );

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-5 pb-8 pt-1">
      <Text className="font-display text-[26px] font-bold tracking-tight text-foreground">
        Agenda
      </Text>

      <SegmentedControl
        value={segment}
        onChange={setSegment}
        options={[
          { value: 'up', label: 'À venir' },
          { value: 'hist', label: 'Historique' },
        ]}
      />

      {(vehicles?.length ?? 0) > 1 && (
        <View className="flex-row flex-wrap gap-2">
          <ChipButton
            label="Tous"
            selected={vehicleFilter === null}
            onPress={() => setVehicleFilter(null)}
          />
          {vehicles?.map((vehicle) => (
            <ChipButton
              key={vehicle.id}
              label={vehicleDisplayName(vehicle)}
              selected={vehicleFilter === vehicle.id}
              onPress={() => setVehicleFilter(vehicle.id)}
            />
          ))}
        </View>
      )}

      {isLoading && <ActivityIndicator color={colors['foreground-subtle']} />}

      {segment === 'up' && (
        <>
          <MonthCalendar
            month={month}
            onMonthChange={setMonth}
            entries={entries}
            selected={selectedDay}
            onSelect={(date) => {
              setSelectedDay(date);
              if (date) setMonth(monthKey(date));
            }}
          />

          <View className="flex-row items-baseline justify-between">
            <SectionLabel>
              {selectedDay ? `Le ${formatIsoDate(selectedDay)}` : 'Prochaines échéances'}
            </SectionLabel>
            <Text className="font-mono text-[11px] text-foreground-subtle">
              {shown.length} active{plural(shown.length)}
            </Text>
          </View>

          {shown.length === 0 && (
            <Text className="text-foreground-subtle">
              {selectedDay ? 'Rien de prévu ce jour-là.' : 'Rien à effectuer pour le moment.'}
            </Text>
          )}

          <View className="gap-2.5">
            {shown.map((entry) => (
              <MaintenanceEntryCard
                key={`${entry.kind}-${entry.id}`}
                entry={entry}
                vehicle={vehiclesById.get(entry.vehicleId)}
                showVehicle={!vehicleFilter}
              />
            ))}
          </View>
        </>
      )}

      {segment === 'hist' && (
        <>
          <View className="flex-row items-center justify-between rounded-2xl border border-line bg-surface p-4">
            <Summary value={String(filteredRecords.length)} label="entretiens" />
            <View className="h-9 w-px bg-line" />
            <Summary value={formatCost(getTotalCost(filteredRecords))} label="dépensés" />
            <View className="h-9 w-px bg-line" />
            <Summary value={today.slice(0, 4)} label="année" />
          </View>

          {history.length === 0 && (
            <Text className="text-foreground-subtle">
              Aucun entretien enregistré pour l&apos;instant.
            </Text>
          )}

          {groupByMonth(history).map((group) => (
            <View key={group.key} className="gap-2.5">
              <Text className="pt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[1.1px] text-foreground-subtle">
                {formatMonth(group.key)}
              </Text>
              {group.entries.map((entry) => (
                <MaintenanceEntryCard
                  key={`${entry.kind}-${entry.id}`}
                  entry={entry}
                  vehicle={vehiclesById.get(entry.vehicleId)}
                  showVehicle={!vehicleFilter}
                />
              ))}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function Summary({ value, label }: { value: string; label: string }) {
  return (
    <View className="gap-1">
      <Text className="font-display text-xl font-bold text-foreground">{value}</Text>
      <Text className="font-mono text-[10px] text-foreground-subtle">{label}</Text>
    </View>
  );
}
