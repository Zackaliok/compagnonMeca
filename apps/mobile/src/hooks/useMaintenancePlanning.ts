import { runMaintenancePlanning, type PlanningResult } from '@compagnon-meca/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useRepositories } from '../data/repository-context';

/**
 * Re-runs the planning engine and refreshes whatever was showing the old
 * entretiens à venir. Mirrors apps/web's hook of the same name — the
 * engine itself lives in the domain package, so both apps nag identically
 * whichever one the user opened last.
 */
export function useMaintenancePlanner(): () => Promise<PlanningResult> {
  const repositories = useRepositories();
  const queryClient = useQueryClient();

  return useCallback(async () => {
    const result = await runMaintenancePlanning(repositories);
    await queryClient.invalidateQueries({ queryKey: ['maintenance-reminders'] });
    return result;
  }, [repositories, queryClient]);
}
