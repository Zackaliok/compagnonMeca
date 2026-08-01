import { useEffect, useRef, useState } from 'react';

import { useFleetBriefing } from '../hooks/useFleetBriefing';
import { useMaintenancePlanner } from '../hooks/useMaintenancePlanning';
import { readBriefingSeenOn, storeBriefingSeenOn } from '../lib/briefing-seen';

import { MaintenanceBriefingModal } from './MaintenanceBriefingModal';

/**
 * Startup: bring the entretiens à venir up to date, then — at most once a
 * day, and only if there is anything to say — put the summary on screen.
 *
 * Mounted in the root layout rather than on one screen, because "au
 * lancement de l'appli" means whichever screen the user lands on.
 */
export function MaintenanceBriefingGate() {
  const runPlanning = useMaintenancePlanner();
  const { briefing } = useFleetBriefing();
  const [planned, setPlanned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [seenOn, setSeenOn] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // Strict mode mounts effects twice in development; the planner is
    // idempotent, but there is no point running it twice either.
    if (started.current) return;
    started.current = true;

    readBriefingSeenOn()
      .then(setSeenOn)
      .catch(() => setSeenOn(null));
    runPlanning()
      .catch((error: unknown) => {
        // A failed planning run must not take the app down with it: the
        // fleet and its history are still perfectly readable without
        // today's projections.
        console.error('Failed to refresh the maintenance plan', error);
      })
      .finally(() => setPlanned(true));
  }, [runPlanning]);

  if (!planned || dismissed || !briefing?.worthShowing || seenOn === briefing.date) return null;

  return (
    <MaintenanceBriefingModal
      briefing={briefing}
      onClose={() => {
        void storeBriefingSeenOn(briefing.date);
        setDismissed(true);
      }}
    />
  );
}
