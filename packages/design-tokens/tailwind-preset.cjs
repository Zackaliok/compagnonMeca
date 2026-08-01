// @ts-check
/**
 * Plain CommonJS mirror of src/tailwind-preset.ts, for tools that load a
 * Tailwind config via a bare Node `require()` with no TypeScript loader in
 * the loop — NativeWind's Metro plugin resolves apps/mobile's
 * tailwind.config.js this way (unlike apps/web, where Next's own tooling
 * loads tailwind.config.ts directly).
 *
 * Keep this in sync with colors.ts / semantic-colors.ts / spacing.ts /
 * typography.ts by hand. src/tailwind-preset.test.ts fails the build if
 * the two drift apart.
 */
const colors = {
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
  success: { 50: '#f0fdf4', 400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 950: '#052e16' },
  warning: { 50: '#fffbeb', 400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 950: '#451a03' },
  danger: { 50: '#fef2f2', 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 950: '#450a0a' },
};

const semanticColors = {
  light: {
    background: colors.neutral[0],
    surface: colors.neutral[0],
    'surface-muted': colors.neutral[100],
    line: colors.neutral[200],
    'line-strong': colors.neutral[300],
    foreground: colors.neutral[900],
    'foreground-muted': colors.neutral[600],
    'foreground-subtle': colors.neutral[500],
    'foreground-faint': colors.neutral[400],
    accent: colors.primary[600],
    'accent-strong': colors.primary[700],
    'accent-soft': colors.primary[50],
    'on-accent': colors.neutral[0],
    danger: colors.danger[600],
    'danger-soft': colors.danger[50],
    warning: colors.warning[600],
    'warning-soft': colors.warning[50],
    success: colors.success[600],
    'success-soft': colors.success[50],
  },
  dark: {
    background: colors.neutral[950],
    surface: colors.neutral[900],
    'surface-muted': colors.neutral[800],
    line: colors.neutral[800],
    'line-strong': colors.neutral[700],
    foreground: colors.neutral[50],
    'foreground-muted': colors.neutral[300],
    'foreground-subtle': colors.neutral[400],
    'foreground-faint': colors.neutral[500],
    accent: colors.primary[400],
    'accent-strong': colors.primary[300],
    'accent-soft': colors.primary[900],
    'on-accent': colors.neutral[950],
    danger: colors.danger[400],
    'danger-soft': colors.danger[950],
    warning: colors.warning[400],
    'warning-soft': colors.warning[950],
    success: colors.success[400],
    'success-soft': colors.success[950],
  },
};

const spacing = {
  0: '0px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
};

const radii = { sm: '4px', md: '8px', lg: '12px', full: '9999px' };

const fontSizes = {
  xs: '12px',
  sm: '14px',
  base: '16px',
  lg: '18px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
};

const fontWeights = { regular: '400', medium: '500', semibold: '600', bold: '700' };

/** `{ surface: 'var(--cm-surface)', … }` — what `bg-surface` resolves to. */
function semanticColorReferences() {
  return Object.fromEntries(
    Object.keys(semanticColors.light).map((name) => [name, `var(--cm-${name})`]),
  );
}

/**
 * `{ '--cm-surface': '#ffffff', … }` for one scheme.
 * @param {'light' | 'dark'} scheme
 */
function schemeVariables(scheme) {
  /** @type {Record<string, string>} */
  const values = semanticColors[scheme];
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [`--cm-${name}`, value]));
}

module.exports = {
  theme: {
    extend: {
      colors: { ...colors, ...semanticColorReferences() },
      spacing,
      borderRadius: radii,
      fontSize: fontSizes,
      fontWeight: fontWeights,
    },
  },
  plugins: [
    /** @param {{ addBase: (base: Record<string, Record<string, string>>) => void }} api */
    ({ addBase }) => {
      addBase({
        ':root': schemeVariables('light'),
        '.dark:root': schemeVariables('dark'),
      });
    },
  ],
};
