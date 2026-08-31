'use client';

import { plural } from '@compagnon-meca/domain';
import { useMemo } from 'react';

import { MaintenanceEntryCard } from '@/components/MaintenanceEntryCard';
import { Page } from '@/components/Page';
import { Card, SectionLabel } from '@/components/ui/Surface';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useToday } from '@/hooks/useToday';

/**
 * Everything the app would have notified about, in one place.
 *
 * This is the list, not the inbox: a notification (ADR 0014) is a copy of
 * a line here, sent to the browser at the right moment, and dismissing it
 * changes nothing. So "unread" can't mean what it means in a mail app —
 * it means *late or coming up*, and a rappel leaves this list when the
 * entretien behind it is recorded, which is the only thing that ends it.
 */
export default function RappelsPage() {
  const { briefing, isLoading } = useFleetBriefing();
  const today = useToday();

  const rappels = useMemo(() => {
    if (!briefing) return [];
    return briefing.vehicles
      .flatMap((entry) =>
        [...entry.overdue, ...entry.dueSoon].map((item) => ({ item, vehicle: entry.vehicle })),
      )
      .sort((a, b) => a.item.daysFromToday - b.item.daysFromToday);
  }, [briefing]);

  const late = rappels.filter(({ item }) => item.status === 'overdue').length;

  return (
    <Page
      title="Rappels"
      subtitle={`${rappels.length} en attente${late > 0 ? ` · ${late} en retard` : ''}`}
    >
      <div className="flex max-w-[860px] flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <SectionLabel>
            {rappels.length} rappel{plural(rappels.length)} en attente
          </SectionLabel>
          {late > 0 && (
            <span className="font-sans text-xs font-semibold text-danger">{late} en retard</span>
          )}
        </div>

        {isLoading && <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}

        {!isLoading && rappels.length === 0 && (
          <Card className="flex flex-col gap-2 p-6">
            <h2 className="font-display text-[15px] font-bold leading-none">Rien ne presse</h2>
            <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
              Aucun entretien en retard ni prévu dans les trente prochains jours. Les jalons
              réapparaîtront ici d&apos;eux-mêmes.
            </p>
          </Card>
        )}

        {rappels.length > 0 && (
          <ul className="flex flex-col gap-2.5">
            {rappels.map(({ item, vehicle }) => (
              <MaintenanceEntryCard
                key={`${item.kind}-${item.id}`}
                entry={item}
                vehicle={vehicle}
                showVehicle
              />
            ))}
          </ul>
        )}

        <p className="mt-1 font-mono text-[10px] leading-relaxed text-foreground-faint">
          Un jalon non validé glisse d&apos;une semaine et revient ici, une fois par semaine. Pour
          en être averti hors de l&apos;application, activez les notifications dans Réglages.
          Aujourd&apos;hui, le {today}.
        </p>
      </div>
    </Page>
  );
}
