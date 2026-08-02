const sharedPreset = require('@compagnon-meca/design-tokens/tailwind-preset.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  // Has to be declared here, not in the shared preset: Tailwind v3 drops
  // `darkMode` when it resolves presets. Without it NativeWind runs in
  // `media` mode, ignores the `.dark:root` half of the shared color
  // variables, and refuses to switch schemes on request — the user's
  // choice would never leave the device setting.
  darkMode: 'class',
  // Order matters: NativeWind's preset goes first because it emits an
  // `@cssInterop set darkMode class dark` marker into the base layer, and
  // the compiler reads the stylesheet top to bottom — until it passes
  // that marker it still assumes `media`, and silently drops the
  // `.dark:root` half of the color variables the shared preset declares.
  presets: [require('nativewind/preset'), sharedPreset],
  theme: {
    extend: {
      /**
       * The maquette leans on three type roles, and React Native has no
       * web font loading: `display` and `sans` ride the platform UI font,
       * and their character comes from weight and letter-spacing. `mono`
       * is the one that genuinely needs a different family — it carries
       * every number in the app (compteurs, échéances, dates), and that
       * texture is what makes them read as instrument readings rather
       * than prose. apps/web loads the maquette's real families instead,
       * which is why this stays here and not in the shared preset.
       */
      fontFamily: {
        sans: ['System', 'sans-serif'],
        display: ['System', 'sans-serif'],
        mono: ['Menlo', 'Roboto Mono', 'monospace'],
      },
    },
  },
};
