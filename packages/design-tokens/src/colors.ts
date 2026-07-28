/**
 * Canonical color palette. Consumed by apps/web via a Tailwind preset
 * (see apps/web/tailwind.config.ts, loaded through Tailwind v4's `@config`
 * compatibility directive) and by apps/mobile via NativeWind, so both UIs
 * share the exact same values without either one owning the source of
 * truth.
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
  // Reserved for the future maintenance-status/health indicators
  // (v1 doesn't compute due/overdue status yet, but the palette exists
  // now so those screens don't need a design-tokens change later).
  success: { 500: '#22c55e', 600: '#16a34a' },
  warning: { 500: '#f59e0b', 600: '#d97706' },
  danger: { 500: '#ef4444', 600: '#dc2626' },
} as const;
