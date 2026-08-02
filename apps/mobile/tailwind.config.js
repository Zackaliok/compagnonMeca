const sharedPreset = require('@compagnon-meca/design-tokens/tailwind-preset.cjs');

const { preset: mobilePreset } = require('./theme.config.js');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  // Has to be declared here, not in the shared preset: Tailwind v3 drops
  // `darkMode` when it resolves presets. Without it NativeWind runs in
  // `media` mode, ignores the `.dark:root` half of the shared color
  // variables, and refuses to switch schemes on request — the user's
  // choice would never leave the device setting.
  darkMode: 'class',
  // Order matters twice over.
  //
  // NativeWind's preset goes first because it emits an `@cssInterop set
  // darkMode class dark` marker into the base layer, and the compiler
  // reads the stylesheet top to bottom: until it passes that marker it
  // still assumes `media`, and silently drops the `.dark:root` half of the
  // color variables.
  //
  // Then the shared preset, then ours — which re-declares the same
  // `--cm-*` variables with the maquette's warm palette. Later wins, so
  // the app runs on those values while every screen keeps naming roles
  // rather than colors. See apps/mobile/theme.config.js.
  presets: [require('nativewind/preset'), sharedPreset, mobilePreset],
};
