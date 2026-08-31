'use client';

import { formatMileage, pendingTrips, plural, vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { AppNav, type NavBadges } from '@/components/AppNav';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Surface';
import { VehicleGlyph } from '@/components/ui/VehicleSilhouette';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useTrips } from '@/hooks/useTrips';
import { useVehicles } from '@/hooks/useVehicles';
import { healthStyles } from '@/lib/maintenance-presentation';

/**
 * The frame every screen is drawn in: a fixed sidebar on the left, the
 * page on the right. It carries the two things that are true everywhere —
 * which véhicules exist, and how much of the fleet is waiting on
 * something — so no screen has to fetch them just to draw a badge.
 *
 * Below `lg` the sidebar can't earn its 248px, so it collapses into a
 * scrolling row of the same links and the véhicule list falls away: the
 * garage is one tap from there anyway.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { data: vehicles } = useVehicles();
  const { briefing } = useFleetBriefing();
  const { data: trips } = useTrips();
  const pathname = usePathname();

  const pending = briefing?.vehicles.reduce(
    (total, entry) => total + entry.health.pending.length,
    0,
  );
  const badges: NavBadges = {
    '/vehicles': vehicles?.length,
    '/calendrier': pending,
    // Seuls les trajets en attente de réponse comptent : le reste est de
    // l'historique, et un badge sur de l'historique ne veut rien dire.
    '/trajets': pendingTrips(trips ?? []).length,
    '/rappels': (briefing?.totalOverdue ?? 0) + (briefing?.totalDueSoon ?? 0),
  };

  const healthById = new Map(
    (briefing?.vehicles ?? []).map((entry) => [entry.vehicle.id, entry.health]),
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-[248px] flex-none flex-col border-r border-line bg-surface px-4 pb-5 pt-6 lg:flex">
        <Link href="/tableau-de-bord" className="flex items-center gap-3 px-2 pb-6 text-foreground">
          <BrandMark />
          <span className="flex flex-col gap-1">
            <span className="font-display text-[15px] font-bold leading-none tracking-tight">
              CompagnonMeca
            </span>
            <span className="font-mono text-[9px] uppercase leading-none tracking-[0.12em] text-foreground-subtle">
              Atelier perso
            </span>
          </span>
        </Link>

        <AppNav badges={badges} />

        {vehicles && vehicles.length > 0 && (
          <>
            <div className="px-2 pb-3 pt-7">
              <SectionLabel>Mes véhicules</SectionLabel>
            </div>
            <div className="-mr-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-2">
              {vehicles.map((vehicle) => {
                const health = healthById.get(vehicle.id);
                const active = pathname === `/vehicles/${vehicle.id}`;

                return (
                  <Link
                    key={vehicle.id}
                    href={`/vehicles/${vehicle.id}`}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 rounded-md p-2 transition-colors ${
                      active ? 'bg-surface-muted' : 'hover:bg-surface-muted'
                    }`}
                  >
                    <VehicleGlyph type={vehicle.type} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-sans text-[12.5px] font-semibold text-foreground">
                        {vehicleDisplayName(vehicle)}
                      </span>
                      <span className="font-mono text-[10px] leading-none text-foreground-subtle">
                        {formatMileage(vehicle.currentMileage)}
                      </span>
                    </span>
                    {health && (
                      <span
                        className={`font-mono text-[11px] font-semibold leading-none ${healthStyles[health.status].text}`}
                      >
                        {health.score}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </>
        )}

        <div className="flex-1" />

        <Link
          href="/sauvegarde"
          className="mt-4 flex items-center gap-3 rounded-lg bg-surface-muted p-3.5 text-foreground"
        >
          <span className="grid h-9 w-9 flex-none place-items-center rounded-md bg-accent-soft font-display text-xs font-bold text-accent">
            CM
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-sans text-[12.5px] font-semibold">Ma flotte</span>
            <span className="truncate font-mono text-[9.5px] leading-none text-foreground-subtle">
              {vehicles?.length ?? 0} véhicule{plural(vehicles?.length ?? 0)} · données locales
            </span>
          </span>
          <Icon name="settings" size={15} className="text-foreground-subtle" />
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5 lg:hidden">
          <Link href="/tableau-de-bord" className="flex-none text-foreground">
            <BrandMark size={30} />
          </Link>
          <AppNav badges={badges} layout="bar" />
        </div>

        {children}
      </div>
    </div>
  );
}

/** The rotated square in its orange tile — the app's whole logo. */
function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="grid flex-none place-items-center rounded-md bg-accent"
      style={{ width: size, height: size }}
    >
      <span
        className="rotate-45 rounded-[4px] border-[2.6px] border-on-accent"
        style={{ width: size * 0.39, height: size * 0.39 }}
      />
    </span>
  );
}
