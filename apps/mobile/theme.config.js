// @ts-check
/**
 * The mobile app's own palette and Tailwind extension.
 *
 * The shared `@compagnon-meca/design-tokens` preset still supplies the
 * mechanism — the same semantic token names, resolved through `--cm-*`
 * custom properties, one set per color scheme (see ADR 0006). What this
 * file replaces is the *values*: the maquette moves the app off cool
 * slate + blue onto warm neutrals + orange. Because the screens only ever
 * name roles (`bg-surface`, `text-foreground-muted`), swapping the values
 * is exactly the change that indirection was built to absorb — not one
 * screen needed editing for it.
 *
 * It is CommonJS, and it is the only copy: `tailwind.config.js` is
 * resolved by NativeWind's Metro plugin through a bare `require()` with no
 * TypeScript loader in the loop, and the runtime reads the same export
 * through `theme.config.d.ts`. The shared package needs a hand-maintained
 * mirror for that reason; this one doesn't, so there is nothing to drift.
 *
 * Web still runs the shared palette. Aligning it later means moving these
 * values into `packages/design-tokens/src/colors.ts` + `semantic-colors.ts`
 * (and its `.cjs` mirror) and deleting this file — see
 * apps/mobile/README.md.
 */

/** Warm neutral ramp, replacing the shared cool slate. */
const sand = {
  0: '#ffffff',
  50: '#fbf7f2',
  100: '#f6f1ea',
  200: '#f1e9e0',
  300: '#e3d8cc',
  600: '#6b5f55',
  800: '#272220',
  900: '#1d1a19',
  950: '#131111',
};

const ember = {
  400: '#ffb020',
  500: '#ff8a3d',
  600: '#e0631a',
};

/**
 * Light is not the dark palette inverted: each role picks the value that
 * keeps its contrast on its own background. The accent in particular goes
 * *darker* in light mode (#e0631a, not #ff8a3d) and `on-accent` flips from
 * near-black to white, because it sits on a saturated orange fill either
 * way.
 */
const dark = {
  background: sand[950],
  surface: sand[900],
  'surface-muted': sand[800],
  /** One step above `surface`: inset wells, tab tracks, icon tiles. */
  'surface-raised': sand[800],
  line: 'rgba(255,255,255,0.09)',
  'line-strong': 'rgba(255,255,255,0.16)',
  foreground: '#f6f1ec',
  'foreground-muted': 'rgba(246,241,236,0.72)',
  'foreground-subtle': 'rgba(246,241,236,0.52)',
  'foreground-faint': 'rgba(246,241,236,0.36)',
  accent: ember[500],
  'accent-strong': ember[400],
  'accent-soft': 'rgba(255,138,61,0.16)',
  'on-accent': '#241002',
  danger: '#ff6b5a',
  'danger-soft': 'rgba(255,107,90,0.16)',
  warning: '#ffc24d',
  'warning-soft': 'rgba(255,194,77,0.16)',
  success: '#6fcf97',
  'success-soft': 'rgba(111,207,151,0.16)',
};

const light = {
  background: sand[100],
  surface: sand[0],
  'surface-muted': sand[200],
  'surface-raised': sand[200],
  line: 'rgba(26,21,18,0.10)',
  'line-strong': 'rgba(26,21,18,0.18)',
  foreground: '#1a1512',
  'foreground-muted': 'rgba(26,21,18,0.72)',
  'foreground-subtle': 'rgba(26,21,18,0.52)',
  'foreground-faint': 'rgba(26,21,18,0.36)',
  accent: ember[600],
  'accent-strong': '#b94e10',
  'accent-soft': 'rgba(224,99,26,0.13)',
  'on-accent': '#ffffff',
  danger: '#d14733',
  'danger-soft': 'rgba(209,71,51,0.12)',
  warning: '#b57a00',
  'warning-soft': 'rgba(181,122,0,0.14)',
  success: '#2f9e63',
  'success-soft': 'rgba(47,158,99,0.12)',
};

const palette = { light, dark };

/**
 * The maquette leans on three type roles. React Native has no web font
 * loading, so `display` and `sans` ride the platform UI font and the
 * character comes from weight and letter-spacing; `mono` is the one that
 * genuinely needs a different family — it carries every number on screen
 * (compteurs, échéances, dates) and that texture is what makes them read
 * as instrument readings rather than prose.
 */
const fontFamily = {
  sans: ['System', 'sans-serif'],
  display: ['System', 'sans-serif'],
  mono: ['Menlo', 'Roboto Mono', 'monospace'],
};

/** Softer and larger than the shared scale — the maquette is all pills and rounded cards. */
const borderRadius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
  full: '9999px',
};

/**
 * `{ '--cm-surface': '#1d1a19', … }` for one scheme.
 * @param {'light' | 'dark'} scheme
 */
function schemeVariables(scheme) {
  return Object.fromEntries(
    Object.entries(palette[scheme]).map(([name, value]) => [`--cm-${name}`, value]),
  );
}

/** `{ surface: 'var(--cm-surface)', … }` — what `bg-surface` resolves to. */
function colorReferences() {
  return Object.fromEntries(Object.keys(dark).map((name) => [name, `var(--cm-${name})`]));
}

const preset = {
  theme: {
    extend: {
      colors: colorReferences(),
      fontFamily,
      borderRadius,
    },
  },
  plugins: [
    /**
     * Re-declares every semantic variable after the shared preset has
     * declared its own. Same selectors, later in the stylesheet, so these
     * values win — and NativeWind still sees exactly one `:root` /
     * `.dark:root` pair to swap between.
     * @param {{ addBase: (base: Record<string, Record<string, string>>) => void }} api
     */
    ({ addBase }) => {
      addBase({
        ':root': schemeVariables('light'),
        '.dark:root': schemeVariables('dark'),
      });
    },
  ],
};

module.exports = { palette, preset };
