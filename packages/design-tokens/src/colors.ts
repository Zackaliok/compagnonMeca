/**
 * Canonical color palette — the raw ramps, with no opinion on where each
 * shade belongs. Screens don't use these directly: they use the semantic
 * tokens in `semantic-colors.ts`, which pick a shade per color scheme so
 * the same class works in light and dark.
 *
 * The values are the maquette's — warm neutrals and an orange accent —
 * and they are shared again since the web app adopted that identity in
 * its turn (see ADR 0009). Consumed by apps/web via a Tailwind preset
 * (see apps/web/tailwind.config.ts, loaded through Tailwind v4's
 * `@config` compatibility directive) and by apps/mobile via NativeWind,
 * so both UIs share the exact same values without either one owning the
 * source of truth.
 */
export const colors = {
  /** Warm neutral ramp: every background, surface and text color. */
  sand: {
    0: '#ffffff',
    50: '#fbf7f2',
    100: '#f6f1ea',
    200: '#f1e9e0',
    300: '#e3d8cc',
    600: '#6b5f55',
    800: '#272220',
    900: '#1d1a19',
    950: '#131111',
  },
  /** The accent, from its light end (dark scheme) to its dark end (light scheme). */
  ember: {
    400: '#ffb020',
    500: '#ff8a3d',
    600: '#e0631a',
    700: '#b94e10',
  },
  // The three states an entretien can be in on the tableau de bord: à
  // jour, à surveiller, en retard. Two ends each, because a shade that
  // reads well on a white background is unreadable on a dark one — 400 is
  // the dark scheme's, 600 the light scheme's.
  success: { 400: '#6fcf97', 600: '#2f9e63' },
  warning: { 400: '#ffc24d', 600: '#b57a00' },
  danger: { 400: '#ff6b5a', 600: '#d14733' },
} as const;
