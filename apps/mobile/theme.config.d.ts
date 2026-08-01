/**
 * Types for `theme.config.js`, which has to stay CommonJS so NativeWind's
 * Metro plugin can `require()` it while resolving the Tailwind config.
 * The runtime imports the same module through this declaration, so the
 * palette exists exactly once.
 */
export type MobileColorScheme = 'light' | 'dark';

export type MobileColorName =
  | 'background'
  | 'surface'
  | 'surface-muted'
  | 'surface-raised'
  | 'line'
  | 'line-strong'
  | 'foreground'
  | 'foreground-muted'
  | 'foreground-subtle'
  | 'foreground-faint'
  | 'accent'
  | 'accent-strong'
  | 'accent-soft'
  | 'on-accent'
  | 'danger'
  | 'danger-soft'
  | 'warning'
  | 'warning-soft'
  | 'success'
  | 'success-soft';

export declare const palette: Record<MobileColorScheme, Record<MobileColorName, string>>;

export declare const preset: {
  theme: { extend: Record<string, unknown> };
  plugins: ((api: { addBase: (base: Record<string, Record<string, string>>) => void }) => void)[];
};
