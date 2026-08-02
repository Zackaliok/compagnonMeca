import { Suspense } from 'react';

import { Page } from '@/components/Page';
import { Card } from '@/components/ui/Surface';

import { NewMaintenanceRecordView } from './NewMaintenanceRecordView';

export default function NewMaintenanceRecordPage() {
  return (
    <Page
      title="Ajouter un entretien"
      subtitle="il part dans le journal et recalcule le score du véhicule"
    >
      <div className="flex max-w-[820px] flex-col gap-5">
        <Card className="p-6">
          {/* The form prefills itself from `?intervention=` when it was
              opened from a rappel, and useSearchParams cannot be
              prerendered. */}
          <Suspense
            fallback={<p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}
          >
            <NewMaintenanceRecordView />
          </Suspense>
        </Card>
      </div>
    </Page>
  );
}
