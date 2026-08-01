'use client';

import { useEffect, useRef, useState } from 'react';

import { MaintenanceBriefingDialog } from '@/components/MaintenanceBriefingDialog';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useMaintenancePlanner } from '@/hooks/useMaintenancePlanning';
import { briefingSeenOn, rememberBriefingSeen } from '@/lib/briefing-seen';

/**
 * Startup: bring the entretiens à venir up to date, then — at most once a
 * day, and only if there is anything to say — put the summary on screen.
 *
 * Mounted app-wide rather than on one page, because "au lancement de
 * l'appli" means whichever page the user happened to open.
 */
export function MaintenanceBriefingGate() {
  const runPlanning = useMaintenancePlanner();
  const { briefing } = useFleetBriefing();
  const [planned, setPlanned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Read in the effect, not during render: there is no localStorage on
  // the server, and this decides whether something appears on screen.
  const [seenOn, setSeenOn] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // Strict mode mounts effects twice in development; the planner is
    // idempotent, but there is no point running it twice either.
    if (started.current) return;
    started.current = true;

    setSeenOn(briefingSeenOn());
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
    <MaintenanceBriefingDialog
      briefing={briefing}
      onClose={() => {
        rememberBriefingSeen(briefing.date);
        setDismissed(true);
      }}
    />
  );
}
