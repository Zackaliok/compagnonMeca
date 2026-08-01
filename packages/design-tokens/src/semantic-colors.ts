import { colors } from './colors';

/** The two color schemes a screen can be rendered in. */
export type ColorScheme = 'light' | 'dark';

/**
 * Semantic colors: what a color is *for*, not what it looks like. Screens
 * use these (`bg-surface`, `text-foreground-muted`, `border-line`) and
 * never a raw palette shade, so one class covers both schemes — the `dark`
 * map below is what makes the switch happen.
 */
const light = {
  /** Page/screen background. */
  background: colors.neutral[0],
  /** Cards, inputs, anything sitting on the background. */
  surface: colors.neutral[0],
  /** Subtle fills: photo placeholders, inert blocks. */
  'surface-muted': colors.neutral[100],
  /** Hairline separating two surfaces. */
  line: colors.neutral[200],
  /** Border of something interactive: inputs, secondary buttons. */
  'line-strong': colors.neutral[300],
  /** Titles and values. */
  foreground: colors.neutral[900],
  /** Body copy and form labels. */
  'foreground-muted': colors.neutral[600],
  /** Secondary metadata next to a value. */
  'foreground-subtle': colors.neutral[500],
  /** Placeholders and other barely-there text. */
  'foreground-faint': colors.neutral[400],
  /** Primary action: links, filled buttons. */
  accent: colors.primary[600],
  /** Accent on a tinted background, or a pressed accent. */
  'accent-strong': colors.primary[700],
  /** Tinted accent background: selected chip. */
  'accent-soft': colors.primary[50],
  /** Text and icons drawn on top of an `accent` fill. */
  'on-accent': colors.neutral[0],
  /** Destructive actions, error messages, and an entretien en retard. */
  danger: colors.danger[600],
  /** Tinted background behind something late. */
  'danger-soft': colors.danger[50],
  /** An entretien coming up, and anything else needing an eye kept on it. */
  warning: colors.warning[600],
  /** Tinted background behind a warning. */
  'warning-soft': colors.warning[50],
  /** Confirmation messages, and an entretien à jour. */
  success: colors.success[600],
  /** Tinted background behind a confirmation. */
  'success-soft': colors.success[50],
} as const;

export type SemanticColorName = keyof typeof light;

/**
 * Dark is not "the light palette inverted": each token picks the shade
 * that keeps its contrast on a dark background. Accents in particular go
 * *lighter* (primary-400, not 600), and `on-accent` flips to near-black
 * because it now sits on a light blue fill.
 */
const dark: Record<SemanticColorName, string> = {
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
};

export const semanticColors: Record<ColorScheme, Record<SemanticColorName, string>> = {
  light,
  dark,
};

export const SEMANTIC_COLOR_NAMES = Object.keys(light) as SemanticColorName[];

/** CSS custom property carrying a semantic color, e.g. `--cm-surface`. */
export function semanticColorVariable(name: SemanticColorName): string {
  return `--cm-${name}`;
}
