'use client';

import {
  formatTripDistance,
  plural,
  resolveCandidates,
  totalsByVehicle,
  vehicleDisplayName,
  type Trip,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useMemo } from 'react';

import { Page } from '@/components/Page';
import { Card, SectionLabel } from '@/components/ui/Surface';
import { useAttributeTrip, useDiscardTrip, useTrips } from '@/hooks/useTrips';
import { useVehicles } from '@/hooks/useVehicles';
import {
  describeTrip,
  describeTripEffect,
  describeTripStart,
  tripStatusStyles,
} from '@/lib/trip-presentation';
import { buttonStyles } from '@/lib/ui';

/**
 * Les trajets mesurés par le mobile, relus au clavier — et la seule
 * question que le comptage automatique ne sait pas trancher : de quel
 * véhicule s'agissait-il ?
 *
 * La mesure, elle, n'a pas lieu ici : le navigateur ne voit pas les
 * appareils Bluetooth du téléphone, et une page ouverte n'accompagne
 * personne en moto. Le web est l'endroit où l'on répond aux questions
 * en retard, où l'on corrige, et où l'on lie les appareils.
 */
export default function TripsPage() {
  const { data: trips, isLoading } = useTrips();
  const { data: vehicles } = useVehicles();
  const attribute = useAttributeTrip();
  const discard = useDiscardTrip();

  const fleet = vehicles ?? [];

  const { waiting, history, totals } = useMemo(() => {
    const sorted = [...(trips ?? [])].sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
    return {
      waiting: sorted.filter((trip) => trip.status === 'pending'),
      history: sorted.filter((trip) => trip.status !== 'pending'),
      totals: totalsByVehicle(sorted),
    };
  }, [trips]);

  return (
    <Page
      title="Trajets"
      subtitle={
        waiting.length > 0
          ? `${waiting.length} trajet${plural(waiting.length)} à attribuer`
          : `${history.length} trajet${plural(history.length)} mesuré${plural(history.length)}`
      }
      action={
        <Link href="/appareils" className={buttonStyles.secondary}>
          Appareils Bluetooth
        </Link>
      }
    >
      <div className="flex max-w-[900px] flex-col gap-6">
        {waiting.length > 0 && (
          <section className="flex flex-col gap-3">
            <SectionLabel>
              {waiting.length} trajet{plural(waiting.length)} à attribuer
            </SectionLabel>
            {waiting.map((trip) => (
              <PendingTripCard
                key={trip.id}
                trip={trip}
                // Les candidats gelés au trajet, moins les véhicules
                // supprimés depuis ; s'il n'en reste aucun (appareil
                // délié en route), toute la flotte fait l'affaire.
                choices={
                  resolveCandidates(trip.candidateVehicleIds, fleet).length > 0
                    ? resolveCandidates(trip.candidateVehicleIds, fleet)
                    : fleet
                }
                onAttribute={(vehicleId) => attribute.mutate({ trip, vehicleId })}
                onDiscard={() => discard.mutate(trip)}
                disabled={attribute.isPending}
              />
            ))}
          </section>
        )}

        {totals.size > 0 && (
          <section className="flex flex-col gap-3">
            <SectionLabel>Kilomètres mesurés</SectionLabel>
            <Card className="divide-y divide-line">
              {[...totals.entries()].map(([vehicleId, total]) => {
                const vehicle = fleet.find((candidate) => candidate.id === vehicleId);
                if (!vehicle) return null;
                return (
                  <div
                    key={vehicleId}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <Link
                      href={`/vehicles/${vehicle.id}`}
                      className="font-sans text-[13px] font-semibold text-foreground hover:underline"
                    >
                      {vehicleDisplayName(vehicle)}
                    </Link>
                    <span className="font-mono text-[12px] text-foreground-subtle">
                      {formatTripDistance(total.km)} · {total.count} trajet{plural(total.count)}
                    </span>
                  </div>
                );
              })}
            </Card>
            <p className="font-mono text-[10px] leading-relaxed text-foreground-faint">
              Ce que l&apos;application a mesuré, pas le kilométrage des véhicules : les trajets
              faits sans le téléphone n&apos;y sont pas.
            </p>
          </section>
        )}

        {isLoading && <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}

        {!isLoading && (trips?.length ?? 0) === 0 && (
          <Card className="flex flex-col gap-2 p-6">
            <h2 className="font-display text-[15px] font-bold leading-none">Aucun trajet mesuré</h2>
            <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
              Les trajets se mesurent depuis l&apos;application mobile, quand un appareil Bluetooth
              lié à un véhicule est connecté — l&apos;autoradio d&apos;une voiture, l&apos;intercom
              d&apos;une moto. Liez-en un depuis{' '}
              <Link href="/appareils" className="text-accent hover:underline">
                Appareils
              </Link>
              .
            </p>
          </Card>
        )}

        {history.length > 0 && (
          <section className="flex flex-col gap-3">
            <SectionLabel>Historique</SectionLabel>
            <Card className="divide-y divide-line">
              {history.map((trip) => {
                const style = tripStatusStyles[trip.status];
                const vehicle = fleet.find((candidate) => candidate.id === trip.vehicleId);
                const effect = describeTripEffect(trip);

                return (
                  <div key={trip.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="font-sans text-[13px] font-semibold text-foreground">
                        {describeTrip(trip)}
                        {vehicle ? ` · ${vehicleDisplayName(vehicle)}` : ''}
                      </span>
                      <span className="font-mono text-[11px] text-foreground-subtle">
                        {describeTripStart(trip)}
                        {trip.deviceName ? ` · ${trip.deviceName}` : ''}
                        {effect ? ` · ${effect}` : ''}
                      </span>
                    </div>
                    <span
                      className={`flex-none rounded-md px-2.5 py-1.5 font-mono text-[10px] font-semibold leading-none ${style.fill}`}
                    >
                      {style.label}
                    </span>
                  </div>
                );
              })}
            </Card>
          </section>
        )}
      </div>
    </Page>
  );
}

function PendingTripCard({
  trip,
  choices,
  onAttribute,
  onDiscard,
  disabled,
}: {
  trip: Trip;
  choices: ReturnType<typeof resolveCandidates>;
  onAttribute: (vehicleId: string) => void;
  onDiscard: () => void;
  disabled: boolean;
}) {
  return (
    <Card className="flex flex-col gap-4 border-warning p-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-display text-[15px] font-bold leading-none">{describeTrip(trip)}</h2>
        <p className="font-mono text-[11px] text-foreground-subtle">
          {describeTripStart(trip)}
          {trip.deviceName ? ` · ${trip.deviceName}` : ''}
        </p>
      </div>

      <p className="font-sans text-[13px] leading-relaxed text-foreground-muted">
        Quel véhicule avez-vous utilisé ?
      </p>

      <div className="flex flex-wrap gap-2">
        {choices.map((vehicle) => (
          <button
            key={vehicle.id}
            type="button"
            disabled={disabled}
            onClick={() => onAttribute(vehicle.id)}
            className="inline-flex h-9 items-center rounded-md border border-accent px-4 font-sans text-xs font-semibold leading-none text-accent transition-colors hover:bg-accent-soft disabled:opacity-50"
          >
            {vehicleDisplayName(vehicle)}
          </button>
        ))}
        <button
          type="button"
          onClick={onDiscard}
          className="inline-flex h-9 items-center rounded-md border border-line px-4 font-sans text-xs font-semibold leading-none text-foreground-subtle transition-colors hover:text-foreground"
        >
          Aucun / passager
        </button>
      </div>
    </Card>
  );
}
