import { createRequire } from 'node:module';

import { beforeAll, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const configPath = require.resolve('../../tailwind.config.js');
// Required rather than imported: this suite also loads the Tailwind config
// the way Metro does, and both come from the same CommonJS module.
const { palette } = require('../../theme.config.js') as {
  palette: Record<'light' | 'dark', Record<string, string>>;
};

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
 *
 * It now also pins which palette wins. Three presets declare `--cm-*`
 * variables in a row and only the last one is meant to survive; getting
 * that order wrong would ship the shared web palette on mobile, which
 * looks deliberate enough that nobody would file it as a bug.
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

/**
 * Tailwind rewrites `rgba(255,255,255,.09)` to `#ffffff17` on its way
 * through, so the two sides have to be compared as colors rather than as
 * strings — otherwise the suite would be pinning a notation nobody chose.
 */
function canonical(color: string): string {
  const rgba = /^rgba?\(([^)]+)\)$/.exec(color.trim());
  if (!rgba) return color.trim().toLowerCase();

  const [r, g, b, a = '1'] = rgba[1]!.split(',').map((part) => Number(part.trim()));
  const byte = (value: number) => Math.round(value).toString(16).padStart(2, '0');
  const alpha = Math.round(Number(a) * 255);
  return `#${byte(r!)}${byte(g!)}${byte(b!)}${alpha === 255 ? '' : byte(alpha)}`;
}

describe('mobile theme stylesheet', () => {
  it('compiles in class dark mode, not media', () => {
    // In `media` mode NativeWind also refuses to switch schemes on
    // request, so the user's choice would never leave the device setting.
    expect(compiled.flags.darkMode).toBe('class dark');
  });

  it('ships both schemes of the mobile palette, not the shared one', () => {
    const rootVariables = compiled.rootVariables ?? {};

    for (const [name, lightValue] of Object.entries(palette.light)) {
      const shipped = rootVariables[`--cm-${name}`];
      expect(shipped, `--cm-${name} is missing`).toBeDefined();
      expect(
        { light: canonical(shipped!.light ?? ''), dark: canonical(shipped!.dark ?? '') },
        `--cm-${name}`,
      ).toEqual({
        light: canonical(lightValue),
        dark: canonical(palette.dark[name] ?? ''),
      });
    }
  });
});
