import { createRequire } from 'node:module';

import { semanticColors } from '@compagnon-meca/design-tokens';
import { beforeAll, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const configPath = require.resolve('../../tailwind.config.js');

/**
 * Compiles the app's real Tailwind config the way Metro does and asks
 * NativeWind's compiler what the app would actually get at runtime.
 *
 * This exists because the failure it guards against is silent: when the
 * `.dark:root` variables are dropped, nothing errors, every class keeps
 * working, and the app simply stays light forever. It happened once —
 * NativeWind's preset was listed second, so its `darkMode` marker landed
 * *after* our variables in the stylesheet, and the compiler was still
 * assuming `media` when it read them.
 */
let compiled: {
  flags: Record<string, string>;
  rootVariables?: Record<string, { light?: string; dark?: string }>;
};

beforeAll(async () => {
  // The NativeWind preset is a function that picks its native or web
  // variant from this variable when the config is resolved.
  process.env.NATIVEWIND_OS = 'android';

  const postcss = require('postcss');
  const tailwindcss = require('tailwindcss');
  const { cssToReactNativeRuntime } = require('react-native-css-interop/dist/css-to-rn');

  const { css } = await postcss([tailwindcss(configPath)]).process(
    '@tailwind base;@tailwind components;@tailwind utilities;',
    { from: undefined },
  );

  compiled = cssToReactNativeRuntime(css);
}, 60_000);

describe('mobile theme stylesheet', () => {
  it('compiles in class dark mode, not media', () => {
    // In `media` mode NativeWind also refuses to switch schemes on
    // request, so the user's choice would never leave the device setting.
    expect(compiled.flags.darkMode).toBe('class dark');
  });

  it('ships both schemes of every semantic color', () => {
    const rootVariables = compiled.rootVariables ?? {};

    for (const [name, lightValue] of Object.entries(semanticColors.light)) {
      expect(rootVariables[`--cm-${name}`], `--cm-${name}`).toEqual({
        light: lightValue,
        dark: semanticColors.dark[name as keyof typeof semanticColors.dark],
      });
    }
  });
});
