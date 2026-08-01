import {
  buildCalendar,
  buildFleetBriefing,
  computeVehicleHealth,
  type CalendarEntry,
  type FleetBriefing,
  type VehicleHealth,
} from '@compagnon-meca/domain';
import { useMemo } from 'react';

import { useAllMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useAllMaintenanceReminders } from '@/hooks/useMaintenanceReminders';
import { useToday } from '@/hooks/useToday';
import { useVehicle, useVehicles } from '@/hooks/useVehicles';

/**
 * The whole fleet's state of play, from the three reads the tableau de
 * bord, the calendrier and the launch popup all need. One place, so the
 * three never disagree about what is late.
 */
export function useFleetBriefing(): { briefing: FleetBriefing | null; isLoading: boolean } {
  const { data: vehicles, isLoading: loadingVehicles } = useVehicles();
  const { data: records, isLoading: loadingRecords } = useAllMaintenanceRecords();
  const { data: reminders, isLoading: loadingReminders } = useAllMaintenanceReminders();
  const today = useToday();

  const briefing = useMemo(
    () =>
      vehicles && records && reminders
        ? buildFleetBriefing({ vehicles, records, reminders, today })
        : null,
    [vehicles, records, reminders, today],
  );

  return { briefing, isLoading: loadingVehicles || loadingRecords || loadingReminders };
}

/** Everything on one timeline, optionally narrowed to a single vehicle. */
export function useFleetCalendar(vehicleId?: string): {
  entries: CalendarEntry[];
  isLoading: boolean;
} {
  const { data: records, isLoading: loadingRecords } = useAllMaintenanceRecords();
  const { data: reminders, isLoading: loadingReminders } = useAllMaintenanceReminders();
  const today = useToday();

  const entries = useMemo(() => {
    if (!records || !reminders) return [];
    const forVehicle = <T extends { vehicleId: string }>(items: readonly T[]) =>
      vehicleId ? items.filter((item) => item.vehicleId === vehicleId) : items;

    return buildCalendar({
      records: forVehicle(records),
      reminders: forVehicle(reminders),
      today,
    });
  }, [records, reminders, vehicleId, today]);

  return { entries, isLoading: loadingRecords || loadingReminders };
}

/** One vehicle's score, for its own fiche. */
export function useVehicleHealth(vehicleId: string): VehicleHealth | null {
  const { data: vehicle } = useVehicle(vehicleId);
  const { data: records } = useAllMaintenanceRecords();
  const { data: reminders } = useAllMaintenanceReminders();
  const today = useToday();

  return useMemo(
    () =>
      vehicle && records && reminders
        ? computeVehicleHealth({ vehicle, records, reminders, today })
        : null,
    [vehicle, records, reminders, today],
  );
}
