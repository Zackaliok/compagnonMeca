import type { ReactNode } from 'react';

import { fieldStyles } from '@/lib/ui';

/**
 * A labelled form field: the maquette's monospaced caps above the input,
 * the error under it, and the unit sitting inside the field on the right
 * where a compteur or a coût needs one.
 *
 * The label is a real `<label for>` — the forms are the part of this app
 * a user fills in on a phone with oily hands, and a tap target that
 * includes the label is worth more here than anywhere else.
 */
export function Field({
  id,
  label,
  error,
  hint,
  suffix,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** `km`, `€` — drawn inside the field, after the input. */
  suffix?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <label htmlFor={id} className={fieldStyles.label}>
        {label}
      </label>

      {suffix ? (
        <div className="relative">
          {children}
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[11px] text-foreground-subtle">
            {suffix}
          </span>
        </div>
      ) : (
        children
      )}

      {hint && <p className="font-sans text-xs text-foreground-subtle">{hint}</p>}
      {error && <p className={fieldStyles.error}>{error}</p>}
    </div>
  );
}
