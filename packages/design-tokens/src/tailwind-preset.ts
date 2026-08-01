import { colors } from './colors';
import {
  SEMANTIC_COLOR_NAMES,
  semanticColorVariable,
  semanticColors,
  type ColorScheme,
} from './semantic-colors';
import { radii, spacing } from './spacing';
import { fontSizes, fontWeights } from './typography';

/**
 * A classic (v3-style) Tailwind preset, loaded by apps/web via Tailwind
 * v4's `@config` compatibility directive (see apps/web/src/app/globals.css)
 * and by apps/mobile through NativeWind. Keeping the shared tokens here —
 * rather than duplicating values in CSS `@theme` — means this file and
 * packages/design-tokens/src/*.ts are the only place these values live.
 */
/**
 * Note what this preset does *not* carry: `darkMode`. Both apps key the
 * dark variant off a class on the root element rather than the OS media
 * query, but neither can be told so from here — Tailwind v3 drops a
 * preset's `darkMode` when resolving the config, and web is on v4, where
 * the variant is declared in CSS. Each app says it in its own idiom
 * instead (apps/mobile/tailwind.config.js, apps/web/src/app/globals.css).
 */
export const tailwindPreset = {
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
    /**
     * Declares the semantic colors as custom properties on the root, once
     * per scheme. This is what makes a single `bg-surface` work in both:
     * the utility resolves to `var(--cm-surface)`, and adding the `dark`
     * class to the root re-points that variable. On native, NativeWind
     * reads the same two rules and swaps them when the color scheme
     * changes.
     */
    ({ addBase }: { addBase: (base: Record<string, Record<string, string>>) => void }) => {
      addBase({
        ':root': schemeVariables('light'),
        '.dark:root': schemeVariables('dark'),
      });
    },
  ],
};

/** `{ surface: 'var(--cm-surface)', … }` — what `bg-surface` resolves to. */
function semanticColorReferences(): Record<string, string> {
  return Object.fromEntries(
    SEMANTIC_COLOR_NAMES.map((name) => [name, `var(${semanticColorVariable(name)})`]),
  );
}

/** `{ '--cm-surface': '#ffffff', … }` for one scheme. */
function schemeVariables(scheme: ColorScheme): Record<string, string> {
  return Object.fromEntries(
    SEMANTIC_COLOR_NAMES.map((name) => [semanticColorVariable(name), semanticColors[scheme][name]]),
  );
}
