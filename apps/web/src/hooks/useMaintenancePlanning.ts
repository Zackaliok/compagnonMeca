import { runMaintenancePlanning, type PlanningResult } from '@compagnon-meca/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useRepositories } from '@/data/repository-context';

/**
 * Re-runs the planning engine and refreshes whatever was showing the old
 * entretiens à venir.
 *
 * Called when the app opens, and after anything that changes what the
 * projections are based on — a recorded entretien, a corrected odometer,
 * a vehicle added. It is idempotent, so calling it twice (as React's
 * strict mode does in development) costs a read and changes nothing.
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
