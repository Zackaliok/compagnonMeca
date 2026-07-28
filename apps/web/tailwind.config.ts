import { tailwindPreset } from '@compagnon-meca/design-tokens';
import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [tailwindPreset],
} satisfies Config;
