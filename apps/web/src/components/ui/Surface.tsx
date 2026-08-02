import type { HealthStatus } from '@compagnon-meca/domain';
import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * The maquette's four recurring shapes, in one place so a card, a label
 * or a chip can't quietly acquire a second version of itself two screens
 * later.
 */

/** The panel everything sits in: one surface, one hairline, generous corners. */
export function Card({
  children,
  className = '',
  as: Element = 'section',
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article' | 'aside';
}) {
  return (
    <Element className={`rounded-2xl border border-line bg-surface ${className}`}>
      {children}
    </Element>
  );
}

/** The small monospaced caps that title a column or a list. */
export function SectionLabel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`font-mono text-[10px] font-semibold uppercase leading-none tracking-[0.14em] text-foreground-subtle ${className}`}
    >
      {children}
    </span>
  );
}

/** A figure with its unit underneath — the tiles under the fleet score. */
export function StatTile({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-display text-[22px] font-bold leading-none text-foreground">
        {value}
      </span>
      <span className="font-mono text-[10px] leading-tight text-foreground-subtle">{label}</span>
    </div>
  );
}

/** The same figure, boxed — used where the tiles stand on their own. */
export function StatCard({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <Card as="div" className="flex flex-col gap-2 px-5 py-4">
      <span className="font-display text-2xl font-bold leading-none text-foreground">{value}</span>
      <span className="font-mono text-[10px] leading-tight text-foreground-subtle">{label}</span>
    </Card>
  );
}

const statusColors: Record<HealthStatus | 'neutral', string> = {
  good: 'bg-success',
  attention: 'bg-warning',
  urgent: 'bg-danger',
  neutral: 'bg-foreground-faint',
};

/** The coloured dot that carries a state without spelling it out. */
export function StatusDot({
  status,
  className = '',
}: {
  status: HealthStatus | 'neutral';
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`h-[7px] w-[7px] flex-none rounded-full ${statusColors[status]} ${className}`}
    />
  );
}

/** A dot and a figure in a rounded well: `1 urgente`, `74`. */
export function StatusPill({
  status,
  children,
}: {
  status: HealthStatus | 'neutral';
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-md bg-surface-muted px-3 py-2 font-mono text-[11.5px] font-semibold leading-none text-foreground">
      <StatusDot status={status} />
      {children}
    </span>
  );
}

const pillBase =
  'inline-flex h-9 items-center rounded-md px-4 font-sans text-xs font-semibold leading-none transition-colors';

/** The filter pills over the garage and the journal. */
export function FilterPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={`${pillBase} ${
        active
          ? 'bg-accent text-on-accent'
          : 'border border-line bg-surface text-foreground-subtle hover:text-foreground'
      }`}
    >
      {children}
    </Link>
  );
}

/** The same pill, as a button — used inside forms where nothing navigates. */
export function TogglePill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`${pillBase} ${
        active
          ? 'bg-accent text-on-accent'
          : 'border border-line bg-surface text-foreground-subtle hover:text-foreground'
      }`}
    >
      {children}
    </button>
  );
}
