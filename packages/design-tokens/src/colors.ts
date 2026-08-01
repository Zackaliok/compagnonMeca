/**
 * Canonical color palette — the raw ramps, with no opinion on where each
 * shade belongs. Screens don't use these directly: they use the semantic
 * tokens in `semantic-colors.ts`, which pick a shade per color scheme so
 * the same class works in light and dark.
 *
 * Consumed by apps/web via a Tailwind preset (see apps/web/tailwind.config.ts,
 * loaded through Tailwind v4's `@config` compatibility directive) and by
 * apps/mobile via NativeWind, so both UIs share the exact same values
 * without either one owning the source of truth.
 */
export const colors = {
  primary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  neutral: {
    0: '#ffffff',
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617',
  },
  // The three states an entretien can be in on the tableau de bord: à
  // jour, à surveiller, en retard. The lighter/darker ends exist because
  // a shade that reads well on a white background is unreadable on a dark
  // one, and the tinted badges need a fill at each end of that range.
  success: { 50: '#f0fdf4', 400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 950: '#052e16' },
  warning: { 50: '#fffbeb', 400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 950: '#451a03' },
  danger: { 50: '#fef2f2', 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 950: '#450a0a' },
} as const;
