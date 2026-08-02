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
  ember: {
    400: '#ffb020',
    500: '#ff8a3d',
    600: '#e0631a',
    700: '#b94e10',
  },
  success: { 400: '#6fcf97', 600: '#2f9e63' },
  warning: { 400: '#ffc24d', 600: '#b57a00' },
  danger: { 400: '#ff6b5a', 600: '#d14733' },
};

const semanticColors = {
  dark: {
    background: colors.sand[950],
    surface: colors.sand[900],
    'surface-muted': colors.sand[800],
    'surface-raised': colors.sand[800],
    line: 'rgba(255,255,255,0.09)',
    'line-strong': 'rgba(255,255,255,0.16)',
    foreground: '#f6f1ec',
    'foreground-muted': 'rgba(246,241,236,0.72)',
    'foreground-subtle': 'rgba(246,241,236,0.52)',
    'foreground-faint': 'rgba(246,241,236,0.36)',
    accent: colors.ember[500],
    'accent-strong': colors.ember[400],
    'accent-soft': 'rgba(255,138,61,0.16)',
    'on-accent': '#241002',
    danger: colors.danger[400],
    'danger-soft': 'rgba(255,107,90,0.16)',
    warning: colors.warning[400],
    'warning-soft': 'rgba(255,194,77,0.16)',
    success: colors.success[400],
    'success-soft': 'rgba(111,207,151,0.16)',
  },
  light: {
    background: colors.sand[100],
    surface: colors.sand[0],
    'surface-muted': colors.sand[200],
    'surface-raised': colors.sand[200],
    line: 'rgba(26,21,18,0.10)',
    'line-strong': 'rgba(26,21,18,0.18)',
    foreground: '#1a1512',
    'foreground-muted': 'rgba(26,21,18,0.72)',
    'foreground-subtle': 'rgba(26,21,18,0.52)',
    'foreground-faint': 'rgba(26,21,18,0.36)',
    accent: colors.ember[600],
    'accent-strong': colors.ember[700],
    'accent-soft': 'rgba(224,99,26,0.13)',
    'on-accent': '#ffffff',
    danger: colors.danger[600],
    'danger-soft': 'rgba(209,71,51,0.12)',
    warning: colors.warning[600],
    'warning-soft': 'rgba(181,122,0,0.14)',
    success: colors.success[600],
    'success-soft': 'rgba(47,158,99,0.12)',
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

const radii = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
  full: '9999px',
};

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
    Object.keys(semanticColors.dark).map((name) => [name, `var(--cm-${name})`]),
  );
}

/**
 * `{ '--cm-surface': '#1d1a19', … }` for one scheme.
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
