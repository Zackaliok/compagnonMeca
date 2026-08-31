'use client';

import {
  generateId,
  plural,
  toggleLinkedVehicle,
  vehicleDisplayName,
  type DeviceListEntry,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useState } from 'react';

import { Page } from '@/components/Page';
import { Card, SectionLabel, TogglePill } from '@/components/ui/Surface';
import {
  useCreateDeviceLink,
  useDeleteDeviceLink,
  useDeviceEntries,
  useUpdateDeviceLink,
} from '@/hooks/useTrips';
import { useVehicles } from '@/hooks/useVehicles';
import { buttonStyles, fieldStyles } from '@/lib/ui';

/**
 * Lier un appareil Bluetooth à un ou plusieurs véhicules.
 *
 * Toute la fonctionnalité tient dans cette page : un autoradio ne sert
 * qu'à sa voiture et se coche une fois pour toutes ; un intercom suit
 * son propriétaire d'une moto à l'autre, et se coche pour chacune. Un
 * appareil qui en désigne plusieurs ne devine rien — il fait poser une
 * question, à la fin du trajet.
 *
 * La détection, elle, est l'affaire du mobile (voir
 * `docs/architecture/trip-tracking.md`) : ce que le navigateur peut
 * faire, c'est ce qui se fait mieux au clavier — nommer, lier, corriger.
 */
export default function DevicesPage() {
  const entries = useDeviceEntries();
  const { data: vehicles } = useVehicles();
  const createLink = useCreateDeviceLink();
  const updateLink = useUpdateDeviceLink();
  const deleteLink = useDeleteDeviceLink();

  const [name, setName] = useState('');
  const fleet = vehicles ?? [];

  function handleToggleVehicle(entry: DeviceListEntry, vehicleId: string) {
    if (!entry.link) return;
    const next = toggleLinkedVehicle(entry.link, vehicleId);
    if (next.vehicleIds.length === 0) {
      // Un appareil qui ne désigne plus rien ne déclencherait plus rien.
      deleteLink.mutate(entry.link);
      return;
    }
    updateLink.mutate({ id: entry.link.id, input: next });
  }

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    // Le navigateur ne connaît pas l'adresse de l'autoradio : on en
    // fabrique une, stable, que le mobile remplacera par la vraie à la
    // première connexion détectée.
    createLink.mutate({ device: { address: `manuel:${generateId()}`, name: trimmed } });
    setName('');
  }

  return (
    <Page
      title="Appareils Bluetooth"
      subtitle={`${entries.length} appareil${plural(entries.length)}`}
      action={
        <Link href="/trajets" className={buttonStyles.secondary}>
          Voir les trajets
        </Link>
      }
    >
      <div className="flex max-w-[900px] flex-col gap-6">
        <Card className="flex flex-col gap-2 p-5">
          <h2 className="font-display text-[15px] font-bold leading-none">
            La détection se fait sur le téléphone
          </h2>
          <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
            C&apos;est l&apos;application mobile qui voit l&apos;autoradio ou l&apos;intercom se
            connecter, et qui mesure les kilomètres. Cette page sert à décider de ce que chaque
            appareil désigne — ce qui se fait mieux ici qu&apos;au pouce, sur le bord de la route.
          </p>
        </Card>

        {entries.length > 0 && <SectionLabel>Appareils connus</SectionLabel>}

        {entries.map((entry) => (
          <Card key={entry.address} className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1.5">
                <h3 className="font-display text-[15px] font-bold leading-none">
                  {entry.name ?? entry.address}
                </h3>
                <p className="font-mono text-[11px] text-foreground-subtle">
                  {entry.vehicles.length === 0
                    ? 'Aucun véhicule lié'
                    : entry.vehicles.map(vehicleDisplayName).join(' ou ')}
                  {entry.link?.lastSeenAt ? ' · déjà utilisé' : ''}
                </p>
              </div>

              <div className="flex flex-none gap-2">
                {entry.link && (
                  <button
                    type="button"
                    onClick={() =>
                      updateLink.mutate({
                        id: entry.link!.id,
                        input: {
                          address: entry.link!.address,
                          name: entry.link!.name,
                          vehicleIds: entry.link!.vehicleIds,
                          autoTrack: !entry.link!.autoTrack,
                          lastSeenAt: entry.link!.lastSeenAt,
                        },
                      })
                    }
                    className={buttonStyles.secondary}
                  >
                    {entry.link.autoTrack ? 'Comptage actif' : 'Comptage désactivé'}
                  </button>
                )}
                {entry.link && (
                  <button
                    type="button"
                    onClick={() => deleteLink.mutate(entry.link!)}
                    className={buttonStyles.danger}
                  >
                    Oublier
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {fleet.map((vehicle) => (
                <TogglePill
                  key={vehicle.id}
                  active={entry.link?.vehicleIds.includes(vehicle.id) ?? false}
                  onClick={() => handleToggleVehicle(entry, vehicle.id)}
                >
                  {vehicleDisplayName(vehicle)}
                </TogglePill>
              ))}
            </div>

            {entry.vehicles.length > 1 && (
              <p className="font-sans text-[13px] leading-relaxed text-foreground-muted">
                Cet appareil désigne plusieurs véhicules : l&apos;application demandera lequel à la
                fin de chaque trajet, jamais au départ.
              </p>
            )}
          </Card>
        ))}

        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-[15px] font-bold leading-none">Ajouter un appareil</h2>
            <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
              Donnez-lui le nom sous lequel vous le reconnaîtrez — « Autoradio Clio », « Intercom ».
              Le téléphone le rattachera à l&apos;appareil réel à la première connexion.
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleAdd();
            }}
            className="flex flex-wrap items-end gap-3"
          >
            <label className="flex min-w-[240px] flex-1 flex-col gap-2">
              <span className={fieldStyles.label}>Nom de l&apos;appareil</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Autoradio Clio"
                className={fieldStyles.input}
              />
            </label>
            <button
              type="submit"
              disabled={name.trim() === '' || createLink.isPending}
              className={buttonStyles.primary}
            >
              Ajouter
            </button>
          </form>
        </Card>
      </div>
    </Page>
  );
}
