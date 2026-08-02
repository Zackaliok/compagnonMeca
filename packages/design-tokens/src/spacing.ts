/** 4px base scale, matching Tailwind's default spacing so both apps stay consistent with it. */
export const spacing = {
  0: '0px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
} as const;

/**
 * Softer and larger than Tailwind's own scale — the maquette is all pills
 * and rounded cards, and a 4px corner in the middle of it reads as a bug.
 */
export const radii = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
  full: '9999px',
} as const;
