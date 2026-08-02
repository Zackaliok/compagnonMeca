/**
 * The maquette's button shapes, as class strings rather than components:
 * half of them are `<Link>`s and half are `<button>`s, and a shared class
 * is the only thing both can wear without a wrapper each.
 */
export const buttonStyles = {
  /** The one action a screen is really about. */
  primary:
    'inline-flex h-10 flex-none items-center justify-center gap-2 rounded-md bg-accent px-[18px] font-display text-[13px] font-bold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50',
  /** Everything else that is still a button: cancel, export, secondary paths. */
  secondary:
    'inline-flex h-10 flex-none items-center justify-center gap-2 rounded-md border border-line bg-surface px-4 font-sans text-[13px] font-semibold text-foreground transition-colors hover:border-line-strong disabled:opacity-50',
  /** Destructive, and dressed as such without shouting. */
  danger:
    'inline-flex h-10 flex-none items-center justify-center gap-2 rounded-md border border-danger px-4 font-sans text-[13px] font-semibold text-danger transition-opacity hover:opacity-80 disabled:opacity-50',
  /** A text action inside a card header: "Tout voir". */
  link: 'font-sans text-xs font-semibold text-accent hover:underline disabled:opacity-50',
  /** A square icon button: the bell, a close cross. */
  icon: 'relative grid h-10 w-10 flex-none place-items-center rounded-md border border-line bg-surface text-foreground transition-colors hover:border-line-strong',
} as const;

/** The 48px-tall fields the maquette's forms are made of. */
export const fieldStyles = {
  label:
    'font-mono text-[9.5px] font-semibold uppercase leading-none tracking-[0.12em] text-foreground-subtle',
  input:
    'h-12 w-full rounded-md border border-line bg-surface-muted px-4 font-mono text-[13px] text-foreground outline-none transition-colors placeholder:text-foreground-faint focus:border-accent',
  textarea:
    'min-h-24 w-full rounded-lg border border-line bg-surface-muted p-4 font-sans text-[13px] leading-relaxed text-foreground outline-none transition-colors placeholder:text-foreground-faint focus:border-accent',
  error: 'font-sans text-xs text-danger',
} as const;
