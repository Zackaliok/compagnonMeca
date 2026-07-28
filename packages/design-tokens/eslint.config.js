const base = require('@compagnon-meca/config-eslint');
const importOrder = require('@compagnon-meca/config-eslint/import-order');

module.exports = [
  ...base,
  ...importOrder,
  {
    // Plain CommonJS mirror for tools (NativeWind) that require() a
    // tailwind config with no TypeScript loader in the loop.
    ignores: ['tailwind-preset.cjs'],
  },
];
