import type {
  NewTechnicalInspectionInput,
  UpdateTechnicalInspectionInput,
} from '@compagnon-meca/domain';
import { deleteAttachmentBytes, inspectionStanding, orphanedUris } from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '@/data/repository-context';
import { useToday } from '@/hooks/useToday';

const allInspectionsKey = ['technical-inspections'] as const;
const inspectionsKey = (vehicleId: string) =>
  ['vehicles', vehicleId, 'technical-inspections'] as const;
const inspectionKey = (id: string) => ['technical-inspections', id] as const;

/** The whole fleet's contrôles techniques, for the garage and the dashboard. */
export function useAllTechnicalInspections() {
  const { technicalInspectionRepository } = useRepositories();
  return useQuery({
    queryKey: allInspectionsKey,
    queryFn: () => technicalInspectionRepository.listAll(),
  });
}

export function useTechnicalInspections(vehicleId: string) {
  const { technicalInspectionRepository } = useRepositories();
  return useQuery({
    queryKey: inspectionsKey(vehicleId),
    queryFn: () => technicalInspectionRepository.listByVehicle(vehicleId),
  });
}

export function useTechnicalInspection(id: string) {
  const { technicalInspectionRepository } = useRepositories();
  return useQuery({
    queryKey: inspectionKey(id),
    queryFn: () => technicalInspectionRepository.getById(id),
  });
}

/**
 * Où en est un véhicule vis-à-vis du contrôle technique — `undefined` tant
 * que ses contrôles n'ont pas été lus, pour que la fiche n'affiche pas un
 * « aucun contrôle » le temps d'une requête.
 */
export function useInspectionStanding(vehicleId: string) {
  const today = useToday();
  const { data: inspections } = useTechnicalInspections(vehicleId);
  return inspections ? inspectionStanding(inspections, today) : undefined;
}

export function useCreateTechnicalInspection(vehicleId: string) {
  const { technicalInspectionRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewTechnicalInspectionInput) => technicalInspectionRepository.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inspectionsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: allInspectionsKey });
    },
  });
}

export function useUpdateTechnicalInspection(id: string, vehicleId: string) {
  const { technicalInspectionRepository, attachmentStorage } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateTechnicalInspectionInput) => {
      const previous = await technicalInspectionRepository.getById(id);
      const updated = await technicalInspectionRepository.update(id, input);

      // A replaced or removed procès-verbal is unreachable once the
      // inspection no longer points at it.
      if (previous) {
        await deleteAttachmentBytes(
          attachmentStorage,
          orphanedUris(previous.attachments, updated.attachments),
        );
      }
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inspectionsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: inspectionKey(id) });
      queryClient.invalidateQueries({ queryKey: allInspectionsKey });
    },
  });
}

export function useDeleteTechnicalInspection(vehicleId: string) {
  const { technicalInspectionRepository, attachmentStorage } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const inspection = await technicalInspectionRepository.getById(id);
      await technicalInspectionRepository.delete(id);
      // After the inspection is gone: nothing else references its report.
      await deleteAttachmentBytes(
        attachmentStorage,
        (inspection?.attachments ?? []).map((attachment) => attachment.uri),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inspectionsKey(vehicleId) });
      queryClient.invalidateQueries({ queryKey: allInspectionsKey });
    },
  });
}
