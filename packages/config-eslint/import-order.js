// @ts-check
const importPlugin = require('eslint-plugin-import');

/**
 * Optional import/order overlay. Kept separate from base.js because
 * frameworks like Expo already register a plugin under the "import" key
 * in their own flat config, and ESLint's flat config throws if two
 * configs redefine the same plugin name with different module instances.
 * Compose this in only for packages/apps that don't already get import
 * ordering from a framework preset (see apps/mobile/eslint.config.js for
 * the framework-provided-instead case).
 */
module.exports = [
  {
    plugins: { import: importPlugin },
    rules: {
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },
];
