const preset = require('@compagnon-meca/design-tokens/tailwind-preset.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [preset, require('nativewind/preset')],
};
