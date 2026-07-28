import { describe, expect, it } from 'vitest';

import { formatCost, formatMileage } from './format';

// Intl's fr-FR formatter uses locale-specific whitespace (regular no-break
// space U+00A0, or narrow no-break space U+202F depending on ICU data) as
// separators; normalize to a plain space so assertions don't depend on
// exactly which one the runtime produces.
const normalizeSpaces = (value: string) => value.replace(/[\u00A0\u202F\s]+/g, ' ');

describe('formatMileage', () => {
  it('formats with a thousands separator and unit', () => {
    expect(normalizeSpaces(formatMileage(32000))).toBe('32 000 km');
  });

  it('formats zero', () => {
    expect(formatMileage(0)).toBe('0 km');
  });
});

describe('formatCost', () => {
  it('formats as euros', () => {
    expect(normalizeSpaces(formatCost(89.9))).toBe('89,90 €');
  });
});
