import { colors } from './colors';

/** The two color schemes a screen can be rendered in. */
export type ColorScheme = 'light' | 'dark';

/**
 * Semantic colors: what a color is *for*, not what it looks like. Screens
 * use these (`bg-surface`, `text-foreground-muted`, `border-line`) and
 * never a raw palette shade, so one class covers both schemes — the `dark`
 * map below is what makes the switch happen.
 *
 * Dark is the maquette's home ground, so it is the one written first
 * here; light is not its inverse but its own reading of the same roles.
 */
const dark = {
  /** Page/screen background. */
  background: colors.sand[950],
  /** Cards, inputs, anything sitting on the background. */
  surface: colors.sand[900],
  /** Subtle fills: photo placeholders, inert blocks. */
  'surface-muted': colors.sand[800],
  /** One step above `surface`: inset wells, tab tracks, icon tiles. */
  'surface-raised': colors.sand[800],
  /** Hairline separating two surfaces. */
  line: 'rgba(255,255,255,0.09)',
  /** Border of something interactive: inputs, secondary buttons. */
  'line-strong': 'rgba(255,255,255,0.16)',
  /** Titles and values. */
  foreground: '#f6f1ec',
  /** Body copy and form labels. */
  'foreground-muted': 'rgba(246,241,236,0.72)',
  /** Secondary metadata next to a value. */
  'foreground-subtle': 'rgba(246,241,236,0.52)',
  /** Placeholders and other barely-there text. */
  'foreground-faint': 'rgba(246,241,236,0.36)',
  /** Primary action: links, filled buttons. */
  accent: colors.ember[500],
  /** Accent on a tinted background, or a pressed accent. */
  'accent-strong': colors.ember[400],
  /** Tinted accent background: selected chip, highlighted card. */
  'accent-soft': 'rgba(255,138,61,0.16)',
  /** Text and icons drawn on top of an `accent` fill. */
  'on-accent': '#241002',
  /** Destructive actions, error messages, and an entretien en retard. */
  danger: colors.danger[400],
  /** Tinted background behind something late. */
  'danger-soft': 'rgba(255,107,90,0.16)',
  /** An entretien coming up, and anything else needing an eye kept on it. */
  warning: colors.warning[400],
  /** Tinted background behind a warning. */
  'warning-soft': 'rgba(255,194,77,0.16)',
  /** Confirmation messages, and an entretien à jour. */
  success: colors.success[400],
  /** Tinted background behind a confirmation. */
  'success-soft': 'rgba(111,207,151,0.16)',
} as const;

export type SemanticColorName = keyof typeof dark;

/**
 * Light is not "the dark palette inverted": each token picks the value
 * that keeps its contrast on its own background. The accent in particular
 * goes *darker* (ember-600, not ember-500) and `on-accent` flips from
 * near-black to white, because it sits on a saturated orange fill either
 * way.
 */
const light: Record<SemanticColorName, string> = {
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
};

export const semanticColors: Record<ColorScheme, Record<SemanticColorName, string>> = {
  light,
  dark,
};

export const SEMANTIC_COLOR_NAMES = Object.keys(dark) as SemanticColorName[];

/** CSS custom property carrying a semantic color, e.g. `--cm-surface`. */
export function semanticColorVariable(name: SemanticColorName): string {
  return `--cm-${name}`;
}
