const expoConfig = require('eslint-config-expo/flat');

// Note: no `@compagnon-meca/config-eslint/import-order` here — Expo's flat
// config already registers eslint-plugin-import under the "import" key,
// and flat config throws if two configs redefine the same plugin name.
const sharedConfig = require('@compagnon-meca/config-eslint');

module.exports = [
  ...expoConfig,
  ...sharedConfig,
  {
    ignores: ['ios/**', 'android/**'],
  },
];
