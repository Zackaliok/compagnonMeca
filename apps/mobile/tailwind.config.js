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
  presets: [preset, require('nativewind/preset')],
};
