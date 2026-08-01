import { Suspense } from 'react';

import { NewMaintenanceRecordView } from './NewMaintenanceRecordView';

export default function NewMaintenanceRecordPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Ajouter un entretien</h1>
      {/* The form prefills itself from `?intervention=` when it was opened
          from a rappel, and useSearchParams cannot be prerendered. */}
      <Suspense fallback={<p className="text-foreground-subtle">Chargement…</p>}>
        <NewMaintenanceRecordView />
      </Suspense>
    </main>
  );
}
