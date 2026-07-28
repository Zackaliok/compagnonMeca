import { colors } from './colors';
import { radii, spacing } from './spacing';
import { fontSizes, fontWeights } from './typography';

/**
 * A classic (v3-style) Tailwind preset, loaded by apps/web via Tailwind
 * v4's `@config` compatibility directive (see apps/web/src/app/globals.css).
 * Keeping the shared tokens here — rather than duplicating values in CSS
 * `@theme` — means this file and packages/design-tokens/src/*.ts (consumed
 * directly by NativeWind on mobile) are the only place these values live.
 */
export const tailwindPreset = {
  theme: {
    extend: {
      colors,
      spacing,
      borderRadius: radii,
      fontSize: fontSizes,
      fontWeight: fontWeights,
    },
  },
};
