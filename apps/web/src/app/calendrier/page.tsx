import { Suspense } from 'react';

import { AppNav } from '@/components/AppNav';

import { CalendarView } from './CalendarView';

export default function CalendarPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Calendrier</h1>
        <AppNav />
      </div>

      {/* The view reads `?vehicule=` with useSearchParams, which opts its
          subtree out of prerendering; the boundary keeps that to the list
          instead of the whole page. */}
      <Suspense fallback={<p className="text-foreground-subtle">Chargement…</p>}>
        <CalendarView />
      </Suspense>
    </main>
  );
}
