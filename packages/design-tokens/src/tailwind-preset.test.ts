import { createRequire } from 'node:module';

import { describe, expect, it, vi } from 'vitest';

import { tailwindPreset } from './tailwind-preset';

const mirror = createRequire(import.meta.url)('../tailwind-preset.cjs');

/**
 * apps/mobile loads the CommonJS mirror instead of this preset (see the
 * package README). The two are maintained by hand, so this asserts they
 * still describe the same design system — a token added on one side only
 * would otherwise silently ship a mobile UI missing that color.
 */
describe('tailwind-preset.cjs mirror', () => {
  it('declares the same theme as the TypeScript preset', () => {
    expect(mirror.theme).toEqual(tailwindPreset.theme);
  });

  it('leaves dark mode to the apps', () => {
    // Tailwind v3 drops a preset's `darkMode`, so declaring it here would
    // read as configured while doing nothing. See tailwind-preset.ts.
    expect(mirror.darkMode).toBeUndefined();
  });

  it('injects the same root variables', () => {
    expect(baseStylesOf(mirror)).toEqual(baseStylesOf(tailwindPreset));
  });
});

/** Runs a preset's plugins and returns everything they added to the base layer. */
function baseStylesOf(preset: { plugins: ((api: { addBase: (base: object) => void }) => void)[] }) {
  const addBase = vi.fn();
  for (const plugin of preset.plugins) plugin({ addBase });
  return addBase.mock.calls.map(([base]) => base);
}
