import { Suspense } from 'react';

import { Page } from '@/components/Page';

import { CalendarView } from './CalendarView';

export default function CalendarPage() {
  return (
    <Page title="Agenda" subtitle="Échéances déclenchées au premier atteint : kilométrage ou date">
      {/* The view reads `?vehicule=` with useSearchParams, which opts its
          subtree out of prerendering; the boundary keeps that to the
          calendar instead of the whole page. */}
      <Suspense fallback={<p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}>
        <CalendarView />
      </Suspense>
    </Page>
  );
}
