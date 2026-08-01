import type {
  MaintenanceReminder,
  PlannedMaintenanceFormValues,
  Vehicle,
} from '@compagnon-meca/domain';
import { todayIsoDate } from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '@/data/repository-context';
import { useMaintenancePlanner } from '@/hooks/useMaintenancePlanning';

/**
 * Per-vehicle reminders sit *under* the fleet-wide key rather than under
 * `['vehicles', id, …]`, so that invalidating `['maintenance-reminders']`
 * after a planning run refreshes every reminder query at once — and the
 * planning run touches every vehicle.
 */
const remindersKey = ['maintenance-reminders'] as const;
const vehicleRemindersKey = (vehicleId: string) => ['maintenance-reminders', vehicleId] as const;

export function useAllMaintenanceReminders() {
  const { maintenanceReminderRepository } = useRepositories();
  return useQuery({
    queryKey: remindersKey,
    queryFn: () => maintenanceReminderRepository.listAll(),
  });
}

export function useMaintenanceReminders(vehicleId: string) {
  const { maintenanceReminderRepository } = useRepositories();
  return useQuery({
    queryKey: vehicleRemindersKey(vehicleId),
    queryFn: () => maintenanceReminderRepository.listByVehicle(vehicleId),
  });
}

/** An entretien the user planned themselves, on a date they chose. */
export function usePlanMaintenance(vehicleId: string) {
  const { maintenanceReminderRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: PlannedMaintenanceFormValues) =>
      maintenanceReminderRepository.create({
        ...values,
        vehicleId,
        kind: 'scheduled',
        status: 'pending',
        postponedCount: 0,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: remindersKey }),
  });
}

/**
 * Validates a reminder by writing the entretien into the history — which
 * is what "c'est fait" means: the vehicle now has one more entretien
 * behind it. The planning run that follows re-anchors on that record and
 * projects the next occurrence by itself.
 */
export function useCompleteReminder() {
  const { maintenanceRecordRepository, maintenanceReminderRepository } = useRepositories();
  const runPlanning = useMaintenancePlanner();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reminder,
      vehicle,
    }: {
      reminder: MaintenanceReminder;
      vehicle: Vehicle;
    }) => {
      const record = await maintenanceRecordRepository.create({
        vehicleId: reminder.vehicleId,
        date: todayIsoDate(),
        mileageAtService: vehicle.currentMileage,
        title: reminder.title,
        attachments: [],
      });
      await maintenanceReminderRepository.update(reminder.id, {
        ...reminder,
        status: 'done',
        completedAt: new Date().toISOString(),
        completedRecordId: record.id,
      });
      await runPlanning();
      return record;
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

/**
 * "Pas sur ce véhicule". Kept rather than deleted so the suggestion
 * engine doesn't recreate it tomorrow morning — it comes back only once
 * that entretien is genuinely recorded.
 */
export function useDismissReminder() {
  const { maintenanceReminderRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reminder: MaintenanceReminder) =>
      maintenanceReminderRepository.update(reminder.id, { ...reminder, status: 'dismissed' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: remindersKey }),
  });
}

/** Only for entretiens the user planned: a milestone would come straight back. */
export function useDeleteReminder() {
  const { maintenanceReminderRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => maintenanceReminderRepository.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: remindersKey }),
  });
}

/** Marks a reminder as carried out by an entretien already recorded elsewhere. */
export function useMarkReminderDone() {
  const { maintenanceReminderRepository } = useRepositories();
  const runPlanning = useMaintenancePlanner();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, recordId }: { id: string; recordId?: string }) => {
      const reminder = await maintenanceReminderRepository.getById(id);
      if (!reminder) return;
      await maintenanceReminderRepository.update(id, {
        ...reminder,
        status: 'done',
        completedAt: new Date().toISOString(),
        completedRecordId: recordId,
      });
      await runPlanning();
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
