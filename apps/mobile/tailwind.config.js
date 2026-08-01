const preset = require('@compagnon-meca/design-tokens/tailwind-preset.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  // Has to be declared here, not in the shared preset: Tailwind v3 drops
  // `darkMode` when it resolves presets. Without it NativeWind runs in
  // `media` mode, ignores the `.dark:root` half of the shared color
  // variables, and refuses to switch schemes on request — the user's
  // choice would never leave the device setting.
  darkMode: 'class',
  // NativeWind's preset goes first, and the order matters. It emits an
  // `@cssInterop set darkMode class dark` marker into the base layer, and
  // the compiler reads the stylesheet top to bottom: until it passes that
  // marker it still assumes `media`, and silently drops the `.dark:root`
  // half of the shared color variables. Ours second means our variables
  // come after the marker — and, incidentally, that our design tokens win
  // over NativeWind's defaults.
  presets: [require('nativewind/preset'), preset],
};
