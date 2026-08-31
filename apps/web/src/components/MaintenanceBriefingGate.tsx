'use client';

import { useEffect, useRef, useState } from 'react';

import { MaintenanceBriefingDialog } from '@/components/MaintenanceBriefingDialog';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useMaintenancePlanner } from '@/hooks/useMaintenancePlanning';
import { briefingSeenOn, rememberBriefingSeen } from '@/lib/briefing-seen';
import { useNotifications } from '@/notifications/notification-context';

/**
 * Startup: bring the entretiens à venir up to date, rewrite the browser
 * notification queue from them, then — at most once a day, and only if
 * there is anything to say — put the summary on screen.
 *
 * Mounted app-wide rather than on one page, because "au lancement de
 * l'appli" means whichever page the user happened to open.
 */
export function MaintenanceBriefingGate() {
  const runPlanning = useMaintenancePlanner();
  const { sync: syncNotifications } = useNotifications();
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
      // Notifications after the planner, never before: it has just moved
      // the jalons that came due, and scheduling from the old dates would
      // ring about an entretien that has already slid to next week.
      .then(() => syncNotifications())
      .catch((error: unknown) => {
        // Neither failure may take the app down with it: the fleet and
        // its history are perfectly readable without today's projections,
        // and a rappel that stays inside the app is still a rappel.
        console.error('Failed to refresh the maintenance plan', error);
      })
      .finally(() => setPlanned(true));
  }, [runPlanning, syncNotifications]);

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
