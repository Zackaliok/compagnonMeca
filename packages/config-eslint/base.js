// @ts-check
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const prettier = require('eslint-config-prettier');

/**
 * Base ESLint flat config shared by every package/app in the monorepo:
 * JS/TS recommended rules + Prettier (stylistic rules left to Prettier).
 * Framework overlays (Next.js, Expo) and the optional `import-order.js`
 * config are layered on top by each app/package's own eslint.config.js.
 */
module.exports = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'warn',
    },
  },
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/.expo/**',
      // Tooling config files are not worth linting and this monorepo's
      // CJS ones (require/module) would otherwise trip strict TS rules.
      '**/eslint.config.js',
      '**/babel.config.js',
      '**/metro.config.js',
      '**/tailwind.config.js',
      '**/jest.config.js',
    ],
  },
  prettier,
];
