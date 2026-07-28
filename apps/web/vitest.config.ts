import path from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup-act-env.ts', './src/data/test-setup.ts', './src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
