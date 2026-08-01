'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/tableau-de-bord', label: 'Tableau de bord' },
  { href: '/calendrier', label: 'Calendrier' },
  { href: '/vehicles', label: 'Ma flotte' },
  { href: '/sauvegarde', label: 'Réglages' },
] as const;

/** The four places the app goes, on every screen that isn't a form. */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation principale" className="flex flex-wrap gap-1 text-sm">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-md px-3 py-1.5 font-medium ${
              active ? 'bg-accent-soft text-accent' : 'text-foreground-muted hover:bg-surface-muted'
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
