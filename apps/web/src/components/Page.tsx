'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { NewMaintenanceButton } from '@/components/NewMaintenanceButton';
import { Icon } from '@/components/ui/Icon';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { buttonStyles } from '@/lib/ui';

/**
 * A screen: its own header, then its content.
 *
 * The header is per-page rather than lifted into the shell because half
 * of it is the page's own — the title and the sous-titre say what this
 * screen is looking at, and a fiche véhicule knows that before the layout
 * does. What repeats (search, rappels, the one filled action) it draws
 * for everybody.
 */
export function Page({
  title,
  subtitle,
  action,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Replaces the default "Nouvel entretien" button on screens that own their action. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-20 flex min-h-[78px] flex-wrap items-center gap-4 border-b border-line bg-background/95 px-6 py-4 backdrop-blur lg:px-8">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="truncate font-display text-xl font-bold leading-none tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate font-mono text-[11px] leading-none text-foreground-subtle">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex-1" />

        <JournalSearch />
        <RappelsButton />
        {action ?? <NewMaintenanceButton />}
      </header>

      <div className="w-full max-w-[1180px] px-6 pb-16 pt-6 lg:px-8">{children}</div>
    </>
  );
}

/**
 * Searching the app means searching what has been done to the véhicules,
 * so the field simply takes the user to the journal with its filter set.
 * It keeps no state of its own: the journal owns the query, and reads it
 * back out of the URL.
 */
function JournalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        router.push(query.trim() ? `/journal?q=${encodeURIComponent(query.trim())}` : '/journal');
      }}
      className="hidden h-10 w-[280px] items-center gap-2.5 rounded-md border border-line bg-surface px-3 focus-within:border-line-strong xl:flex"
    >
      <Icon name="search" size={14} className="flex-none text-foreground-subtle" />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Rechercher un entretien"
        placeholder="Rechercher un entretien, une pièce…"
        className="min-w-0 flex-1 bg-transparent font-sans text-[12.5px] text-foreground outline-none placeholder:text-foreground-subtle"
      />
    </form>
  );
}

/** The bell, with a dot as long as something is late or coming up. */
function RappelsButton() {
  const { briefing } = useFleetBriefing();
  const waiting = (briefing?.totalOverdue ?? 0) + (briefing?.totalDueSoon ?? 0);

  return (
    <Link
      href="/rappels"
      aria-label={`Rappels${waiting > 0 ? `, ${waiting} en attente` : ''}`}
      className={buttonStyles.icon}
    >
      <Icon name="bell" size={17} />
      {waiting > 0 && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-surface bg-accent" />
      )}
    </Link>
  );
}
