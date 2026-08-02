import { Suspense } from 'react';

import { Page } from '@/components/Page';

import { JournalView } from './JournalView';

export default function JournalPage() {
  return (
    <Page title="Journal" subtitle="Historique complet des interventions">
      {/* The view reads `?q=` and `?vehicule=` with useSearchParams, which
          opts its subtree out of prerendering. */}
      <Suspense fallback={<p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}>
        <JournalView />
      </Suspense>
    </Page>
  );
}
