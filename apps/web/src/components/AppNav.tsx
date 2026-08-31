'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Icon, type IconName } from '@/components/ui/Icon';

/**
 * The seven places the app goes. Order is the order of a maintenance
 * thought: what needs doing, on what, when, what was done, what the
 * kilometres are doing, what is being asked of me, and finally how the
 * app itself is set up.
 */
const links = [
  { href: '/tableau-de-bord', label: 'Tableau de bord', icon: 'dashboard' },
  { href: '/vehicles', label: 'Garage', icon: 'garage' },
  { href: '/calendrier', label: 'Agenda', icon: 'agenda' },
  { href: '/journal', label: 'Journal', icon: 'journal' },
  { href: '/trajets', label: 'Trajets', icon: 'route' },
  { href: '/rappels', label: 'Rappels', icon: 'bell' },
  { href: '/sauvegarde', label: 'Réglages', icon: 'settings' },
] as const satisfies readonly { href: string; label: string; icon: IconName }[];

export type NavBadges = Partial<Record<(typeof links)[number]['href'], number>>;

/**
 * `muted` is a count (how many véhicules), `accent` is a backlog (how
 * many échéances) — the difference is worth a color, since one is
 * information and the other is a claim on the user's Saturday.
 */
const badgeTone: Record<string, 'muted' | 'accent' | 'filled'> = {
  '/vehicles': 'muted',
  '/calendrier': 'accent',
  // Un trajet sans réponse est un trajet dont les kilomètres n'atteignent
  // aucun compteur : c'est une demande, pas une information.
  '/trajets': 'filled',
  '/rappels': 'filled',
};

export function AppNav({
  badges = {},
  layout = 'sidebar',
}: {
  badges?: NavBadges;
  layout?: 'sidebar' | 'bar';
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className={
        layout === 'sidebar'
          ? 'flex flex-col gap-[3px]'
          : 'flex gap-1 overflow-x-auto [scrollbar-width:none]'
      }
    >
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        const badge = badges[link.href];

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`flex h-[42px] flex-none items-center gap-3 rounded-md px-3 font-sans text-[13px] font-semibold transition-colors ${
              active
                ? 'bg-accent-soft text-accent'
                : 'text-foreground-subtle hover:bg-surface-muted hover:text-foreground'
            }`}
          >
            <Icon name={link.icon} />
            <span className={layout === 'bar' ? 'hidden sm:inline' : 'flex-1 text-left'}>
              {link.label}
            </span>
            {badge != null && badge > 0 && <NavBadge tone={badgeTone[link.href]}>{badge}</NavBadge>}
          </Link>
        );
      })}
    </nav>
  );
}

function NavBadge({ tone, children }: { tone?: 'muted' | 'accent' | 'filled'; children: number }) {
  const styles = {
    muted: 'bg-surface-muted text-foreground-subtle',
    accent: 'bg-accent-soft text-accent',
    filled: 'bg-accent text-on-accent',
  }[tone ?? 'muted'];

  return (
    <span
      className={`rounded-sm px-1.5 py-1 font-mono text-[10.5px] font-semibold leading-none ${styles}`}
    >
      {children}
    </span>
  );
}
